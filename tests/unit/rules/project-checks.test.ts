import { createTempDir, cleanupTempDir, createFile } from '../../fixtures/setup';
import { findingsFor } from '../../fixtures/rules';
import { Workflow } from '../../../src/types/workflow';

describe('project hygiene checks', () => {
  let dir: string;
  beforeEach(() => {
    dir = createTempDir();
  });
  afterEach(() => cleanupTempDir(dir));

  const found = async (workflow: Workflow, id: string) => (await findingsFor(dir, workflow)).filter((f) => f.id === id);

  describe('renv-activate-profile', () => {
    const id = 'renv-activate-profile';
    it('reports activate.R without .Rprofile', async () => {
      createFile(dir, 'renv/activate.R', '# renv');
      const f = await found('renv', id);
      expect(f).toHaveLength(1);
      expect(f[0].severity).toBe('important');
    });
    it('reports an .Rprofile that does not source activate.R, also when only commented out', async () => {
      createFile(dir, 'renv/activate.R', '# renv');
      createFile(dir, '.Rprofile', '# source("renv/activate.R")\noptions(digits = 4)\n');
      expect(await found('renv', id)).toHaveLength(1);
    });
    it('accepts the source() line and ignores projects without activate.R', async () => {
      createFile(dir, 'renv/activate.R', '# renv');
      createFile(dir, '.Rprofile', 'source("renv/activate.R")\n');
      expect(await found('renv', id)).toHaveLength(0);
      const other = createTempDir();
      try {
        expect((await findingsFor(other, 'renv')).filter((f) => f.id === id)).toHaveLength(0);
      } finally {
        cleanupTempDir(other);
      }
    });
  });

  describe('renv-gitignore-overreach', () => {
    const id = 'renv-gitignore-overreach';
    const project = () => {
      createFile(dir, 'renv.lock', '{}');
      createFile(dir, 'renv/activate.R', '# renv');
      createFile(dir, 'renv/settings.json', '{}');
      createFile(dir, '.Rprofile', 'source("renv/activate.R")\n');
    };
    it.each([['renv.lock'], ['/renv.lock'], ['*.lock'], ['renv/'], ['renv/*'], ['.Rprofile'], ['renv/activate.R']])(
      'reports when .gitignore contains %s',
      async (pattern) => {
        project();
        createFile(dir, '.gitignore', `.Rhistory\n${pattern}\n`);
        const f = await found('renv', id);
        expect(f).toHaveLength(1);
        expect(f[0].message).toMatch(/^Consider /);
      }
    );
    it('honours a negation after the pattern', async () => {
      project();
      createFile(dir, '.gitignore', 'renv/*\n!renv/activate.R\n!renv/settings.json\n');
      expect(await found('renv', id)).toHaveLength(0);
    });
    it('accepts ignoring only the library folders and ignores comments', async () => {
      project();
      createFile(dir, '.gitignore', '# renv.lock\nrenv/library/\nrenv/staging/\n.Rproj.user\n');
      expect(await found('renv', id)).toHaveLength(0);
    });
    it('does not report an ignored file that does not exist', async () => {
      createFile(dir, '.gitignore', 'renv.lock\n');
      expect(await found('renv', id)).toHaveLength(0);
    });
  });

  describe('targets-gitignore-store', () => {
    const id = 'targets-gitignore-store';
    it('reports a missing or incomplete .gitignore', async () => {
      createFile(dir, '_targets.R', 'library(targets)\n');
      expect(await found('targets', id)).toHaveLength(1);
      createFile(dir, '.gitignore', '.Rhistory\n');
      expect(await found('targets', id)).toHaveLength(1);
    });
    it.each([['_targets/'], ['/_targets/'], ['_targets']])('accepts %s', async (pattern) => {
      createFile(dir, '_targets.R', 'library(targets)\n');
      createFile(dir, '.gitignore', pattern + '\n');
      expect(await found('targets', id)).toHaveLength(0);
    });
    it('does nothing without _targets.R', async () => {
      expect(await found('targets', id)).toHaveLength(0);
    });
  });

  describe('rscript-no-rm-all', () => {
    const id = 'rscript-no-rm-all';
    it.each([['rm(list = ls())'], ['rm(list=ls())'], ['rm( list = ls( all.names = TRUE ) )']])('reports %s', async (code) => {
      createFile(dir, 'analysis.R', `x <- 1\n${code}\n`);
      const f = await found('r-script', id);
      expect(f).toHaveLength(1);
      expect(f[0].line).toBe(2);
    });
    it('finds it in a code chunk of an Rmd', async () => {
      createFile(dir, 'report.Rmd', '---\ntitle: T\n---\n\n```{r}\nrm(list = ls())\n```\n');
      expect(await found('r-script', id)).toHaveLength(1);
    });
    it.each([
      ['a comment', '# rm(list = ls())\nx <- 1\n'],
      ['a string', 'msg <- "rm(list = ls())"\n'],
      ['removing named objects', 'rm(tmp, list = c("a", "b"))\nrm(list = ls(pattern = "^tmp"))\n'],
      ['a method call', 'obj$rm(list = ls())\n'],
    ])('does not report %s', async (_n, code) => {
      createFile(dir, 'analysis.R', code);
      expect(await found('r-script', id)).toHaveLength(0);
    });
    it('does not read the prose of an Rmd', async () => {
      createFile(dir, 'report.Rmd', 'Never write rm(list = ls()) in a script.\n');
      expect(await found('r-script', id)).toHaveLength(0);
    });
  });

  describe('rscript-no-install-packages', () => {
    const id = 'rscript-no-install-packages';
    it.each([
      ['install.packages("dplyr")'],
      ['remotes::install_github("a/b")'],
      ['devtools::install_local(".")'],
      ['pak::pkg_install("dplyr")'],
      ['BiocManager::install("limma")'],
    ])('reports %s', async (code) => {
      createFile(dir, 'analysis.R', `${code}\n`);
      expect(await found('r-script', id)).toHaveLength(1);
    });
    it('exempts setup scripts and ignores comments, strings and renv/', async () => {
      createFile(dir, 'install.R', 'install.packages("dplyr")\n');
      createFile(dir, 'setup-env.R', 'install.packages("dplyr")\n');
      createFile(dir, 'a.R', '# install.packages("x")\nmsg <- "install.packages(\\"x\\")"\n');
      createFile(dir, 'renv/activate.R', 'install.packages("renv")\n');
      expect(await found('r-script', id)).toHaveLength(0);
    });
  });

  describe('analysis-no-saved-workspace', () => {
    const id = 'analysis-no-saved-workspace';
    it.each([['.RData'], ['.Rdata'], ['.Rhistory']])('reports %s in the root', async (name) => {
      createFile(dir, name, 'x');
      const f = await found('analysis', id);
      expect(f).toHaveLength(1);
      expect(f[0].message).toContain(name);
    });
    it('accepts a project without workspace files', async () => {
      createFile(dir, 'analysis.R', 'x <- 1\n');
      createFile(dir, 'data/model.RData', 'x');
      expect(await found('analysis', id)).toHaveLength(0);
    });
  });
});

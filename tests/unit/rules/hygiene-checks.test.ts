import { createTempDir, cleanupTempDir, createFile } from '../../fixtures/setup';
import { findingsFor } from '../../fixtures/rules';
import { Workflow } from '../../../src/types/workflow';

describe('hygiene checks', () => {
  let dir: string;
  beforeEach(() => {
    dir = createTempDir();
  });
  afterEach(() => cleanupTempDir(dir));

  const found = async (workflow: Workflow, id: string) => (await findingsFor(dir, workflow)).filter((f) => f.id === id);

  describe('analysis-gitignore-session-files', () => {
    const id = 'analysis-gitignore-session-files';
    it('lists the missing names when the project uses Git', async () => {
      createFile(dir, '.gitignore', '.Rhistory\n');
      const f = await found('analysis', id);
      expect(f).toHaveLength(1);
      expect(f[0].message).toContain('.RData, .Rproj.user');
      expect(f[0].message).not.toContain('.Rhistory');
    });
    it('reports a repository without .gitignore', async () => {
      createFile(dir, '.git/HEAD', 'ref');
      expect(await found('analysis', id)).toHaveLength(1);
    });
    it('accepts the three names, also written with a leading slash or a wildcard', async () => {
      createFile(dir, '.gitignore', '/.Rhistory\n.R[Dd]ata\n*.RData\n.Rproj.user/\n');
      expect(await found('analysis', id)).toHaveLength(0);
    });
    it('does nothing outside Git', async () => {
      expect(await found('analysis', id)).toHaveLength(0);
    });
  });

  describe('analysis-secrets-files-ignored', () => {
    const id = 'analysis-secrets-files-ignored';
    it.each([['.httr-oauth'], ['.Renviron'], ['.Ruserdata']])('reports %s that is not ignored', async (name) => {
      createFile(dir, '.gitignore', '.Rhistory\n');
      createFile(dir, name, 'x');
      const f = await found('analysis', id);
      expect(f).toHaveLength(1);
      expect(f[0].message).toContain(name);
    });
    it('accepts an ignored file and a file that does not exist', async () => {
      createFile(dir, '.gitignore', '.Renviron\n');
      createFile(dir, '.Renviron', 'x');
      expect(await found('analysis', id)).toHaveLength(0);
    });
    it('does nothing outside Git', async () => {
      createFile(dir, '.Renviron', 'x');
      expect(await found('analysis', id)).toHaveLength(0);
    });
  });

  describe('shinytest-snaps-hygiene', () => {
    const id = 'shinytest-snaps-hygiene';
    const snap = 'tests/testthat/_snaps/app/001.png';
    it('reports an ignored _snaps directory', async () => {
      createFile(dir, snap, 'x');
      createFile(dir, '.gitignore', '_snaps/\n');
      const f = await found('shinytest', id);
      expect(f).toHaveLength(1);
      expect(f[0].message).toContain('committing');
    });
    it('reports a committed *.new.* file', async () => {
      createFile(dir, snap, 'x');
      createFile(dir, 'tests/testthat/_snaps/app/001.new.png', 'x');
      createFile(dir, '.gitignore', '*.new.png\n');
      const f = await found('shinytest', id);
      expect(f).toHaveLength(1);
      expect(f[0].message).toContain('001.new.png');
    });
    it('reports a missing *.new.png pattern', async () => {
      createFile(dir, snap, 'x');
      expect(await found('shinytest', id)).toHaveLength(1);
    });
    it('accepts snapshots with the pattern, and projects without _snaps', async () => {
      createFile(dir, snap, 'x');
      createFile(dir, '.gitignore', '*.new.png\n*.new.json\n');
      expect(await found('shinytest', id)).toHaveLength(0);
      const other = createTempDir();
      try {
        expect((await findingsFor(other, 'shinytest')).filter((f) => f.id === id)).toHaveLength(0);
      } finally {
        cleanupTempDir(other);
      }
    });
  });

  describe('quarto-params-declared', () => {
    const id = 'quarto-params-declared';
    const doc = (yaml: string, body: string) => `---\ntitle: T\n${yaml}---\n\n${body}`;
    it('reports params$x without a declaration (Quarto)', async () => {
      createFile(dir, 'r.qmd', doc('', '```{r}\nhead(df, params$n)\n```\n'));
      const f = await found('quarto', id);
      expect(f).toHaveLength(1);
      expect(f[0].severity).toBe('important');
      expect(f[0].message).toContain('params$n');
      expect(f[0].line).toBe(6);
    });
    it('reports a name missing next to a declared one, in [[ ]] and inline code (R Markdown)', async () => {
      createFile(dir, 'r.Rmd', doc('params:\n  n: 5\n', 'Value `r params$n` and\n```{r}\nx <- params[["limit"]]\n```\n'));
      const f = await found('rmarkdown', id);
      expect(f).toHaveLength(1);
      expect(f[0].message).toContain('params$limit');
    });
    it('accepts declared parameters, including nested value blocks', async () => {
      createFile(dir, 'r.qmd', doc('params:\n  n: 5\n  region:\n    value: eu\n', '```{r}\nparams$n; params$region\n```\n'));
      expect(await found('quarto', id)).toHaveLength(0);
    });
    it.each([
      ['a comment', '```{r}\n# params$x\n```\n'],
      ['prose', 'Use params$x in code.\n'],
      ['an own params object', '```{r}\nparams <- list(x = 1)\nparams$x\n```\n'],
      ['a function argument', '```{r}\nf <- function(params) params$x\n```\n'],
      ['a list element', '```{r}\nmodel$params$x\n```\n'],
    ])('ignores %s', async (_n, body) => {
      createFile(dir, 'r.qmd', doc('', body));
      expect(await found('quarto', id)).toHaveLength(0);
    });
  });

  describe('rscript-no-attach', () => {
    const id = 'rscript-no-attach';
    it('reports attach()', async () => {
      createFile(dir, 'a.R', 'x <- 1\nattach(mtcars)\n');
      const f = await found('r-script', id);
      expect(f).toHaveLength(1);
      expect(f[0].line).toBe(2);
    });
    it.each([
      ['a comment', '# attach(mtcars)\n'],
      ['a string', 'x <- "attach(mtcars)"\n'],
      ['a method', 'obj$attach(1)\nreattach(1)\ndetach(1)\n'],
    ])('ignores %s', async (_n, code) => {
      createFile(dir, 'a.R', code);
      expect(await found('r-script', id)).toHaveLength(0);
    });
  });

  describe('rscript-no-debug-leftovers', () => {
    const id = 'rscript-no-debug-leftovers';
    it.each([['browser()'], ['debug(f)'], ['debugonce(f)'], ['undebug(f)'], ['trace(f, quote(x))'], ['base::browser()']])(
      'reports %s',
      async (code) => {
        createFile(dir, 'a.R', `f <- function() {\n  ${code}\n}\n`);
        const f = await found('r-script', id);
        expect(f).toHaveLength(1);
        expect(f[0].line).toBe(2);
      }
    );
    it.each([
      ['a comment', '# browser()\n'],
      ['a string', 'msg <- "call browser() here"\n'],
      ['a definition and a method', 'debug <- function(x) x\nlogger::debug("x")\nlog$trace("x")\nmy_trace(1)\n'],
    ])('ignores %s', async (_n, code) => {
      createFile(dir, 'a.R', code);
      expect(await found('r-script', id)).toHaveLength(0);
    });
  });
});

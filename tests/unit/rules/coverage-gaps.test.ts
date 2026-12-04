import { createTempDir, cleanupTempDir, createFile } from '../../fixtures/setup';
import { idsFor, findingsFor } from '../../fixtures/rules';
import { Workflow } from '../../../src/types/workflow';

/**
 * One violating and one clean project for each automated practice that no other rule test names.
 * Each case runs the real validator, so it also checks that the rule is registered for its workflow.
 */
const DESCRIPTION_OK = `Package: demo
Version: 0.1.0
Title: Tools for Demo
Description: Demo package for tests.
Authors@R: person("Ada", "Lovelace", email = "ada@example.org", role = c("aut", "cre"))
License: MIT + file LICENSE
`;

const globalsScript = Array.from({ length: 16 }, (_, i) => `x${i} <- ${i}`).join('\n') + '\n';

const cases: Array<{
  id: string;
  workflow: Workflow;
  violation: Record<string, string>;
  clean: Record<string, string>;
}> = [
  {
    id: 'rscript-globals',
    workflow: 'r-script',
    violation: { 'analysis.R': globalsScript },
    clean: { 'analysis.R': 'main <- function() {\n  1\n}\n' },
  },
  {
    id: 'quarto-labels',
    workflow: 'quarto',
    violation: { 'report.qmd': '---\ntitle: "R"\nformat: html\n---\n\n```{r}\n1 + 1\n```\n' },
    clean: { 'report.qmd': '---\ntitle: "R"\nformat: html\n---\n\n```{r}\n#| label: sum\n1 + 1\n```\n' },
  },
  {
    id: 'quarto-yaml',
    workflow: 'quarto',
    violation: { 'report.qmd': '# Report\n\n```{r}\n#| label: sum\n1 + 1\n```\n' },
    clean: { 'report.qmd': '---\ntitle: "Report"\nformat: html\n---\n\n```{r}\n#| label: sum\n1 + 1\n```\n' },
  },
  {
    id: 'rmd-yaml',
    workflow: 'rmarkdown',
    violation: { 'report.Rmd': '# Report\n\n```{r}\n1 + 1\n```\n' },
    clean: { 'report.Rmd': '---\ntitle: "Report"\noutput: html_document\n---\n\n```{r}\n1 + 1\n```\n' },
  },
  {
    id: 'shiny-readme',
    workflow: 'shiny',
    violation: { 'app.R': 'library(shiny)\n' },
    clean: { 'app.R': 'library(shiny)\n', 'README.md': '# App\n' },
  },
  {
    id: 'shiny-structure',
    workflow: 'shiny',
    violation: { 'README.md': '# App\n', 'helpers.R': '1\n' },
    clean: { 'README.md': '# App\n', 'app.R': 'library(shiny)\n' },
  },
  {
    id: 'pkg-description',
    workflow: 'package',
    violation: { DESCRIPTION: DESCRIPTION_OK.replace(/^Title:.*\n/m, '') },
    clean: { DESCRIPTION: DESCRIPTION_OK },
  },
  {
    id: 'pkg-tests',
    workflow: 'package',
    violation: { DESCRIPTION: DESCRIPTION_OK, 'R/demo.R': 'f <- function() 1\n' },
    clean: { DESCRIPTION: DESCRIPTION_OK, 'R/demo.R': 'f <- function() 1\n', 'tests/testthat/test-demo.R': 'test_that("f", expect_equal(f(), 1))\n' },
  },
  {
    id: 'pkg-license',
    workflow: 'package',
    violation: { DESCRIPTION: DESCRIPTION_OK.replace(/^License:.*\n/m, '') },
    clean: { DESCRIPTION: DESCRIPTION_OK, LICENSE: 'YEAR: 2026\nCOPYRIGHT HOLDER: Ada\n' },
  },
  {
    id: 'pkg-structure',
    workflow: 'package',
    violation: { DESCRIPTION: DESCRIPTION_OK, 'demo.R': 'f <- function() 1\n' },
    clean: { DESCRIPTION: DESCRIPTION_OK, 'R/demo.R': 'f <- function() 1\n' },
  },
  {
    id: 'renv-lock',
    workflow: 'renv',
    violation: { 'renv/activate.R': '# renv\n', 'analysis.R': 'x <- 1\n' },
    clean: { 'renv/activate.R': '# renv\n', 'renv.lock': '{"R": {"Version": "4.4.0"}}\n' },
  },
  {
    id: 'plumber-validation',
    workflow: 'plumber',
    violation: { 'plumber.R': '#* @param a A number\n#* @get /sum\nfunction(a) a + 1\n' },
    clean: {
      'plumber.R': '#* @param a A number\n#* @get /sum\nfunction(a) {\n  stopifnot(is.numeric(a))\n  a + 1\n}\n',
    },
  },
  {
    id: 'plumber-error',
    workflow: 'plumber',
    violation: { 'plumber.R': '#* @param a A number\n#* @get /sum\nfunction(a) {\n  stopifnot(is.numeric(a))\n  a + 1\n}\n' },
    clean: {
      'plumber.R':
        '#* @param a A number\n#* @get /sum\nfunction(a, res) {\n  stopifnot(is.numeric(a))\n  tryCatch(a + 1, error = function(e) { res$status <- 500; e })\n}\n',
    },
  },
  {
    id: 'analysis-structure',
    workflow: 'analysis',
    violation: { 'README.md': '# Analysis\n', 'data/raw.csv': 'a\n1\n' },
    clean: { 'README.md': '# Analysis\n', 'data/raw.csv': 'a\n1\n', 'R/clean.R': '1\n', 'output/.gitkeep': '' },
  },
  {
    id: 'analysis-readme',
    workflow: 'analysis',
    violation: { 'R/clean.R': '1\n' },
    clean: { 'R/clean.R': '1\n', 'README.md': '# Analysis\n' },
  },
  {
    id: 'bookdown-config',
    workflow: 'bookdown',
    violation: { 'index.Rmd': '---\ntitle: "Book"\n---\n' },
    clean: { 'index.Rmd': '---\ntitle: "Book"\n---\n', '_bookdown.yml': 'book_filename: "book"\n' },
  },
  {
    id: 'bookdown-index',
    workflow: 'bookdown',
    violation: { '_bookdown.yml': 'book_filename: "book"\n', 'chapter.Rmd': '# Chapter\n' },
    clean: { '_bookdown.yml': 'book_filename: "book"\n', 'index.Rmd': '---\ntitle: "Book"\n---\n' },
  },
  {
    id: 'blogdown-content-structure',
    workflow: 'blogdown',
    violation: { 'config.toml': 'baseURL = "/"\n', 'themes/x/theme.toml': 'name = "x"\n' },
    clean: { 'config.toml': 'baseURL = "/"\n', 'content/post.md': '# Post\n', 'themes/x/theme.toml': 'name = "x"\n' },
  },
  {
    id: 'blogdown-theme',
    workflow: 'blogdown',
    violation: { 'config.toml': 'baseURL = "/"\n', 'content/post.md': '# Post\n' },
    clean: { 'config.toml': 'baseURL = "/"\n', 'content/post.md': '# Post\n', 'themes/x/theme.toml': 'name = "x"\n' },
  },
  {
    id: 'shinytest-structure',
    workflow: 'shinytest',
    violation: { 'app.R': 'library(shiny)\n' },
    clean: { 'app.R': 'library(shiny)\n', 'tests/testthat/test-app.R': 'test_that("app", expect_true(TRUE))\n' },
  },
  {
    id: 'shinytest-app',
    workflow: 'shinytest',
    violation: { 'tests/testthat/test-app.R': 'test_that("app", expect_true(TRUE))\n' },
    clean: { 'app.R': 'library(shiny)\n', 'tests/testthat/test-app.R': 'test_that("app", expect_true(TRUE))\n' },
  },
  {
    id: 'shinytest-setup',
    workflow: 'shinytest',
    violation: { 'app.R': 'library(shiny)\n', 'tests/testthat/test-app.R': 'test_that("app", expect_true(TRUE))\n' },
    clean: {
      'app.R': 'library(shiny)\n',
      'tests/testthat/test-app.R': 'test_that("app", expect_true(TRUE))\n',
      'tests/testthat/setup-shinytest2.R': 'library(shinytest2)\n',
    },
  },
];

describe('rules without a named test: violation and clean project', () => {
  let dir: string;

  const write = (files: Record<string, string>): void => {
    for (const [name, content] of Object.entries(files)) createFile(dir, name, content);
  };

  beforeEach(() => {
    dir = createTempDir();
  });
  afterEach(() => cleanupTempDir(dir));

  it.each(cases)('$id reports a violation', async ({ id, workflow, violation }) => {
    write(violation);
    const found = (await findingsFor(dir, workflow)).filter((f) => f.id === id);
    expect(found.length).toBeGreaterThan(0);
    expect(found[0].message.length).toBeGreaterThan(0);
    expect(found[0].suggestions?.length ?? 0).toBeGreaterThan(0);
  });

  describe('pkg-description content', () => {
    const withField = (field: string, value: string) =>
      DESCRIPTION_OK.replace(new RegExp(`^${field}:.*$`, 'm'), `${field}: ${value}`);

    it.each([
      ['a trailing full stop in Title', withField('Title', 'Tools for Demo.')],
      ['a Title longer than 65 characters', withField('Title', 'Tools for ' + 'Very '.repeat(12) + 'Demo')],
      ['a Title that starts with "A package"', withField('Title', 'A Package for Demo Data')],
      ['a Description without a full stop', withField('Description', 'Demo package for tests')],
    ])('reports %s', async (_label, desc) => {
      write({ DESCRIPTION: desc });
      const found = (await findingsFor(dir, 'package')).filter((f) => f.id === 'pkg-description');
      expect(found).toHaveLength(1);
      expect(found[0].severity).toBe('recommended');
      expect(found[0].message).toMatch(/^Consider/);
    });

    it('reports lowercase main words and names them', async () => {
      write({ DESCRIPTION: withField('Title', 'Tools for demo data') });
      const found = (await findingsFor(dir, 'package')).filter((f) => f.id === 'pkg-description');
      expect(found).toHaveLength(1);
      expect(found[0].message).toContain('demo, data');
    });

    it.each([
      'Tools for Demo Data',
      'Tools for the Analysis of Data',
      "Tools for 'dplyr' Users",
      'Tools for ggplot2 Themes',
      'Simple Tools to Make Plots',
      'Tools for R Users',
    ])('accepts the title "%s"', async (title) => {
      write({ DESCRIPTION: withField('Title', title) });
      expect(await idsFor(dir, 'package')).not.toContain('pkg-description');
    });

    it('reports a Title that starts with the package name', async () => {
      write({ DESCRIPTION: withField('Title', 'Demo Tools for Data') });
      const found = (await findingsFor(dir, 'package')).filter((f) => f.id === 'pkg-description');
      expect(found).toHaveLength(1);
      expect(found[0].message).toContain('package name');
    });

    it('does not mistake a longer word for the package name', async () => {
      write({ DESCRIPTION: withField('Title', 'Demographics Tools for Data') });
      expect(await idsFor(dir, 'package')).not.toContain('pkg-description');
    });

    it('is silent on a well-formed DESCRIPTION', async () => {
      write({ DESCRIPTION: DESCRIPTION_OK });
      expect(await idsFor(dir, 'package')).not.toContain('pkg-description');
    });

    it('reads a multi-line Description and accepts it when it ends with a full stop', async () => {
      write({
        DESCRIPTION: DESCRIPTION_OK.replace(
          /^Description:.*$/m,
          'Description: Demo package for tests,\n    with a second line that ends the paragraph.'
        ),
      });
      expect(await idsFor(dir, 'package')).not.toContain('pkg-description');
    });
  });

  it('pkg-tests needs tests/testthat, not only some tests/ folder', async () => {
    write({ DESCRIPTION: DESCRIPTION_OK, 'R/demo.R': 'f <- function() 1\n', 'tests/manual/check.R': '1\n' });
    expect(await idsFor(dir, 'package')).toContain('pkg-tests');
  });

  it.each(cases)('$id is silent on a clean project', async ({ id, workflow, clean }) => {
    write(clean);
    expect(await idsFor(dir, workflow)).not.toContain(id);
  });
});

describe('lowercaseTitleWords', () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { lowercaseTitleWords } = require('../../../src/engine/rules/package');

  it('always wants a capital on the first word, even a small one', () => {
    expect(lowercaseTitleWords('an Introduction to Tidy Data')).toEqual(['an']);
  });

  it('keeps small words lowercase in the middle', () => {
    expect(lowercaseTitleWords('Tools for the Analysis of Data')).toEqual([]);
  });

  it('skips quoted names and code-like words', () => {
    expect(lowercaseTitleWords("Wrappers for 'tidyverse' and rlang2 Helpers")).toEqual([]);
  });

  it('ignores trailing punctuation when judging a word', () => {
    expect(lowercaseTitleWords('Tools for Data (experimental)')).toEqual(['experimental']);
  });
});

describe('golem apps are exempt from the app.R layout checks', () => {
  let dir: string;
  beforeEach(() => {
    dir = createTempDir();
  });
  afterEach(() => cleanupTempDir(dir));

  const golemByFiles = {
    DESCRIPTION: 'Package: myapp\nVersion: 0.0.1\nImports: golem, shiny\n',
    'R/app_ui.R': 'app_ui <- function(request) tagList()\n',
    'R/app_server.R': 'app_server <- function(input, output, session) {}\n',
  };

  it.each([
    ['shiny', 'shiny-structure'],
    ['shinytest', 'shinytest-app'],
  ] as const)('%s: %s passes for a golem app with R/app_ui.R and R/app_server.R', async (workflow, id) => {
    for (const [name, content] of Object.entries(golemByFiles)) createFile(dir, name, content);
    expect(await idsFor(dir, workflow)).not.toContain(id);
  });

  it('recognises a golem app by inst/golem-config.yml', async () => {
    createFile(dir, 'DESCRIPTION', 'Package: myapp\nVersion: 0.0.1\n');
    createFile(dir, 'inst/golem-config.yml', 'default:\n  golem_name: myapp\n');
    expect(await idsFor(dir, 'shiny')).not.toContain('shiny-structure');
  });

  it.each([
    ['shiny', 'shiny-structure'],
    ['shinytest', 'shinytest-app'],
  ] as const)('%s: %s still reports a plain project without app.R', async (workflow, id) => {
    createFile(dir, 'README.md', '# not an app\n');
    createFile(dir, 'R/helpers.R', 'f <- function() 1\n');
    expect(await idsFor(dir, workflow)).toContain(id);
  });
});

describe('Quarto, bookdown and blogdown corrections from the dossier audit', () => {
  let dir: string;
  beforeEach(() => {
    dir = createTempDir();
  });
  afterEach(() => cleanupTempDir(dir));

  describe('quarto-yaml', () => {
    const noHeader = '# Report\n\n```{r}\n#| label: sum\n1 + 1\n```\n';

    it('is skipped in a Quarto project, where documents inherit their metadata', async () => {
      createFile(dir, 'report.qmd', noHeader);
      createFile(dir, '_quarto.yml', 'project:\n  type: website\n');
      expect(await idsFor(dir, 'quarto')).not.toContain('quarto-yaml');
    });

    it('is skipped when the project has a _metadata.yml', async () => {
      createFile(dir, 'report.qmd', noHeader);
      createFile(dir, '_metadata.yml', 'format: html\n');
      expect(await idsFor(dir, 'quarto')).not.toContain('quarto-yaml');
    });

    it('still reports a standalone document without a header', async () => {
      createFile(dir, 'report.qmd', noHeader);
      expect(await idsFor(dir, 'quarto')).toContain('quarto-yaml');
    });

    it('accepts a header with only a title: author and date are not required', async () => {
      createFile(dir, 'report.qmd', '---\ntitle: "Report"\n---\n\n```{r}\n#| label: sum\n1 + 1\n```\n');
      expect(await idsFor(dir, 'quarto')).not.toContain('quarto-yaml');
    });
  });

  describe('bookdown severities', () => {
    it('bookdown-index is important, not critical, because index.Rmd is optional', async () => {
      createFile(dir, '_bookdown.yml', 'book_filename: "book"\n');
      createFile(dir, 'chapter.Rmd', '# Chapter\n');
      const found = (await findingsFor(dir, 'bookdown')).find((f) => f.id === 'bookdown-index');
      expect(found?.severity).toBe('important');
    });

    it('bookdown-config is recommended, because _bookdown.yml is optional', async () => {
      createFile(dir, 'index.Rmd', '---\ntitle: "Book"\n---\n');
      const found = (await findingsFor(dir, 'bookdown')).find((f) => f.id === 'bookdown-config');
      expect(found?.severity).toBe('recommended');
    });
  });

  describe('blogdown-theme', () => {
    const site = { 'content/post.md': '# Post\n' };
    const withConfig = (name: string, content: string) => {
      createFile(dir, name, content);
      for (const [file, text] of Object.entries(site)) createFile(dir, file, text);
    };

    it.each([
      ['config.toml', 'baseURL = "/"\n[module]\n  [[module.imports]]\n    path = "github.com/x/theme"\n'],
      ['hugo.toml', 'baseURL = "/"\n[[module.imports]]\npath = "github.com/x/theme"\n'],
      ['config.yaml', 'baseURL: /\nmodule:\n  imports:\n    - path: github.com/x/theme\n'],
      ['hugo.json', '{ "baseURL": "/", "module": { "imports": [{ "path": "github.com/x/theme" }] } }'],
    ])('passes for a theme loaded as a Hugo module (%s)', async (name, content) => {
      withConfig(name, content);
      expect(await idsFor(dir, 'blogdown')).not.toContain('blogdown-theme');
    });

    it('still reports a site with neither a themes/ directory nor a module', async () => {
      withConfig('config.toml', 'baseURL = "/"\n');
      expect(await idsFor(dir, 'blogdown')).toContain('blogdown-theme');
    });

    it('does not take a word like "modules" in a value for a module section', async () => {
      withConfig('config.toml', 'baseURL = "/"\ntitle = "My modules blog"\n');
      expect(await idsFor(dir, 'blogdown')).toContain('blogdown-theme');
    });
  });
});

describe('analysis, renv and script corrections from the dossier audit', () => {
  let dir: string;
  beforeEach(() => {
    dir = createTempDir();
  });
  afterEach(() => cleanupTempDir(dir));

  describe('renv-lock severity depends on whether renv is set up', () => {
    it('is important when an renv/ folder exists but the lockfile is missing', async () => {
      createFile(dir, 'renv/activate.R', '# renv\n');
      const found = (await findingsFor(dir, 'renv')).find((f) => f.id === 'renv-lock');
      expect(found?.severity).toBe('important');
      expect(found?.message).toContain('renv is set up');
    });

    it('is only a recommendation when there is no sign of renv', async () => {
      createFile(dir, 'analysis.R', 'x <- 1\n');
      const found = (await findingsFor(dir, 'renv')).find((f) => f.id === 'renv-lock');
      expect(found?.severity).toBe('recommended');
      expect(found?.message).toMatch(/^Consider/);
    });
  });

  describe('analysis-structure accepts the common alternatives', () => {
    it.each([
      [['data-raw', 'src', 'results']],
      [['data', 'scripts', 'outputs']],
      [['data', 'R', 'output']],
    ])('accepts %j', async (names) => {
      for (const name of names) createFile(dir, `${name}/.gitkeep`, '');
      expect(await idsFor(dir, 'analysis')).not.toContain('analysis-structure');
    });

    it('names the missing role and its accepted directories', async () => {
      createFile(dir, 'data/raw.csv', 'a\n1\n');
      createFile(dir, 'R/clean.R', 'x <- 1\n');
      const found = (await findingsFor(dir, 'analysis')).filter((f) => f.id === 'analysis-structure');
      expect(found).toHaveLength(1);
      expect(found[0].message).toContain('results');
      expect(found[0].message).toContain('results/');
    });
  });

  describe('rscript-errors', () => {
    const longScript = (body: string) => `${Array.from({ length: 62 }, (_, i) => `x${i} <- ${i}`).join('\n')}\n${body}\n`;

    it.each(['rlang::abort("bad input")', 'cli::cli_abort("bad input")', 'abort("bad input")'])(
      'accepts %s as error handling',
      async (call) => {
        createFile(dir, 'long.R', longScript(call));
        expect(await idsFor(dir, 'r-script')).not.toContain('rscript-errors');
      }
    );

    it('still reports a long script with no error handling', async () => {
      createFile(dir, 'long.R', longScript('y <- 1'));
      expect(await idsFor(dir, 'r-script')).toContain('rscript-errors');
    });
  });

  describe('rscript-paths', () => {
    it('reports a home-directory shortcut as a hard-coded path', async () => {
      createFile(dir, 'a.R', 'df <- read.csv("~/data/survey.csv")\n');
      const found = (await findingsFor(dir, 'r-script')).find((f) => f.id === 'rscript-paths');
      expect(found).toBeDefined();
    });

    it('does not report a tilde inside a model formula', async () => {
      createFile(dir, 'a.R', 'fit <- lm(y ~ x, data = d)\n');
      expect(await idsFor(dir, 'r-script')).not.toContain('rscript-paths');
    });

    it('does not report a relative path', async () => {
      createFile(dir, 'a.R', 'df <- read.csv("data/survey.csv")\n');
      expect(await idsFor(dir, 'r-script')).not.toContain('rscript-paths');
    });
  });
});

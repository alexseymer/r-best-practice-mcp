import { createTempDir, cleanupTempDir, createFile } from '../../fixtures/setup';
import { findingsFor } from '../../fixtures/rules';

const BASE = [
  'Package: demo',
  'Version: 0.1.0',
  'Title: Tools for Demo Data',
  'Description: Demo package for tests.',
  'Authors@R: person("Ada", "Lovelace", email = "ada@example.org", role = c("aut", "cre"))',
  'License: GPL (>= 3)',
];
const desc = (...extra: string[]) => [...BASE, ...extra].join('\n') + '\n';
const withLicense = (license: string) => [...BASE.slice(0, 5), `License: ${license}`].join('\n') + '\n';

describe('package checks that stand in for R CMD check', () => {
  let dir: string;
  beforeEach(() => {
    dir = createTempDir();
  });
  afterEach(() => cleanupTempDir(dir));

  const found = async (id: string) => (await findingsFor(dir, 'package')).filter((f) => f.id === id);

  describe('pkg-undeclared-namespace-use', () => {
    const id = 'pkg-undeclared-namespace-use';

    it('reports a pkg:: call whose package is not declared, with file and line', async () => {
      createFile(dir, 'DESCRIPTION', desc());
      createFile(dir, 'R/a.R', 'f <- function() {\n  ggplot2::ggplot()\n}\n');
      const f = await found(id);
      expect(f).toHaveLength(1);
      expect(f[0].severity).toBe('important');
      expect(f[0].message).toContain('ggplot2::');
      expect(f[0].file).toContain('a.R');
      expect(f[0].line).toBe(2);
    });

    it.each([
      ['Imports', 'Imports:\n    ggplot2 (>= 3.0.0),\n    dplyr'],
      ['Suggests', 'Suggests: ggplot2'],
      ['Depends', 'Depends: R (>= 4.1), ggplot2'],
      ['LinkingTo', 'LinkingTo: ggplot2'],
    ])('accepts a package declared in %s', async (_field, line) => {
      createFile(dir, 'DESCRIPTION', desc(line));
      createFile(dir, 'R/a.R', 'f <- function() ggplot2::ggplot()\n');
      expect(await found(id)).toHaveLength(0);
    });

    it('does not ask for packages that ship with R, or for the package itself', async () => {
      createFile(dir, 'DESCRIPTION', desc());
      createFile(dir, 'R/a.R', 'f <- function(x) stats::sd(utils::head(x)) + base::sum(x) + demo::g(x)\n');
      expect(await found(id)).toHaveLength(0);
    });

    it.each([
      ['a comment', '# ggplot2::ggplot()\nf <- 1\n'],
      ['a string', 'f <- "ggplot2::ggplot"\n'],
      ['a roxygen example', "#' @examples\n#' ggplot2::ggplot()\nf <- 1\n"],
    ])('does not count %s', async (_label, code) => {
      createFile(dir, 'DESCRIPTION', desc());
      createFile(dir, 'R/a.R', code);
      expect(await found(id)).toHaveLength(0);
    });

    it('names every undeclared package once', async () => {
      createFile(dir, 'DESCRIPTION', desc());
      createFile(dir, 'R/a.R', 'f <- function() { dplyr::filter(); dplyr::mutate(); tidyr::pivot_longer() }\n');
      const f = await found(id);
      expect(f).toHaveLength(1);
      expect(f[0].details).toBe('Not declared: dplyr, tidyr.');
    });

    it('reports ::: to another package as a recommendation, not for the package itself', async () => {
      createFile(dir, 'DESCRIPTION', desc('Imports: rlang'));
      createFile(dir, 'R/a.R', 'f <- function() rlang:::internal_fn() + demo:::own()\n');
      const f = await found(id);
      expect(f).toHaveLength(1);
      expect(f[0].severity).toBe('recommended');
      expect(f[0].message).toMatch(/^Consider/);
      expect(f[0].message).toContain('rlang');
    });

    it('is silent without a DESCRIPTION', async () => {
      createFile(dir, 'R/a.R', 'f <- function() ggplot2::ggplot()\n');
      expect(await found(id)).toHaveLength(0);
    });
  });

  describe('pkg-mit-license-stub', () => {
    const id = 'pkg-mit-license-stub';
    const MIT_TEXT = 'MIT License\n\nCopyright (c) 2026 Ada\n\nPermission is hereby granted, free of charge, to any person\n';

    it('reports the full license text in the LICENSE stub', async () => {
      createFile(dir, 'DESCRIPTION', withLicense('MIT + file LICENSE'));
      createFile(dir, 'LICENSE', MIT_TEXT);
      const f = await found(id);
      expect(f).toHaveLength(1);
      expect(f[0].message).toContain('full license text');
      expect(f[0].severity).toBe('important');
    });

    it('accepts the short stub', async () => {
      createFile(dir, 'DESCRIPTION', withLicense('MIT + file LICENSE'));
      createFile(dir, 'LICENSE', 'YEAR: 2026\nCOPYRIGHT HOLDER: Ada Lovelace\n');
      expect(await found(id)).toHaveLength(0);
    });

    it('accepts the stub next to LICENSE.md with the full text', async () => {
      createFile(dir, 'DESCRIPTION', withLicense('MIT + file LICENSE'));
      createFile(dir, 'LICENSE', 'YEAR: 2026\nCOPYRIGHT HOLDER: Ada Lovelace\n');
      createFile(dir, 'LICENSE.md', MIT_TEXT);
      expect(await found(id)).toHaveLength(0);
    });

    it.each([
      ['COPYRIGHT HOLDER', 'YEAR: 2026\n'],
      ['YEAR', 'COPYRIGHT HOLDER: Ada\n'],
    ])('names the missing field %s', async (missing, content) => {
      createFile(dir, 'DESCRIPTION', withLicense('MIT + file LICENSE'));
      createFile(dir, 'LICENSE', content);
      const f = await found(id);
      expect(f).toHaveLength(1);
      expect(f[0].message).toContain(`missing ${missing}`);
    });

    it('also covers BSD_3_clause', async () => {
      createFile(dir, 'DESCRIPTION', withLicense('BSD_3_clause + file LICENSE'));
      createFile(dir, 'LICENSE', 'Redistribution and use in source and binary forms, with or without\n');
      expect(await found(id)).toHaveLength(1);
    });

    it('is silent for a license named by itself, and when the stub file is missing (pkg-license reports that)', async () => {
      createFile(dir, 'DESCRIPTION', withLicense('GPL (>= 3)'));
      createFile(dir, 'LICENSE', MIT_TEXT);
      expect(await found(id)).toHaveLength(0);
      cleanupTempDir(dir);
      dir = createTempDir();
      createFile(dir, 'DESCRIPTION', withLicense('MIT + file LICENSE'));
      expect(await found(id)).toHaveLength(0);
    });
  });

  describe('pkg-testthat-runner', () => {
    const id = 'pkg-testthat-runner';

    it('reports tests/testthat/ without tests/testthat.R', async () => {
      createFile(dir, 'DESCRIPTION', desc('Suggests: testthat'));
      createFile(dir, 'tests/testthat/test-a.R', 'test_that("x", expect_true(TRUE))\n');
      const f = await found(id);
      expect(f).toHaveLength(1);
      expect(f[0].message).toContain('tests/testthat.R is missing');
    });

    it('accepts a runner that calls test_check()', async () => {
      createFile(dir, 'DESCRIPTION', desc('Suggests: testthat'));
      createFile(dir, 'tests/testthat/test-a.R', 'test_that("x", expect_true(TRUE))\n');
      createFile(dir, 'tests/testthat.R', 'library(testthat)\nlibrary(demo)\ntest_check("demo")\n');
      expect(await found(id)).toHaveLength(0);
    });

    it.each([
      ['has no test_check call', 'library(testthat)\n'],
      ['mentions test_check only in a comment', '# test_check("demo")\nlibrary(testthat)\n'],
    ])('reports a runner that %s', async (_label, runner) => {
      createFile(dir, 'DESCRIPTION', desc('Suggests: testthat'));
      createFile(dir, 'tests/testthat/test-a.R', 'x\n');
      createFile(dir, 'tests/testthat.R', runner);
      const f = await found(id);
      expect(f).toHaveLength(1);
      expect(f[0].message).toContain('does not call test_check()');
    });

    it('is silent when there is no tests/testthat/', async () => {
      createFile(dir, 'DESCRIPTION', desc());
      expect(await found(id)).toHaveLength(0);
    });
  });

  describe('pkg-authors-cre-email', () => {
    const id = 'pkg-authors-cre-email';
    const authors = (value: string) => desc().replace(/^Authors@R:.*$/m, `Authors@R: ${value}`);

    it('reports a maintainer without an email', async () => {
      createFile(dir, 'DESCRIPTION', authors('person("Ada", "Lovelace", role = c("aut", "cre"))'));
      const f = await found(id);
      expect(f.map((x) => x.message)).toEqual(['Authors@R: the maintainer (role "cre") needs an email']);
    });

    it('accepts one person with both roles and an email', async () => {
      createFile(dir, 'DESCRIPTION', desc());
      expect(await found(id)).toHaveLength(0);
    });

    it('accepts an author and a separate maintainer', async () => {
      createFile(
        dir,
        'DESCRIPTION',
        authors('c(person("Ada", "Lovelace", role = "aut"), person("Grace", "Hopper", email = "g@h.org", role = "cre"))')
      );
      expect(await found(id)).toHaveLength(0);
    });

    it('reports no maintainer, two maintainers, and no author', async () => {
      createFile(dir, 'DESCRIPTION', authors('person("Ada", "Lovelace", role = "aut")'));
      expect((await found(id)).map((x) => x.message)).toEqual(['Authors@R: no maintainer: one person needs role = "cre"']);
      cleanupTempDir(dir);
      dir = createTempDir();
      createFile(
        dir,
        'DESCRIPTION',
        authors('c(person("A", "B", email = "a@b.org", role = c("aut", "cre")), person("C", "D", email = "c@d.org", role = "cre"))')
      );
      expect((await found(id))[0].message).toContain('2 maintainers');
      cleanupTempDir(dir);
      dir = createTempDir();
      createFile(dir, 'DESCRIPTION', authors('person("A", "B", email = "a@b.org", role = "cre")'));
      expect((await found(id))[0].message).toContain('no author');
    });

    it('is not confused by parentheses inside a name', async () => {
      createFile(dir, 'DESCRIPTION', authors('person("Ada (the first)", "Lovelace", email = "ada@example.org", role = c("aut", "cre"))'));
      expect(await found(id)).toHaveLength(0);
    });

    it('stays silent when Authors@R is built another way', async () => {
      createFile(dir, 'DESCRIPTION', authors('as.person("Ada Lovelace <ada@example.org> [aut, cre]")'));
      expect(await found(id)).toHaveLength(0);
    });

    it('reads utils::person( like person(', async () => {
      createFile(dir, 'DESCRIPTION', authors('utils::person("Ada", "Lovelace", role = c("aut", "cre"))'));
      expect((await found(id))[0].message).toContain('needs an email');
    });

    it('checks the older Maintainer field when there is no Authors@R', async () => {
      const old = desc().replace(/^Authors@R:.*\n/m, '');
      createFile(dir, 'DESCRIPTION', old + 'Maintainer: Ada Lovelace\n');
      expect(await found(id)).toHaveLength(1);
      cleanupTempDir(dir);
      dir = createTempDir();
      createFile(dir, 'DESCRIPTION', old + 'Maintainer: Ada Lovelace <ada@example.org>\n');
      expect(await found(id)).toHaveLength(0);
    });
  });

  describe('pkg-depends-packages', () => {
    const id = 'pkg-depends-packages';

    it('reports a package in Depends', async () => {
      createFile(dir, 'DESCRIPTION', desc('Depends: R (>= 4.1), dplyr'));
      const f = await found(id);
      expect(f).toHaveLength(1);
      expect(f[0].message).toContain('dplyr');
    });

    it.each([
      ['only R in Depends', 'Depends: R (>= 4.1)'],
      ['no Depends', 'Imports: dplyr'],
    ])('accepts %s', async (_label, line) => {
      createFile(dir, 'DESCRIPTION', desc(line));
      expect(await found(id)).toHaveLength(0);
    });

    it('does not mistake a package whose name starts with R for the R version', async () => {
      createFile(dir, 'DESCRIPTION', desc('Depends: R (>= 4.1), R6'));
      expect((await found(id))[0].message).toContain('R6');
    });
  });

  describe('pkg-rd-value', () => {
    const id = 'pkg-rd-value';
    const rd = (body: string) => `\\name{f}\n\\alias{f}\n${body}\n\\title{F}\n\\usage{f()}\n`;

    it('reports an Rd file without a \\value section', async () => {
      createFile(dir, 'DESCRIPTION', desc());
      createFile(dir, 'man/f.Rd', rd(''));
      const f = await found(id);
      expect(f).toHaveLength(1);
      expect(f[0].message).toContain('f.Rd');
    });

    it('accepts a \\value section', async () => {
      createFile(dir, 'DESCRIPTION', desc());
      createFile(dir, 'man/f.Rd', rd('\\value{A number.}'));
      expect(await found(id)).toHaveLength(0);
    });

    it.each(['\\docType{data}', '\\docType{package}', '\\keyword{internal}', '\\keyword{datasets}'])(
      'does not ask for \\value in a topic with %s',
      async (marker) => {
        createFile(dir, 'DESCRIPTION', desc());
        createFile(dir, 'man/d.Rd', rd(marker));
        expect(await found(id)).toHaveLength(0);
      }
    );

    it('is silent when there is no man/ directory', async () => {
      createFile(dir, 'DESCRIPTION', desc());
      expect(await found(id)).toHaveLength(0);
    });
  });

  describe('pkg-testthat-in-suggests', () => {
    const id = 'pkg-testthat-in-suggests';

    it('reports tests without testthat in DESCRIPTION', async () => {
      createFile(dir, 'DESCRIPTION', desc());
      createFile(dir, 'tests/testthat/test-a.R', 'x\n');
      const f = await found(id);
      expect(f).toHaveLength(1);
      expect(f[0].message).toContain('testthat is not declared');
    });

    it.each(['Suggests: testthat (>= 3.0.0)', 'Imports: testthat'])('accepts %s', async (line) => {
      createFile(dir, 'DESCRIPTION', desc(line));
      createFile(dir, 'tests/testthat/test-a.R', 'x\n');
      expect(await found(id)).toHaveLength(0);
    });

    it('reports R Markdown vignettes without VignetteBuilder, knitr and rmarkdown', async () => {
      createFile(dir, 'DESCRIPTION', desc());
      createFile(dir, 'vignettes/intro.Rmd', '---\ntitle: Intro\n---\n');
      const f = await found(id);
      expect(f).toHaveLength(1);
      expect(f[0].message).toContain('VignetteBuilder: knitr');
      expect(f[0].message).toContain('knitr in Suggests');
      expect(f[0].message).toContain('rmarkdown in Suggests');
    });

    it('accepts vignettes with everything declared', async () => {
      createFile(dir, 'DESCRIPTION', desc('Suggests: knitr, rmarkdown', 'VignetteBuilder: knitr'));
      createFile(dir, 'vignettes/intro.Rmd', '---\ntitle: Intro\n---\n');
      expect(await found(id)).toHaveLength(0);
    });

    it('names only what is missing', async () => {
      createFile(dir, 'DESCRIPTION', desc('Suggests: knitr', 'VignetteBuilder: knitr'));
      createFile(dir, 'vignettes/intro.Rmd', '---\ntitle: Intro\n---\n');
      const f = await found(id);
      expect(f[0].message).toContain('rmarkdown in Suggests');
      expect(f[0].message).not.toContain('knitr in Suggests');
    });
  });
});

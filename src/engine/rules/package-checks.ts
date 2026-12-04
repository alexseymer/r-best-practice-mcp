/**
 * Package checks that stand in for parts of R CMD check, which the checker cannot run: dependencies declared in
 * DESCRIPTION, the LICENSE stub, the test runner, the maintainer, Depends, Rd \value and the packages that tests and
 * vignettes need. Each one reads files only.
 */
import type { ProjectFs } from '../project-fs.js';
import { RuleDef } from './types.js';
import type { Finding } from '../../types/finding.js';
import { findFiles, isDirectoryAt, maskRSource, pathExists, readText, stripBom } from './helpers.js';
import { fieldValue } from './package.js';

/** Packages that ship with R and need no entry in DESCRIPTION (apart from `Imports` for `importFrom`, which R checks itself). */
const BASE_PACKAGES = new Set([
  'base', 'compiler', 'datasets', 'graphics', 'grDevices', 'grid', 'methods', 'parallel', 'splines', 'stats', 'stats4',
  'tcltk', 'tools', 'utils',
]);

/** `pkg::name` and `pkg:::name`, not preceded by a name character, `$`, `@` or another colon. */
const NAMESPACE_USE = /(?:^|[^\w.:$@])([A-Za-z][A-Za-z0-9.]*)(:::?)(?=[A-Za-z.])/g;

/** Package names in the given DESCRIPTION fields, without version requirements such as `(>= 1.0)`. */
export function dependencyNames(desc: string, fields: string[]): Set<string> {
  const names = new Set<string>();
  for (const field of fields) {
    const value = fieldValue(desc, field);
    if (!value) continue;
    for (const part of value.split(',')) {
      const name = part.replace(/\([^)]*\)/g, '').trim();
      if (name) names.add(name);
    }
  }
  return names;
}

async function readDescription(fsys: ProjectFs, dirPath: string): Promise<string | null> {
  const text = await readText(fsys, `${dirPath}/DESCRIPTION`);
  return text === null ? null : stripBom(text).replace(/\r/g, '');
}

async function rFiles(fsys: ProjectFs, dirPath: string): Promise<string[]> {
  return findFiles(fsys, fsys.join(dirPath, 'R'), /\.[Rr]$/, { recursive: false });
}

const list = (items: string[], max = 5): string =>
  `${items.slice(0, max).join(', ')}${items.length > max ? ', ...' : ''}`;

export const packageCheckRules: RuleDef[] = [
  {
    id: 'pkg-undeclared-namespace-use',
    workflows: ['package'],
    async run({ dirPath, fsys }) {
      const desc = await readDescription(fsys, dirPath);
      if (desc === null) return [];
      const own = fieldValue(desc, 'Package') ?? '';
      const declared = dependencyNames(desc, ['Depends', 'Imports', 'Suggests', 'LinkingTo', 'Enhances']);

      const undeclared = new Map<string, { file: string; line: number }>();
      const internals = new Map<string, { file: string; line: number }>();
      for (const file of await rFiles(fsys, dirPath)) {
        const text = await readText(fsys, file);
        if (text === null) continue;
        const code = maskRSource(stripBom(text), true);
        for (const m of code.matchAll(NAMESPACE_USE)) {
          const pkg = m[1];
          if (BASE_PACKAGES.has(pkg) || pkg === own) continue;
          const at = m.index + m[0].indexOf(pkg);
          const where = { file, line: code.slice(0, at).split('\n').length };
          if (!declared.has(pkg) && !undeclared.has(pkg)) undeclared.set(pkg, where);
          if (m[2] === ':::' && !internals.has(pkg)) internals.set(pkg, where);
        }
      }

      const out: Finding[] = [];
      if (undeclared.size > 0) {
        const names = [...undeclared.keys()];
        const first = undeclared.get(names[0])!;
        out.push({
          id: 'pkg-undeclared-namespace-use',
          severity: 'important',
          category: 'dependency',
          message: `R/ calls ${list(names.map((n) => `${n}::`))} but ${names.length === 1 ? 'it is' : 'they are'} not declared in DESCRIPTION`,
          file: first.file,
          line: first.line,
          suggestions: [
            `Declare the package: usethis::use_package("${names[0]}") adds it to Imports, or to Suggests with type = "Suggests"`,
            'R CMD check fails with "no visible global function definition" or a missing-dependency error when a package is used but not declared',
          ],
          details: `Not declared: ${names.join(', ')}.`,
        });
      }
      if (internals.size > 0) {
        const names = [...internals.keys()];
        const first = internals.get(names[0])!;
        out.push({
          id: 'pkg-undeclared-namespace-use',
          severity: 'recommended',
          category: 'dependency',
          message: `Consider avoiding ::: for ${list(names)}: it reaches internal functions of another package`,
          file: first.file,
          line: first.line,
          suggestions: ['Use an exported function, or ask the other package to export it'],
        });
      }
      return out;
    },
  },
  {
    id: 'pkg-mit-license-stub',
    workflows: ['package'],
    async run({ dirPath, fsys }) {
      const desc = await readDescription(fsys, dirPath);
      if (desc === null) return [];
      const license = fieldValue(desc, 'License') ?? '';
      if (!/\b(MIT|BSD_2_clause|BSD_3_clause)\s*\+\s*file\s+LICEN[CS]E/.test(license)) return [];

      // A missing stub is reported by pkg-license; this rule checks what the stub contains.
      let file: string | undefined;
      for (const name of ['LICENSE', 'LICENCE']) {
        if (await pathExists(fsys, `${dirPath}/${name}`)) {
          file = `${dirPath}/${name}`;
          break;
        }
      }
      if (!file) return [];
      const text = await readText(fsys, file);
      if (text === null) return [];

      if (/Permission is hereby granted|Redistribution and use in source and binary forms/i.test(text)) {
        return [
          {
            id: 'pkg-mit-license-stub',
            severity: 'important',
            category: 'structure',
            message: `${fsys.basename(file)} holds the full license text, but "${license}" needs only a short stub with YEAR and COPYRIGHT HOLDER`,
            file,
            suggestions: [
              'Replace the file with two lines: YEAR: <year> and COPYRIGHT HOLDER: <name>',
              'Keep the full text in LICENSE.md and add ^LICENSE\\.md$ to .Rbuildignore (usethis::use_mit_license() does both)',
            ],
          },
        ];
      }
      const missing = [/^YEAR:/m.test(text) ? '' : 'YEAR', /^COPYRIGHT HOLDER:/m.test(text) ? '' : 'COPYRIGHT HOLDER'].filter(Boolean);
      if (missing.length === 0) return [];
      return [
        {
          id: 'pkg-mit-license-stub',
          severity: 'important',
          category: 'structure',
          message: `${fsys.basename(file)} for "${license}" is missing ${missing.join(' and ')}`,
          file,
          suggestions: ['Write the stub as two lines: YEAR: <year> and COPYRIGHT HOLDER: <name>'],
        },
      ];
    },
  },
  {
    id: 'pkg-testthat-runner',
    workflows: ['package'],
    async run({ dirPath, fsys }) {
      if (!(await pathExists(fsys, `${dirPath}/DESCRIPTION`))) return [];
      if (!(await isDirectoryAt(fsys, `${dirPath}/tests/testthat`))) return [];
      const runner = await readText(fsys, `${dirPath}/tests/testthat.R`);
      if (runner !== null && /\btest_check\s*\(/.test(maskRSource(stripBom(runner), true))) return [];
      return [
        {
          id: 'pkg-testthat-runner',
          severity: 'important',
          category: 'testing',
          message:
            runner === null
              ? 'tests/testthat/ exists but tests/testthat.R is missing, so R CMD check does not run the tests'
              : 'tests/testthat.R does not call test_check()',
          suggestions: ['Run usethis::use_testthat(3), which creates tests/testthat.R with test_check("<package>")'],
        },
      ];
    },
  },
  {
    id: 'pkg-authors-cre-email',
    workflows: ['package'],
    async run({ dirPath, fsys }) {
      const desc = await readDescription(fsys, dirPath);
      if (desc === null) return [];
      const authors = fieldValue(desc, 'Authors@R');

      if (authors === undefined) {
        // Without Authors@R the older Maintainer field must carry an e-mail address.
        const maintainer = fieldValue(desc, 'Maintainer');
        if (maintainer === undefined || /^[^<]+<[^@>\s]+@[^>\s]+>$/.test(maintainer)) return [];
        return [
          {
            id: 'pkg-authors-cre-email',
            severity: 'important',
            category: 'structure',
            message: 'The Maintainer field needs a name and an e-mail address: Maintainer: Name <name@example.org>',
            suggestions: ['Prefer Authors@R with person(..., email = "...", role = c("aut", "cre"))'],
          },
        ];
      }

      const people = personCalls(authors).map((call) => ({
        roles: roleNames(call),
        hasEmail: /email\s*=\s*["'][^"']*@[^"']+["']/.test(call),
      }));
      // as.person(), a variable or a vector built elsewhere: stay silent rather than guess.
      if (people.length === 0) return [];

      const cre = people.filter((p) => p.roles.includes('cre'));
      const problems: string[] = [];
      if (cre.length === 0) problems.push('no maintainer: one person needs role = "cre"');
      if (cre.length > 1) problems.push(`${cre.length} maintainers: exactly one person may have role = "cre"`);
      if (cre.length >= 1 && cre.some((p) => !p.hasEmail)) problems.push('the maintainer (role "cre") needs an email');
      if (!people.some((p) => p.roles.includes('aut'))) problems.push('no author: at least one person needs role "aut"');
      return problems.map((problem) => ({
        id: 'pkg-authors-cre-email',
        severity: 'important' as const,
        category: 'structure' as const,
        message: `Authors@R: ${problem}`,
        suggestions: ['Example: person("Ada", "Lovelace", email = "ada@example.org", role = c("aut", "cre"))'],
      }));
    },
  },
  {
    id: 'pkg-depends-packages',
    workflows: ['package'],
    async run({ dirPath, fsys }) {
      const desc = await readDescription(fsys, dirPath);
      if (desc === null) return [];
      const packages = [...dependencyNames(desc, ['Depends'])].filter((name) => name !== 'R');
      if (packages.length === 0) return [];
      return [
        {
          id: 'pkg-depends-packages',
          severity: 'important',
          category: 'dependency',
          message: `Depends lists ${list(packages)}: use Imports unless this package extends ${packages.length === 1 ? 'that package' : 'those packages'}`,
          suggestions: [
            'Move the package to Imports and call it as pkg::fun() or with @importFrom',
            'Keep it in Depends only for an extension package that users need attached (for example a ggplot2 extension)',
          ],
        },
      ];
    },
  },
  {
    id: 'pkg-rd-value',
    workflows: ['package'],
    async run({ dirPath, fsys }) {
      const files = await findFiles(fsys, fsys.join(dirPath, 'man'), /\.Rd$/, { recursive: false });
      const missing: string[] = [];
      for (const file of files) {
        const text = await readText(fsys, file);
        if (text === null) continue;
        // Data and package documentation, and internal topics, have no return value to describe.
        if (/\\docType\s*\{\s*(data|package)\s*\}|\\keyword\s*\{\s*(datasets|internal)\s*\}/.test(text)) continue;
        if (!/\\value\s*\{/.test(text)) missing.push(file);
      }
      if (missing.length === 0) return [];
      return [
        {
          id: 'pkg-rd-value',
          severity: 'important',
          category: 'documentation',
          message: `${missing.length} Rd file(s) have no \\value section: ${list(missing.map((f) => fsys.basename(f)))}`,
          file: missing[0],
          suggestions: [
            "Add #' @return (or @returns) to the roxygen block, also for functions that return nothing (say so: \"No return value, called for side effects\"), then run devtools::document()",
          ],
        },
      ];
    },
  },
  {
    id: 'pkg-testthat-in-suggests',
    workflows: ['package'],
    async run({ dirPath, fsys }) {
      const desc = await readDescription(fsys, dirPath);
      if (desc === null) return [];
      const declared = dependencyNames(desc, ['Depends', 'Imports', 'Suggests']);
      const out: Finding[] = [];

      if ((await isDirectoryAt(fsys, `${dirPath}/tests/testthat`)) && !declared.has('testthat')) {
        out.push({
          id: 'pkg-testthat-in-suggests',
          severity: 'important',
          category: 'dependency',
          message: 'tests/testthat/ exists but testthat is not declared in DESCRIPTION',
          suggestions: ['Run usethis::use_package("testthat", type = "Suggests") (usethis::use_testthat(3) does it)'],
        });
      }

      const vignettes = await findFiles(fsys, fsys.join(dirPath, 'vignettes'), /\.Rmd$/, { recursive: false });
      if (vignettes.length > 0) {
        const missing: string[] = [];
        if (fieldValue(desc, 'VignetteBuilder') === undefined) missing.push('VignetteBuilder: knitr');
        for (const name of ['knitr', 'rmarkdown']) if (!declared.has(name)) missing.push(`${name} in Suggests`);
        if (missing.length > 0) {
          out.push({
            id: 'pkg-testthat-in-suggests',
            severity: 'important',
            category: 'dependency',
            message: `vignettes/ has R Markdown files but DESCRIPTION lacks ${missing.join(' and ')}`,
            file: vignettes[0],
            suggestions: ['usethis::use_vignette() sets all three up'],
          });
        }
      }
      return out;
    },
  },
];

/** The argument text of each person(...) call in an Authors@R value, found by matching parentheses outside strings. */
function personCalls(text: string): string[] {
  const calls: string[] = [];
  // Not as.person( or my.person(: only person( itself, also as utils::person(.
  const start = /(?<![\w.])person\s*\(/g;
  let m: RegExpExecArray | null;
  while ((m = start.exec(text)) !== null) {
    const bodyStart = m.index + m[0].length;
    let depth = 1;
    let quote: string | null = null;
    let i = bodyStart;
    for (; i < text.length && depth > 0; i++) {
      const ch = text[i];
      if (quote) {
        if (ch === '\\') i++;
        else if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '(') depth++;
      else if (ch === ')') depth--;
    }
    calls.push(text.slice(bodyStart, i - 1));
    start.lastIndex = i;
  }
  return calls;
}

/** Role codes of one person(...) call: role = "cre" or role = c("aut", "cre"). */
function roleNames(call: string): string[] {
  const role = /\brole\s*=\s*(c\s*\(([^)]*)\)|"[^"]*"|'[^']*')/.exec(call);
  if (!role) return [];
  return [...role[1].matchAll(/["']([a-z]+)["']/g)].map((m) => m[1]);
}


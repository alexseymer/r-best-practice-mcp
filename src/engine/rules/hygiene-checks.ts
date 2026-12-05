/**
 * Second group of project hygiene checks: session and secret files in .gitignore, shinytest2 snapshots, `params` in
 * Quarto and R Markdown documents, and `attach()` or debugging calls left in scripts. They read files only.
 */
import { RuleDef } from './types.js';
import { findFiles, isDirectoryAt, lineAt, maskRSource, pathExists, readText, stripBom } from './helpers.js';
import { firstMatch, isIgnored, readIgnore } from './project-checks.js';
import { loadDocs } from './quarto.js';

const ATTACH = /(?<![\w.$@])attach\s*\(/;
const DEBUG_CALL = /(?:(?<![\w.$@:])|(?<=\bbase::))(?:browser|debugonce|debug|undebug|trace|untrace)\s*\(/;

/** True when the project keeps its history in Git or at least has a .gitignore. */
async function usesGit(fsys: Parameters<typeof isDirectoryAt>[0], dirPath: string): Promise<boolean> {
  return (await isDirectoryAt(fsys, fsys.join(dirPath, '.git'))) || (await pathExists(fsys, fsys.join(dirPath, '.gitignore')));
}

/** Names under `params:` in a YAML front matter (the keys one indent level below). */
function declaredParams(frontMatter: string): Set<string> {
  const names = new Set<string>();
  const lines = frontMatter.split(/\r?\n/);
  const start = lines.findIndex((l) => /^params\s*:\s*(?:#.*)?$/.test(l));
  if (start < 0) return names;
  let indent = -1;
  for (const line of lines.slice(start + 1)) {
    if (line.trim() === '' || /^\s*#/.test(line)) continue;
    const m = /^(\s+)([A-Za-z_.][\w.-]*)\s*:/.exec(line);
    if (!m) break;
    if (indent < 0) indent = m[1].length;
    if (m[1].length === indent) names.add(m[2]);
    else if (m[1].length < indent) break;
  }
  return names;
}

/** R code of a document: the lines inside fences and the inline `r ...` spans. Line numbers are kept. */
function documentCode(body: string): string {
  let inFence = false;
  return body
    .split(/\r?\n/)
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) {
        inFence = !inFence;
        return '';
      }
      if (inFence) return line;
      return [...line.matchAll(/`r\s+([^`]+)`/g)].map((m) => m[1]).join(' ');
    })
    .join('\n');
}

export const hygieneCheckRules: RuleDef[] = [
  {
    id: 'analysis-gitignore-session-files',
    workflows: ['analysis'],
    async run({ dirPath, fsys }) {
      if (!(await usesGit(fsys, dirPath))) return [];
      const rules = (await readIgnore(fsys, dirPath)) ?? [];
      const missing = [
        ['.Rhistory', false],
        ['.RData', false],
        ['.Rproj.user', true],
      ].filter(([name, dir]) => !isIgnored(rules, name as string, dir as boolean));
      if (missing.length === 0) return [];
      const names = missing.map(([n]) => n as string);
      return [
        {
          id: 'analysis-gitignore-session-files',
          severity: 'recommended',
          category: 'structure',
          message: `Consider adding ${names.join(', ')} to .gitignore: R and RStudio write these session files into the project`,
          file: fsys.join(dirPath, '.gitignore'),
          suggestions: ['Run usethis::git_vaccinate() once, or add the names to the project .gitignore'],
        },
      ];
    },
  },
  {
    id: 'analysis-secrets-files-ignored',
    workflows: ['analysis'],
    async run({ dirPath, fsys }) {
      if (!(await usesGit(fsys, dirPath))) return [];
      const rules = (await readIgnore(fsys, dirPath)) ?? [];
      for (const name of ['.httr-oauth', '.Renviron', '.Ruserdata']) {
        if (!(await pathExists(fsys, fsys.join(dirPath, name))) || isIgnored(rules, name)) continue;
        return [
          {
            id: 'analysis-secrets-files-ignored',
            severity: 'recommended',
            category: 'security',
            message: `Consider adding ${name} to .gitignore: it can hold credentials or user data and is not ignored`,
            file: fsys.join(dirPath, name),
            suggestions: [`Add ${name} to .gitignore; keep a .Renviron.example without values for collaborators`],
          },
        ];
      }
      return [];
    },
  },
  {
    id: 'shinytest-snaps-hygiene',
    workflows: ['shinytest', 'shiny'],
    async run({ dirPath, fsys }) {
      const snaps = fsys.join(dirPath, 'tests', 'testthat', '_snaps');
      if (!(await isDirectoryAt(fsys, snaps))) return [];
      const rules = (await readIgnore(fsys, dirPath)) ?? [];
      if (isIgnored(rules, 'tests/testthat/_snaps', true)) {
        return [
          {
            id: 'shinytest-snaps-hygiene',
            severity: 'recommended',
            category: 'testing',
            message: 'Consider committing tests/testthat/_snaps: .gitignore ignores it, so CI has nothing to compare against',
            file: fsys.join(dirPath, '.gitignore'),
            suggestions: ['Remove the pattern that ignores _snaps; commit the accepted snapshots'],
          },
        ];
      }
      const stray = await findFiles(fsys, snaps, /\.new\.[A-Za-z]+$/);
      if (stray.length > 0) {
        return [
          {
            id: 'shinytest-snaps-hygiene',
            severity: 'recommended',
            category: 'testing',
            message: `Consider deleting ${fsys.basename(stray[0])}: *.new.* files are failed snapshot candidates and are not meant to be committed`,
            file: stray[0],
            suggestions: ['Accept the change with testthat::snapshot_accept() or delete the file', 'Add *.new.png and *.new.json to .gitignore'],
          },
        ];
      }
      if (!isIgnored(rules, 'tests/testthat/_snaps/app/001.new.png')) {
        return [
          {
            id: 'shinytest-snaps-hygiene',
            severity: 'recommended',
            category: 'testing',
            message: 'Consider adding *.new.png and *.new.json to .gitignore: failed snapshot candidates are written next to the snapshots',
            file: fsys.join(dirPath, '.gitignore'),
            suggestions: ['Add the lines *.new.png and *.new.json to .gitignore'],
          },
        ];
      }
      return [];
    },
  },
  {
    id: 'quarto-params-declared',
    workflows: ['quarto', 'rmarkdown'],
    async run({ dirPath, fsys, workflow }) {
      const docs = await loadDocs(fsys, dirPath, workflow === 'quarto' ? /\.qmd$/ : /\.Rmd$/);
      for (const doc of docs) {
        const text = stripBom((await readText(fsys, doc.file)) ?? '');
        const body = text.replace(/^---\r?\n[\s\S]*?\r?\n---[^\n]*/, (m) => m.replace(/[^\n]/g, ''));
        const code = maskRSource(documentCode(body), false);
        // A document that defines its own `params` object, or takes one as an argument, is not using the YAML ones.
        if (/(?<![\w.$@])params\s*(?:<-|=(?!=))|function\s*\([^)]*\bparams\b/.test(code)) continue;
        const declared = declaredParams(doc.frontMatter);
        const used = [
          ...code.matchAll(/(?<![\w.$@])params\s*\$\s*([A-Za-z_.][\w.]*)/g),
          ...code.matchAll(/(?<![\w.$@])params\s*\[\[\s*["']([^"']+)["']\s*\]\]/g),
        ];
        const missing = used.filter((m) => !declared.has(m[1]));
        if (missing.length === 0) continue;
        const first = missing.sort((a, b) => a.index - b.index)[0];
        return [
          {
            id: 'quarto-params-declared',
            severity: 'important',
            category: 'structure',
            message: `params$${first[1]} is used but not declared under params: in the YAML header, so rendering fails`,
            file: doc.file,
            line: lineAt(code, first.index),
            suggestions: [`Declare it in the YAML header:\nparams:\n  ${first[1]}: <default value>`],
          },
        ];
      }
      return [];
    },
  },
  {
    id: 'rscript-no-attach',
    workflows: ['r-script', 'analysis'],
    async run({ dirPath, fsys }) {
      const hit = await firstMatch(fsys, dirPath, ATTACH);
      if (!hit) return [];
      return [
        {
          id: 'rscript-no-attach',
          severity: 'recommended',
          category: 'style',
          message: 'Consider avoiding attach(): it puts a data frame\'s columns on the search path and can mask other objects',
          file: hit.file,
          line: hit.line,
          suggestions: ['Use df$col, with(df, ...) or the data argument of the function, for example lm(y ~ x, data = df)'],
        },
      ];
    },
  },
  {
    id: 'rscript-no-debug-leftovers',
    workflows: ['r-script', 'analysis'],
    async run({ dirPath, fsys }) {
      const hit = await firstMatch(fsys, dirPath, DEBUG_CALL);
      if (!hit) return [];
      return [
        {
          id: 'rscript-no-debug-leftovers',
          severity: 'recommended',
          category: 'style',
          message: 'Consider removing the debugging call: browser(), debug(), debugonce() or trace() stops a non-interactive run',
          file: hit.file,
          line: hit.line,
          suggestions: ['Delete the call before committing; use the RStudio breakpoint instead of editing the code'],
        },
      ];
    },
  },
];

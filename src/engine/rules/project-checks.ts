/**
 * Checks on project hygiene: renv wiring, what .gitignore hides, saved workspaces, and scripts that wipe the
 * workspace or install packages. The .gitignore matching is a small subset of git's rules (comments, negation,
 * `*`, `?`, `**`, a trailing `/`, a leading `/`), enough for the files named here.
 */
import type { ProjectFs } from '../project-fs.js';
import { RuleDef } from './types.js';
import {
  DEFAULT_SKIPPED_DIRS,
  MAX_FILES,
  compareNames,
  findFiles,
  lineAt,
  maskRSource,
  pathExists,
  readText,
} from './helpers.js';
import { Finding } from '../../types/finding.js';

interface IgnoreRule {
  negated: boolean;
  dirOnly: boolean;
  anchored: boolean;
  regex: RegExp;
}

function parseGitignore(text: string): IgnoreRule[] {
  const rules: IgnoreRule[] = [];
  for (const raw of text.split(/\r?\n/)) {
    let line = raw.trim();
    if (line === '' || line.startsWith('#')) continue;
    const negated = line.startsWith('!');
    if (negated) line = line.slice(1);
    const dirOnly = line.endsWith('/');
    if (dirOnly) line = line.slice(0, -1);
    const anchored = line.includes('/');
    line = line.replace(/^\//, '');
    if (line === '') continue;
    const source = line
      .split('')
      .map((c) => (c === '*' ? '\uE000' : c === '?' ? '\uE001' : c.replace(/[.+^${}()|[\]\\]/g, '\\$&')))
      .join('')
      .replace(/\uE000\uE000/g, '.*')
      .replace(/\uE000/g, '[^/]*')
      .replace(/\uE001/g, '[^/]');
    rules.push({ negated, dirOnly, anchored, regex: new RegExp(`^${source}$`) });
  }
  return rules;
}

/** Whether the last matching rule ignores this exact path (isDir tells a directory from a file). */
function matchesLast(rules: IgnoreRule[], path: string, isDir: boolean): boolean {
  let ignored = false;
  const base = path.slice(path.lastIndexOf('/') + 1);
  for (const r of rules) {
    if (r.dirOnly && !isDir) continue;
    if (r.regex.test(r.anchored ? path : base)) ignored = !r.negated;
  }
  return ignored;
}

/** True when the path, or a directory above it, is ignored. Git cannot re-include inside an ignored directory. */
export function isIgnored(rules: IgnoreRule[], path: string, isDir = false): boolean {
  const parts = path.split('/');
  for (let i = 1; i < parts.length; i++) {
    if (matchesLast(rules, parts.slice(0, i).join('/'), true)) return true;
  }
  return matchesLast(rules, path, isDir);
}

export async function readIgnore(fsys: ProjectFs, dirPath: string): Promise<IgnoreRule[] | null> {
  const text = await readText(fsys, fsys.join(dirPath, '.gitignore'));
  return text === null ? null : parseGitignore(text);
}

const R_FILE = /\.[Rr]$/;
const R_OR_DOC = /\.([Rr]|[Rr]md|qmd)$/;

/** R code of a file: .R as is; for .Rmd/.qmd only the lines inside code fences. Line numbers are preserved. */
function codeOf(file: string, text: string): string {
  if (R_FILE.test(file)) return maskRSource(text, true);
  let inFence = false;
  const lines = text.split(/\r?\n/).map((line) => {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      return '';
    }
    return inFence ? line : '';
  });
  return maskRSource(lines.join('\n'), true);
}

/** R, Rmd and qmd files in the project root and in each first-level directory, capped at MAX_FILES. */
async function listCodeFiles(fsys: ProjectFs, dirPath: string): Promise<string[]> {
  const out = await findFiles(fsys, dirPath, R_OR_DOC, { recursive: false });
  let entries: Awaited<ReturnType<typeof fsys.readdir>> = [];
  try {
    entries = await fsys.readdir(dirPath);
  } catch {
    return out;
  }
  const dirs = entries
    .filter((e) => e.isDirectory && !e.name.startsWith('.') && !DEFAULT_SKIPPED_DIRS.includes(e.name))
    .map((e) => e.name)
    .sort(compareNames);
  for (const name of dirs) {
    if (out.length >= MAX_FILES) break;
    out.push(...(await findFiles(fsys, fsys.join(dirPath, name), R_OR_DOC, { recursive: false })));
  }
  return out.slice(0, MAX_FILES);
}

const RM_ALL = /(?:^|[^\w.$@])rm\s*\(\s*list\s*=\s*ls\s*\(\s*(?:all\.names\s*=\s*(?:TRUE|T)\s*)?\)\s*\)/;
const INSTALL_CALL =
  /(?:^|[^\w.$@])(?:install\.packages|(?:remotes|devtools)::install_[A-Za-z_]+|pak::(?:pkg_install|pak)|BiocManager::install)\s*\(/;
/** Scripts that exist to install things. */
const INSTALL_SCRIPT = /^(?:install|setup|bootstrap)[\w.-]*\.[Rr]$/i;

export async function firstMatch(
  fsys: ProjectFs,
  dirPath: string,
  pattern: RegExp,
  skip: (file: string) => boolean = () => false
): Promise<{ file: string; line: number } | null> {
  for (const file of await listCodeFiles(fsys, dirPath)) {
    if (skip(file)) continue;
    const text = await readText(fsys, file);
    if (text === null) continue;
    const code = codeOf(file, text);
    const m = pattern.exec(code);
    if (m) return { file, line: lineAt(code, m.index + (m[0].length - m[0].trimStart().length)) };
  }
  return null;
}

export const projectCheckRules: RuleDef[] = [
  {
    id: 'renv-activate-profile',
    workflows: ['renv'],
    async run({ dirPath, fsys }) {
      if (!(await pathExists(fsys, fsys.join(dirPath, 'renv', 'activate.R')))) return [];
      const profile = await readText(fsys, fsys.join(dirPath, '.Rprofile'));
      const code = profile === null ? '' : maskRSource(profile, false);
      if (/source\s*\(\s*["'][^"']*renv[\\/]activate\.R["']/.test(code)) return [];
      return [
        {
          id: 'renv-activate-profile',
          severity: 'important',
          category: 'dependency',
          message:
            profile === null
              ? 'renv/activate.R exists but there is no .Rprofile, so R does not start renv'
              : '.Rprofile does not source renv/activate.R, so R does not start renv',
          file: fsys.join(dirPath, '.Rprofile'),
          suggestions: [
            'Run renv::activate() to write source("renv/activate.R") into .Rprofile',
            'Commit .Rprofile together with renv/activate.R',
          ],
        },
      ];
    },
  },
  {
    id: 'renv-gitignore-overreach',
    workflows: ['renv'],
    async run({ dirPath, fsys }) {
      const rules = await readIgnore(fsys, dirPath);
      if (rules === null) return [];
      const shared = ['renv.lock', 'renv/activate.R', 'renv/settings.json', '.Rprofile'];
      const findings: Finding[] = [];
      for (const path of shared) {
        const exists = await pathExists(fsys, fsys.join(dirPath, ...path.split('/')));
        if (!exists || !isIgnored(rules, path)) continue;
        findings.push({
          id: 'renv-gitignore-overreach',
          severity: 'important',
          category: 'dependency',
          message: `Consider committing ${path}: .gitignore ignores it, so collaborators cannot restore the environment`,
          file: fsys.join(dirPath, '.gitignore'),
          suggestions: [
            `Remove the pattern that matches ${path}, or add !${path} after it`,
            'Ignore only renv/library/, renv/local/, renv/cellar/, renv/lib/ and renv/staging/ (renv does this in renv/.gitignore)',
          ],
        });
      }
      return findings.slice(0, 1);
    },
  },
  {
    id: 'targets-gitignore-store',
    workflows: ['targets'],
    async run({ dirPath, fsys }) {
      if (!(await pathExists(fsys, fsys.join(dirPath, '_targets.R')))) return [];
      const rules = (await readIgnore(fsys, dirPath)) ?? [];
      if (isIgnored(rules, '_targets', true)) return [];
      return [
        {
          id: 'targets-gitignore-store',
          severity: 'recommended',
          category: 'structure',
          message: 'Consider ignoring the targets data store: .gitignore does not list _targets/',
          file: fsys.join(dirPath, '.gitignore'),
          suggestions: [
            'Add _targets/ to .gitignore (keep _targets/meta/ only if you want to share the pipeline state)',
            'Run targets::tar_git_ok() or use_git_ignore() style helpers if unsure',
          ],
        },
      ];
    },
  },
  {
    id: 'rscript-no-rm-all',
    workflows: ['r-script', 'analysis'],
    async run({ dirPath, fsys }) {
      const hit = await firstMatch(fsys, dirPath, RM_ALL);
      if (!hit) return [];
      return [
        {
          id: 'rscript-no-rm-all',
          severity: 'recommended',
          category: 'style',
          message: 'Consider not clearing the workspace: rm(list = ls()) does not give a fresh R session',
          file: hit.file,
          line: hit.line,
          suggestions: [
            'Restart R (Session > Restart R, Ctrl/Cmd+Shift+F10) and make the script self-contained',
            'In RStudio, set Tools > Global Options > General > Save workspace to Never',
          ],
        },
      ];
    },
  },
  {
    id: 'rscript-no-install-packages',
    workflows: ['r-script', 'analysis'],
    async run({ dirPath, fsys }) {
      const hit = await firstMatch(fsys, dirPath, INSTALL_CALL, (file) =>
        INSTALL_SCRIPT.test(file.slice(file.lastIndexOf('/') + 1))
      );
      if (!hit) return [];
      return [
        {
          id: 'rscript-no-install-packages',
          severity: 'recommended',
          category: 'dependency',
          message: 'Consider not installing packages from an analysis script: it changes the reader\'s library',
          file: hit.file,
          line: hit.line,
          suggestions: [
            'Declare dependencies in renv.lock (renv::snapshot()) or DESCRIPTION and let the reader install them',
            'Keep install commands in the README or in a setup script that is run once',
          ],
        },
      ];
    },
  },
  {
    id: 'analysis-no-saved-workspace',
    workflows: ['analysis'],
    async run({ dirPath, fsys }) {
      const files = await findFiles(fsys, dirPath, /^\.(?:RData|Rdata|Rhistory)$/, {
        recursive: false,
        includeHidden: true,
      });
      if (files.length === 0) return [];
      return [
        {
          id: 'analysis-no-saved-workspace',
          severity: 'recommended',
          category: 'structure',
          message: `Consider deleting ${files[0].slice(files[0].lastIndexOf('/') + 1)}: a saved workspace makes results depend on hidden state`,
          file: files[0],
          suggestions: [
            'Delete the file and add .RData and .Rhistory to .gitignore',
            'Set RStudio to never save or restore the workspace (usethis::use_blank_slate())',
          ],
        },
      ];
    },
  },
];

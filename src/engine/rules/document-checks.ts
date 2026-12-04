/**
 * Checks for Quarto, R Markdown and bookdown documents that catch errors the render would raise: duplicate chunk labels,
 * cross-references without a target, the `!r` YAML tag, an ignored `_freeze/` directory, bookdown chapters without a
 * level-1 heading, and figure labels with characters bookdown cannot use. They read files only.
 */
import type { ProjectFs } from '../project-fs.js';
import { RuleDef } from './types.js';
import { anyExists, findFiles, lineAt, readText, stripBom } from './helpers.js';
import { loadDocs, summarize, type Chunk, type LoadedDoc } from './quarto.js';

/** The label of an R chunk: `#| label: x`, `{r x, ...}` or `{r, label = "x"}`. */
export function chunkLabel(chunk: Chunk): string | undefined {
  for (const line of chunk.optionLines) {
    const m = /^#\|\s*label\s*:\s*["']?([^"'\s]+)["']?\s*$/.exec(line);
    if (m) return m[1];
  }
  const named = /(?:^\{r|,)\s*label\s*=\s*["']?([^"',}\s]+)/.exec(chunk.header);
  if (named) return named[1];
  const first = /^\{r\s+([^\s,=}]+)(?=[\s,}])/.exec(chunk.header);
  return first ? first[1] : undefined;
}

const KINDS = '(?:fig|tbl|sec|eq|lst|thm|lem|cor|prp|cnj|def|exm|exr)';
/** `@fig-name`, not preceded by a word character, `@` or `.` (so an e-mail address is not a reference). */
const REFERENCE = new RegExp(`(?<![\\w@.])@(${KINDS}-[A-Za-z0-9_.:-]*[A-Za-z0-9_])`, 'g');
/** `{#fig-name}` and `{#fig-name fig-alt="..."}`: an explicit id. */
const EXPLICIT_ID = new RegExp(`\\{[^}]*#(${KINDS}-[A-Za-z0-9_.:-]+)`, 'g');
/** `#| label: fig-name` in a chunk of any language. */
const OPTION_LABEL = new RegExp(`^\\s*#\\|\\s*label\\s*:\\s*["']?(${KINDS}-[A-Za-z0-9_.:-]+)`, 'gm');

const DUPLICATES_ALLOWED = /knitr\.duplicate\.label\s*=\s*["']allow["']/;

async function textOf(fsys: ProjectFs, file: string): Promise<string> {
  return stripBom((await readText(fsys, file)) ?? '');
}

export const documentCheckRules: RuleDef[] = [
  {
    id: 'quarto-unique-labels',
    workflows: ['quarto', 'rmarkdown', 'bookdown'],
    async run({ dirPath, fsys, workflow }) {
      const docs = await loadDocs(fsys, dirPath, workflow === 'quarto' ? /\.qmd$/ : /\.Rmd$/);
      // In a bookdown book every chapter is knitted into one document, so labels must be unique across files.
      const scopes: LoadedDoc[][] = workflow === 'bookdown' ? [docs] : docs.map((d) => [d]);

      const duplicates: Array<{ label: string; file: string; line: number }> = [];
      for (const scope of scopes) {
        const seen = new Set<string>();
        for (const doc of scope) {
          if (DUPLICATES_ALLOWED.test(await textOf(fsys, doc.file))) continue;
          for (const chunk of doc.chunks) {
            const label = chunkLabel(chunk);
            if (label === undefined) continue;
            if (seen.has(label)) duplicates.push({ label, file: doc.file, line: chunk.line });
            else seen.add(label);
          }
        }
      }
      if (duplicates.length === 0) return [];
      const first = duplicates[0];
      return [
        {
          id: 'quarto-unique-labels',
          severity: 'important',
          category: 'structure',
          message: `Chunk label "${first.label}" is used more than once${workflow === 'bookdown' ? ' in the book' : ' in this document'}; knitr stops with "duplicate label"`,
          file: first.file,
          line: first.line,
          suggestions: ['Give every chunk its own label (#| label: name)'],
          details: `Duplicate labels: ${summarize(duplicates.map((d) => `${d.label} (${fsys.basename(d.file)}:${d.line})`))}`,
        },
      ];
    },
  },
  {
    id: 'quarto-crossref-targets',
    workflows: ['quarto'],
    async run({ dirPath, fsys }) {
      const docs = await loadDocs(fsys, dirPath, /\.qmd$/);
      // In a Quarto project (a book or website) a reference can point into another file, and includes add more files.
      const isProject = await anyExists(fsys, dirPath, ['_quarto.yml', '_quarto.yaml']);
      const extra = isProject ? await findFiles(fsys, dirPath, /\.(?:md|Rmd)$/) : [];

      const texts = new Map<string, string>();
      for (const doc of docs) texts.set(doc.file, await textOf(fsys, doc.file));
      for (const file of extra) if (!texts.has(file)) texts.set(file, await textOf(fsys, file));

      const targetsOf = (text: string): Set<string> => {
        const ids = new Set<string>();
        for (const m of text.matchAll(EXPLICIT_ID)) ids.add(m[1]);
        for (const m of text.matchAll(OPTION_LABEL)) ids.add(m[1]);
        return ids;
      };
      const projectTargets = new Set<string>();
      if (isProject) for (const text of texts.values()) for (const id of targetsOf(text)) projectTargets.add(id);

      const missing = new Map<string, { file: string; line: number }>();
      for (const doc of docs) {
        const text = texts.get(doc.file) ?? '';
        const known = isProject ? projectTargets : targetsOf(text);
        for (const line of doc.narrative) {
          // Inline code is not a reference.
          for (const m of line.replace(/`[^`]*`/g, '').matchAll(REFERENCE)) {
            if (known.has(m[1]) || missing.has(m[1])) continue;
            const at = text.indexOf(`@${m[1]}`);
            missing.set(m[1], { file: doc.file, line: at < 0 ? 1 : lineAt(text, at) });
          }
        }
      }
      if (missing.size === 0) return [];
      const ids = [...missing.keys()];
      const first = missing.get(ids[0])!;
      return [
        {
          id: 'quarto-crossref-targets',
          severity: 'important',
          category: 'structure',
          message: `@${ids[0]} has no target: Quarto prints "?@${ids[0]}" instead of a number`,
          file: first.file,
          line: first.line,
          suggestions: [
            'Label the figure or table chunk (#| label: fig-name) or give the heading an id ({#sec-name})',
            'Check the spelling: the label must match the reference exactly',
          ],
          details: `References without a target: ${summarize(ids.map((id) => `@${id}`))}`,
        },
      ];
    },
  },
  {
    id: 'quarto-yaml-expr-tag',
    workflows: ['quarto'],
    async run({ dirPath, fsys }) {
      // `!r` is the R Markdown tag for an R expression; Quarto YAML uses `!expr`.
      const R_TAG = /(?:^|[\s:])!r(?=\s|$)/m;
      const hits: Array<{ file: string; line: number }> = [];

      for (const doc of await loadDocs(fsys, dirPath, /\.qmd$/)) {
        const text = await textOf(fsys, doc.file);
        const lines = text.split(/\r?\n/);
        lines.forEach((line, index) => {
          const isOption = line.trim().startsWith('#|');
          const inFrontMatter = index > 0 && doc.frontMatter !== '' && index <= doc.frontMatter.split('\n').length;
          if ((isOption || inFrontMatter) && R_TAG.test(line)) hits.push({ file: doc.file, line: index + 1 });
        });
      }
      for (const name of ['_quarto.yml', '_quarto.yaml', '_metadata.yml', '_metadata.yaml']) {
        const file = fsys.join(dirPath, name);
        const lines = (await textOf(fsys, file)).split(/\r?\n/);
        lines.forEach((line, index) => {
          if (R_TAG.test(line)) hits.push({ file, line: index + 1 });
        });
      }
      if (hits.length === 0) return [];
      return [
        {
          id: 'quarto-yaml-expr-tag',
          severity: 'important',
          category: 'structure',
          message: 'The !r YAML tag is not valid in Quarto: use !expr',
          file: hits[0].file,
          line: hits[0].line,
          suggestions: ['Replace !r with !expr, for example `#| fig-cap: !expr paste("n =", nrow(df))`'],
          details: `Found ${hits.length} place(s): ${summarize(hits.map((h) => `${fsys.basename(h.file)}:${h.line}`))}`,
        },
      ];
    },
  },
  {
    id: 'quarto-freeze-committed',
    workflows: ['quarto'],
    async run({ dirPath, fsys }) {
      let config = '';
      for (const name of ['_quarto.yml', '_quarto.yaml']) {
        config = await textOf(fsys, fsys.join(dirPath, name));
        if (config !== '') break;
      }
      if (!/^\s*freeze\s*:\s*(?:auto|true)\s*(?:#.*)?$/m.test(config)) return [];
      const ignore = await textOf(fsys, fsys.join(dirPath, '.gitignore'));
      const line = ignore.split(/\r?\n/).findIndex((l) => /^\/?_freeze\/?\s*$/.test(l.trim()));
      if (line < 0) return [];
      return [
        {
          id: 'quarto-freeze-committed',
          severity: 'important',
          category: 'structure',
          message: '_freeze/ is listed in .gitignore although freeze is on: commit it so that CI and collaborators do not re-run the code',
          file: fsys.join(dirPath, '.gitignore'),
          line: line + 1,
          suggestions: ['Remove _freeze from .gitignore and commit the _freeze/ directory'],
        },
      ];
    },
  },
  {
    id: 'bookdown-chapter-heading',
    workflows: ['bookdown'],
    async run({ dirPath, fsys }) {
      const files = await findFiles(fsys, dirPath, /\.Rmd$/, { recursive: false });
      const bad: Array<{ file: string; line: number; what: string }> = [];
      for (const file of files) {
        const name = fsys.basename(file);
        // bookdown skips files that start with "_" and README.Rmd; index.Rmd opens the book and may start with a title block.
        if (name === 'index.Rmd' || name === 'README.Rmd' || name.startsWith('_')) continue;
        const first = firstHeading(await textOf(fsys, file));
        if (first === 'setext') continue;
        if (first === null) bad.push({ file, line: 1, what: 'has no heading' });
        else if (first.level !== 1) bad.push({ file, line: first.line, what: `starts with a level-${first.level} heading` });
      }
      if (bad.length === 0) return [];
      return [
        {
          id: 'bookdown-chapter-heading',
          severity: 'important',
          category: 'structure',
          message: `${bad.length} chapter file(s) do not start with a level-1 heading: bookdown makes a chapter from each # heading`,
          file: bad[0].file,
          line: bad[0].line,
          suggestions: ['Begin each chapter file with a single "# Chapter title" heading'],
          details: `Files: ${summarize(bad.map((b) => `${fsys.basename(b.file)} (${b.what})`))}`,
        },
      ];
    },
  },
  {
    id: 'bookdown-figure-label-chars',
    workflows: ['bookdown'],
    async run({ dirPath, fsys }) {
      const bad: Array<{ file: string; line: number; label: string }> = [];
      for (const doc of await loadDocs(fsys, dirPath, /\.Rmd$/, false)) {
        for (const chunk of doc.chunks) {
          const captioned = /fig\.cap\s*=/.test(chunk.header) || chunk.optionLines.some((l) => /^#\|\s*fig[.-]cap\s*:/.test(l));
          const label = chunkLabel(chunk);
          if (!captioned || label === undefined) continue;
          if (/[^A-Za-z0-9/-]/.test(label)) bad.push({ file: doc.file, line: chunk.line, label });
        }
      }
      if (bad.length === 0) return [];
      return [
        {
          id: 'bookdown-figure-label-chars',
          severity: 'important',
          category: 'naming',
          message: `Figure chunk label "${bad[0].label}" has characters bookdown cannot cross-reference: use only letters, digits, "/" and "-"`,
          file: bad[0].file,
          line: bad[0].line,
          suggestions: ['Rename the label, for example my-plot instead of my_plot, and update the \\@ref(fig:...) references'],
          details: `Labels: ${summarize(bad.map((b) => b.label))}`,
        },
      ];
    },
  },
];

/**
 * The first heading of an R Markdown chapter, outside the YAML header and code blocks. `'setext'` means the file uses
 * an underlined heading, which is accepted without a level check.
 */
function firstHeading(text: string): { level: number; line: number } | 'setext' | null {
  const lines = text.split(/\r?\n/);
  let i = 0;
  if (lines[0]?.trim() === '---') {
    for (let j = 1; j < lines.length; j++) {
      if (lines[j].trim() === '---' || lines[j].trim() === '...') {
        i = j + 1;
        break;
      }
    }
  }
  let fence: string | null = null;
  for (; i < lines.length; i++) {
    const line = lines[i];
    const open = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    if (fence) {
      if (open && open[1][0] === fence[0] && open[1].length >= fence.length) fence = null;
      continue;
    }
    if (open) {
      fence = open[1];
      continue;
    }
    const atx = /^(#{1,6})\s+\S/.exec(line);
    if (atx) return { level: atx[1].length, line: i + 1 };
    if (i + 1 < lines.length && line.trim() !== '' && /^(?:=+|-+)\s*$/.test(lines[i + 1])) return 'setext';
  }
  return null;
}


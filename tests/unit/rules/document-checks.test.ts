import { createTempDir, cleanupTempDir, createFile } from '../../fixtures/setup';
import { findingsFor } from '../../fixtures/rules';
import { Workflow } from '../../../src/types/workflow';

const chunk = (label: string, body = 'plot(1)') => '```{r}\n#| label: ' + label + '\n' + body + '\n```\n';
const YAML = '---\ntitle: "T"\n---\n\n';

describe('Quarto, R Markdown and bookdown document checks', () => {
  let dir: string;
  beforeEach(() => {
    dir = createTempDir();
  });
  afterEach(() => cleanupTempDir(dir));

  const found = async (workflow: Workflow, id: string) => (await findingsFor(dir, workflow)).filter((f) => f.id === id);

  describe('quarto-unique-labels', () => {
    const id = 'quarto-unique-labels';

    it('reports a label used twice in one .qmd, with the line of the second use', async () => {
      createFile(dir, 'report.qmd', YAML + chunk('plot') + '\n' + chunk('plot'));
      const f = await found('quarto', id);
      expect(f).toHaveLength(1);
      expect(f[0].severity).toBe('important');
      expect(f[0].message).toContain('"plot"');
      expect(f[0].line).toBe(10);
      expect(f[0].details).toContain('report.qmd:10');
    });

    it('accepts distinct labels, and the same label in two different documents', async () => {
      createFile(dir, 'a.qmd', YAML + chunk('plot'));
      createFile(dir, 'b.qmd', YAML + chunk('plot'));
      expect(await found('quarto', id)).toHaveLength(0);
    });

    it.each([
      ['a header label', '```{r plot}\n1\n```\n\n```{r plot, echo=FALSE}\n2\n```\n'],
      ['label = in the header', '```{r, label="plot"}\n1\n```\n\n```{r, label = "plot"}\n2\n```\n'],
    ])('finds duplicates in %s (R Markdown)', async (_label, body) => {
      createFile(dir, 'report.Rmd', '---\ntitle: T\n---\n\n' + body);
      expect(await found('rmarkdown', id)).toHaveLength(1);
    });

    it('does not take chunk options for labels', async () => {
      createFile(dir, 'report.Rmd', '---\ntitle: T\n---\n\n```{r echo=FALSE}\n1\n```\n\n```{r echo=FALSE}\n2\n```\n');
      expect(await found('rmarkdown', id)).toHaveLength(0);
    });

    it('skips a document that allows duplicate labels', async () => {
      createFile(
        dir,
        'report.Rmd',
        '---\ntitle: T\n---\n\n```{r setup}\noptions(knitr.duplicate.label = "allow")\n```\n\n```{r a}\n1\n```\n\n```{r a}\n2\n```\n'
      );
      expect(await found('rmarkdown', id)).toHaveLength(0);
    });

    it('checks labels across all chapters of a bookdown book', async () => {
      createFile(dir, 'index.Rmd', '---\ntitle: B\n---\n');
      createFile(dir, '01-a.Rmd', '# A\n\n```{r shared}\n1\n```\n');
      createFile(dir, '02-b.Rmd', '# B\n\n```{r shared}\n2\n```\n');
      const f = await found('bookdown', id);
      expect(f).toHaveLength(1);
      expect(f[0].message).toContain('in the book');
    });
  });

  describe('quarto-crossref-targets', () => {
    const id = 'quarto-crossref-targets';
    const figure = (label: string) => '```{r}\n#| label: ' + label + '\n#| fig-cap: "Cap"\nplot(1)\n```\n';

    it('reports a reference whose label is misspelled', async () => {
      createFile(dir, 'report.qmd', YAML + 'See @fig-scatter for the trend.\n\n' + figure('fig-scater'));
      const f = await found('quarto', id);
      expect(f).toHaveLength(1);
      expect(f[0].message).toContain('@fig-scatter');
      expect(f[0].severity).toBe('important');
      expect(f[0].line).toBe(5);
    });

    it('accepts a reference with a chunk label, a heading id, a div id and an equation id', async () => {
      createFile(
        dir,
        'report.qmd',
        YAML +
          '# Intro {#sec-intro}\n\nSee @fig-a, @sec-intro, @tbl-t and @eq-e.\n\n' +
          figure('fig-a') +
          '\n::: {#tbl-t}\nTable\n:::\n\n$$ x = 1 $$ {#eq-e}\n'
      );
      expect(await found('quarto', id)).toHaveLength(0);
    });

    it.each([
      ['an e-mail address', 'Write to ada@fig-corp.org today.\n'],
      ['inline code', 'Write `@fig-missing` to reference.\n'],
      ['text in a code block', '```r\n# see @fig-missing\n```\n'],
    ])('does not take %s for a reference', async (_label, body) => {
      createFile(dir, 'report.qmd', YAML + body);
      expect(await found('quarto', id)).toHaveLength(0);
    });

    it('is not thrown off by punctuation after the reference', async () => {
      createFile(dir, 'report.qmd', YAML + 'As shown (@fig-a), and in @fig-a.\n\n' + figure('fig-a'));
      expect(await found('quarto', id)).toHaveLength(0);
    });

    it('sees a target in a chunk of another language', async () => {
      createFile(dir, 'report.qmd', YAML + 'See @fig-py.\n\n```{python}\n#| label: fig-py\nprint(1)\n```\n');
      expect(await found('quarto', id)).toHaveLength(0);
    });

    it('in a project, a target in another file counts; in a single document it does not', async () => {
      createFile(dir, 'one.qmd', YAML + 'See @fig-two.\n');
      createFile(dir, 'two.qmd', YAML + figure('fig-two'));
      expect(await found('quarto', id)).toHaveLength(1);
      createFile(dir, '_quarto.yml', 'project:\n  type: book\n');
      expect(await found('quarto', id)).toHaveLength(0);
    });

    it('in a project, a target in an included .md file counts', async () => {
      createFile(dir, '_quarto.yml', 'project:\n  type: website\n');
      createFile(dir, 'index.qmd', YAML + 'See @tbl-inc.\n\n{{< include parts/table.md >}}\n');
      createFile(dir, 'parts/table.md', '::: {#tbl-inc}\nT\n:::\n');
      expect(await found('quarto', id)).toHaveLength(0);
    });
  });

  describe('quarto-yaml-expr-tag', () => {
    const id = 'quarto-yaml-expr-tag';

    it.each([
      ['a chunk option', YAML + '```{r}\n#| fig-cap: !r paste("n")\nplot(1)\n```\n'],
      ['the front matter', '---\ntitle: !r paste("T")\n---\n\nText\n'],
    ])('reports !r in %s', async (_label, content) => {
      createFile(dir, 'report.qmd', content);
      const f = await found('quarto', id);
      expect(f).toHaveLength(1);
      expect(f[0].message).toContain('!expr');
    });

    it.each(['_quarto.yml', '_metadata.yml'])('reports !r in %s', async (name) => {
      createFile(dir, 'report.qmd', YAML + 'Text\n');
      createFile(dir, name, 'title: !r paste("T")\n');
      expect(await found('quarto', id)).toHaveLength(1);
    });

    it('accepts !expr, and does not take text that starts with !r for the tag', async () => {
      createFile(dir, 'report.qmd', YAML + '```{r}\n#| fig-cap: !expr paste("n")\n#| echo: !rare\nplot(1)\n```\n\nIt works !right now.\n');
      expect(await found('quarto', id)).toHaveLength(0);
    });

    it('ignores !r in the document text', async () => {
      createFile(dir, 'report.qmd', YAML + 'The old tag was !r in R Markdown.\n');
      expect(await found('quarto', id)).toHaveLength(0);
    });
  });

  describe('quarto-freeze-committed', () => {
    const id = 'quarto-freeze-committed';
    const config = (freeze: string) => `project:\n  type: website\nexecute:\n  freeze: ${freeze}\n`;

    it.each(['auto', 'true', 'auto  # keep results'])('reports an ignored _freeze/ with freeze: %s', async (freeze) => {
      createFile(dir, '_quarto.yml', config(freeze));
      createFile(dir, '.gitignore', '/_site/\n_freeze/\n');
      const f = await found('quarto', id);
      expect(f).toHaveLength(1);
      expect(f[0].line).toBe(2);
    });

    it.each(['_freeze', '/_freeze/', '_freeze/'])('recognises the ignore line "%s"', async (line) => {
      createFile(dir, '_quarto.yml', config('auto'));
      createFile(dir, '.gitignore', `${line}\n`);
      expect(await found('quarto', id)).toHaveLength(1);
    });

    it.each([
      ['freeze is off', config('false'), '_freeze/\n'],
      ['_freeze is not ignored', config('auto'), '/_site/\n/.quarto/\n'],
      ['there is no freeze option', 'project:\n  type: website\n', '_freeze/\n'],
    ])('is silent when %s', async (_label, quarto, ignore) => {
      createFile(dir, '_quarto.yml', quarto);
      createFile(dir, '.gitignore', ignore);
      expect(await found('quarto', id)).toHaveLength(0);
    });

    it('is silent without a _quarto.yml', async () => {
      createFile(dir, 'report.qmd', YAML + 'Text\n');
      createFile(dir, '.gitignore', '_freeze/\n');
      expect(await found('quarto', id)).toHaveLength(0);
    });
  });

  describe('bookdown-chapter-heading', () => {
    const id = 'bookdown-chapter-heading';

    it('reports a chapter that starts with a level-2 heading, and one with no heading', async () => {
      createFile(dir, '01-a.Rmd', '## Methods\n\ntext\n');
      createFile(dir, '02-b.Rmd', 'just text\n');
      const f = await found('bookdown', id);
      expect(f).toHaveLength(1);
      expect(f[0].message).toContain('2 chapter file(s)');
      expect(f[0].details).toContain('01-a.Rmd (starts with a level-2 heading)');
      expect(f[0].details).toContain('02-b.Rmd (has no heading)');
    });

    it.each([
      ['a level-1 heading', '# Methods\n\ntext\n'],
      ['a YAML header and then a level-1 heading', '---\nparams: {}\n---\n\n# Methods\n'],
      ['a setup chunk before the heading', '```{r}\nx <- 1  # a comment, not a heading\n```\n\n# Methods\n'],
      ['a part heading', '# (PART) Basics {-}\n'],
      ['an underlined heading', 'Methods\n=======\n\ntext\n'],
    ])('accepts %s', async (_label, content) => {
      createFile(dir, '01-a.Rmd', content);
      expect(await found('bookdown', id)).toHaveLength(0);
    });

    it('skips index.Rmd, README.Rmd and files that start with an underscore', async () => {
      createFile(dir, 'index.Rmd', '---\ntitle: B\n---\n\nIntro text\n');
      createFile(dir, 'README.Rmd', 'Readme\n');
      createFile(dir, '_draft.Rmd', 'Draft\n');
      expect(await found('bookdown', id)).toHaveLength(0);
    });

    it('does not take a hashtag without a space for a heading', async () => {
      createFile(dir, '01-a.Rmd', '#hashtag\n\n# Real\n');
      expect((await found('bookdown', id))[0]?.message).toBeUndefined();
    });
  });

  describe('bookdown-figure-label-chars', () => {
    const id = 'bookdown-figure-label-chars';

    it.each([
      ['an underscore', '```{r my_plot, fig.cap = "Cap"}\n1\n```\n', 'my_plot'],
      ['a dot', '```{r my.plot, fig.cap="Cap"}\n1\n```\n', 'my.plot'],
      ['an option line', '```{r}\n#| label: my_plot\n#| fig.cap: Cap\n1\n```\n', 'my_plot'],
    ])('reports %s in the label of a captioned chunk', async (_label, body, label) => {
      createFile(dir, '01-a.Rmd', '# A\n\n' + body);
      const f = await found('bookdown', id);
      expect(f).toHaveLength(1);
      expect(f[0].message).toContain(`"${label}"`);
      expect(f[0].line).toBe(3);
    });

    it.each([
      ['a hyphen', '```{r my-plot, fig.cap = "Cap"}\n1\n```\n'],
      ['a slash', '```{r ch1/plot, fig.cap = "Cap"}\n1\n```\n'],
      ['an underscore but no caption', '```{r my_plot}\n1\n```\n'],
      ['a caption but no label', '```{r, fig.cap = "Cap"}\n1\n```\n'],
    ])('accepts %s', async (_label, body) => {
      createFile(dir, '01-a.Rmd', '# A\n\n' + body);
      expect(await found('bookdown', id)).toHaveLength(0);
    });
  });
});

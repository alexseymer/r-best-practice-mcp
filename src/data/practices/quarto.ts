import { Practice } from '../../types/practice.js';

export const quartoPractices: Practice[] = [
  {
    id: 'quarto-labels',
    title: 'Use descriptive code chunk labels',
    workflow: 'quarto',
    category: 'structure',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Give every R code chunk a short descriptive label (e.g., #| label: load-data)',
    details:
      'Labels let you cross-reference figures and tables (`@fig-...` and `@tbl-...` need chunks labelled with those prefixes), make render logs and error messages point at a named chunk, and give figure files and cache entries stable names instead of auto-generated `unnamed-chunk-N` names that shift when chunks are reordered. Labels are not required for caching to work, because knitr labels unlabelled chunks automatically. Put `#| label: name` as the first line of each chunk, using lowercase words separated by hyphens. The check scans the .qmd files in the project root (subdirectories are not scanned) and reports the first unlabelled R chunk of each file; python or other engines are ignored. A label counts when given as a `#| label:` option line directly after the fence, as a bare label in the header (```{r mylabel}```) or as `label=` in the header.',
    badExample: `\`\`\`{r}
library(dplyr)
flights <- read.csv("flights.csv")
\`\`\`

\`\`\`{r}
summary(flights)
\`\`\``,
    goodExample: `\`\`\`{r}
#| label: load-data
library(dplyr)
flights <- read.csv("flights.csv")
\`\`\`

\`\`\`{r}
#| label: flights-summary
summary(flights)
\`\`\``,
    tags: ['chunk', 'label'],
    references: [
      'https://quarto.org/docs/computations/r.html',
      'https://quarto.org/docs/computations/execution-options.html',
    ],
  },
  {
    id: 'quarto-options',
    title: 'Explicitly set chunk options',
    workflow: 'quarto',
    category: 'structure',
    severity: 'recommended',
    enforcement: 'automated',
    description:
      'Set options such as echo, warning and message explicitly, per chunk with #| lines or project-wide with execute:',
    details:
      'Explicit options document what readers should see and keep warnings and package start-up messages out of the rendered output. Set defaults once in an `execute:` block in `_quarto.yml` or the document YAML, and override per chunk with `#|` lines. This is a heuristic that does not verify which options are set. It scans .qmd files in the project (recursively) and passes as soon as any one R chunk has any `#|` option line (even just `#| label:`), any chunk header sets echo, eval, include, warning, message or a fig.* option, any chunk calls `knitr::opts_chunk$set(`, or an `execute:` key exists in a .qmd YAML header or in `_quarto.yml`/`_quarto.yaml` in the project root. It reports only when none of these is found.',
    badExample: `---
title: "Flight delays"
format: html
---

\`\`\`{r}
library(dplyr)
flights |> count(carrier)
\`\`\``,
    goodExample: `---
title: "Flight delays"
format: html
execute:
  warning: false
  message: false
---

\`\`\`{r}
#| label: carrier-counts
#| echo: true
library(dplyr)
flights |> count(carrier)
\`\`\``,
    tags: ['chunk', 'options'],
    references: [
      'https://quarto.org/docs/computations/execution-options.html',
      'https://quarto.org/docs/projects/code-execution.html',
    ],
  },
  {
    id: 'quarto-yaml',
    title: 'Give each document a YAML header with a title',
    workflow: 'quarto',
    category: 'documentation',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Start a .qmd with a YAML header: a title, and a format unless the project sets one',
    details:
      'The YAML front matter identifies the document and chooses the output format, so a reader or a build script knows what the file produces. Start a standalone .qmd with a `---` block that has a title and, unless a project sets it, a format; author and date are optional. In a Quarto project (a `_quarto.yml`, `_quarto.yaml` or `_metadata.yml` in the project root) documents can inherit their metadata, so the check is skipped there. Outside a project it only looks at the first line of each .qmd file in the project root (and of a single validated file) and flags files that do not begin with `---`; it does not verify any key.',
    badExample: `\`\`\`{r}
#| label: setup
library(ggplot2)
\`\`\`

## Results

Delays increased in 2023.`,
    goodExample: `---
title: "Flight delay analysis"
author: "A. Analyst"
date: today
format:
  html:
    toc: true
    code-fold: true
---

## Results

Delays increased in 2023.`,
    tags: ['yaml', 'metadata'],
    references: [
      'https://quarto.org/docs/output-formats/html-basics.html',
      'https://quarto.org/docs/reference/formats/html.html',
    ],
  },
  {
    id: 'quarto-caching',
    title: 'Cache long-running computations',
    workflow: 'quarto',
    category: 'performance',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Use #| cache: true on expensive chunks or freeze: auto for project renders',
    details:
      'Re-running every chunk on each render wastes time in documents with heavy computations. Use `#| cache: true` on slow chunks, or `freeze: auto` in `_quarto.yml` so unchanged documents are skipped when rendering a project. Note that `freeze` only takes effect when rendering a Quarto project, and that you should commit the generated `_freeze/` directory so that collaborators and CI do not need to re-run the code. Caching exists for both the knitr and the Jupyter engine. This is a coarse heuristic: it counts R chunks over all .qmd files in the project (recursively) and, when there are at least three, passes if a `cache` or `freeze` setting appears anywhere (a .qmd YAML header, `_quarto.yml`/`_quarto.yaml` in the project root, a chunk option line or header option, or a `cache =` argument such as in `opts_chunk$set()`). It does not check that the cached chunks are the slow ones.',
    badExample: `\`\`\`{r}
#| label: fit-model
model <- lm(delay ~ ., data = big_flights)
\`\`\`

\`\`\`{r}
#| label: model-summary
summary(model)
\`\`\`

\`\`\`{r}
#| label: residuals
plot(residuals(model))
\`\`\``,
    goodExample: `# _quarto.yml
project:
  type: website
execute:
  freeze: auto

# in the .qmd
\`\`\`{r}
#| label: fit-model
#| cache: true
model <- lm(delay ~ ., data = big_flights)
\`\`\``,
    tags: ['cache', 'performance'],
    references: [
      'https://quarto.org/docs/projects/code-execution.html',
      'https://quarto.org/docs/computations/caching.html',
    ],
  },
  {
    id: 'quarto-text',
    title: 'Include narrative text between code chunks',
    workflow: 'quarto',
    category: 'documentation',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Explain analysis steps, findings, and conclusions',
    details:
      'A document that is only code gives readers no context for why each step exists or what the output means. Add a sentence or two before and after each chunk to state the question, the method and the finding. This is a heuristic that only counts lines: it scans .qmd files in the project (recursively) and flags a file with at least two R chunks and fewer than three non-empty lines outside the YAML header, fenced code blocks, `:::` div fences and lines starting with `#` (headings). Any such line counts as narrative, including list items and table rows, and the quality of the prose is not assessed.',
    badExample: `---
title: "Delays"
---

\`\`\`{r}
#| label: load
d <- read.csv("flights.csv")
\`\`\`

\`\`\`{r}
#| label: model
fit <- lm(delay ~ distance, d)
\`\`\``,
    goodExample: `---
title: "Delays"
---

## Data

We use the 2023 flight records, one row per departure.

\`\`\`{r}
#| label: load
d <- read.csv("flights.csv")
\`\`\`

## Model

Longer routes might delay more, so we regress delay on distance.
The slope below is small but clearly positive.

\`\`\`{r}
#| label: model
fit <- lm(delay ~ distance, d)
\`\`\``,
    tags: ['documentation', 'narrative'],
    references: [
      'https://quarto.org/docs/computations/r.html',
      'https://quarto.org/docs/authoring/markdown-basics.html',
    ],
  },
  {
    id: 'quarto-figures',
    title: 'Include figure captions and labels',
    workflow: 'quarto',
    category: 'documentation',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Use #| fig-cap for meaningful figure descriptions',
    details:
      'Captions tell readers what a plot shows, and a `fig-` prefixed label lets you cross-reference it with `@fig-name`. Add `#| label: fig-...` and `#| fig-cap:` to every chunk that draws a plot. This is a heuristic: it scans .qmd files in the project (recursively) and flags R chunks whose code (comments and strings ignored) calls `ggplot(`, `plot(`, `hist(`, `barplot(` or `boxplot(` and that set no caption, meaning neither a `#| fig-cap:` option line nor `fig-cap=`/`fig.cap=` in the chunk header. Chunks with `eval` or `include` set to false (`#| eval: false` or `eval=FALSE`) are skipped, other plotting functions are not recognised, and the `fig-` label prefix is not checked. One finding lists the first few chunks.',
    badExample: `\`\`\`{r}
#| label: delays-plot
ggplot(flights, aes(distance, delay)) +
  geom_point()
\`\`\``,
    goodExample: `\`\`\`{r}
#| label: fig-delays
#| fig-cap: "Departure delay by route distance."
ggplot(flights, aes(distance, delay)) +
  geom_point()
\`\`\`

As @fig-delays shows, the trend is weak.`,
    tags: ['figures', 'documentation'],
    references: [
      'https://quarto.org/docs/authoring/figures.html',
      'https://quarto.org/docs/authoring/cross-references.html',
    ],
  },
  {
    id: 'quarto-tables',
    title: 'Format tables with appropriate options',
    workflow: 'quarto',
    category: 'structure',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Give tables a tbl- label and a tbl-cap caption so they are numbered and referenceable',
    details:
      'A `tbl-` label with `tbl-cap` makes a table numbered and referenceable (`@tbl-...`); `knitr::kable()` or `gt` are only ways to produce the table. Set `#| label: tbl-...` and `#| tbl-cap:` on the chunk. This is a heuristic: it scans .qmd files in the project (recursively) and flags R chunks whose code (comments and strings ignored) calls `kable(`, `kbl(`, `gt(` or a kableExtra function such as `kable_styling(`, and that have no `#| tbl-cap:` option line, no `tbl-cap=`/`tbl.cap=` header option and no `caption =` argument in the chunk code outside `labs()`, `ggtitle()`, `xlab()` and `ylab()` calls (plot captions do not count, a `caption =` in any other call such as `kable()` does). Chunks with `eval` or `include` set to false are skipped, other table functions are not recognised, and the `tbl-` label prefix is not checked.',
    badExample: `\`\`\`{r}
#| label: carrier-table
knitr::kable(head(carriers))
\`\`\``,
    goodExample: `\`\`\`{r}
#| label: tbl-carriers
#| tbl-cap: "Carriers with the most departures."
knitr::kable(head(carriers), digits = 1)
\`\`\`

See @tbl-carriers for the ranking.`,
    tags: ['tables', 'formatting'],
    references: [
      'https://quarto.org/docs/authoring/tables.html',
      'https://quarto.org/docs/authoring/cross-references.html',
    ],
  },
  {
    id: 'quarto-unique-labels',
    title: 'Give every chunk a label that is used only once',
    workflow: 'quarto',
    category: 'structure',
    severity: 'important',
    enforcement: 'automated',
    description: 'Chunk labels must be unique in a document (in a bookdown book: in the whole book)',
    details:
      'knitr stops with a "duplicate label" error when two chunks in a document share a label, and labels are also the targets of cross-references and the names of cached results. Use a distinct label for every chunk (#| label: name). In a bookdown book all chapters are knitted as one document, so labels must be unique across all chapter files. The automated check reads the R chunks of .qmd files (Quarto) or .Rmd files (R Markdown, bookdown) and reports a label that appears more than once in a document, or in the whole book for bookdown. It reads labels from #| label: lines, from {r name, ...} and from label = in the chunk header. A document that sets knitr.duplicate.label to "allow" is skipped.',
    badExample: `\`\`\`{r}
#| label: plot
plot(1)
\`\`\`

\`\`\`{r}
#| label: plot
plot(2)
\`\`\``,
    goodExample: `\`\`\`{r}
#| label: plot-first
plot(1)
\`\`\`

\`\`\`{r}
#| label: plot-second
plot(2)
\`\`\``,
    tags: ['quarto', 'rmarkdown', 'chunks', 'labels'],
    references: ['https://r4ds.hadley.nz/quarto.html', 'https://yihui.org/knitr/options/'],
  },
  {
    id: 'quarto-crossref-targets',
    title: 'Every cross-reference needs a target',
    workflow: 'quarto',
    category: 'structure',
    severity: 'important',
    enforcement: 'automated',
    description: 'A reference such as @fig-plot needs a chunk labelled fig-plot or an element with the id {#fig-plot}',
    details:
      'A cross-reference such as @fig-plot, @tbl-results or @sec-methods is replaced by a number only when a target with that id exists. Without one, Quarto prints a "?@fig-plot" placeholder and warns. A figure or table target is a chunk with #| label: fig-plot (or tbl-results) or an element with {#fig-plot}; a section target is a heading with {#sec-methods}. The automated check collects the references in the text of each .qmd file (code and inline code are ignored) and the targets from #| label: lines and {#...} ids, and reports a reference without a target. In a Quarto project (a _quarto.yml exists) the targets of all .qmd, .Rmd and .md files in the project count, because a reference can point into another chapter or an included file. Targets that an include adds from another kind of file are not seen.',
    badExample: `See @fig-scatter for the trend.

\`\`\`{r}
#| label: fig-scater
#| fig-cap: "Fuel economy by weight"
plot(mpg ~ wt, data = mtcars)
\`\`\``,
    goodExample: `See @fig-scatter for the trend.

\`\`\`{r}
#| label: fig-scatter
#| fig-cap: "Fuel economy by weight"
plot(mpg ~ wt, data = mtcars)
\`\`\``,
    tags: ['quarto', 'cross-references', 'figures'],
    references: ['https://quarto.org/docs/authoring/cross-references.html'],
  },
  {
    id: 'quarto-yaml-expr-tag',
    title: 'Use !expr, not !r, in Quarto YAML',
    workflow: 'quarto',
    category: 'structure',
    severity: 'important',
    enforcement: 'automated',
    description: 'In Quarto, an R expression in YAML or a chunk option is tagged !expr. The R Markdown tag !r is not valid',
    details:
      'R Markdown marks an R expression in YAML with the tag !r. Quarto uses !expr, and a document that keeps !r fails Quarto validation. The automated check reports a !r tag in the #| option lines of chunks, in the YAML front matter of .qmd files and in _quarto.yml, _quarto.yaml, _metadata.yml and _metadata.yaml. knitr::convert_chunk_header() can convert old-style chunk headers.',
    badExample: `\`\`\`{r}
#| fig-cap: !r paste("n =", nrow(mtcars))
plot(mtcars)
\`\`\``,
    goodExample: `\`\`\`{r}
#| fig-cap: !expr paste("n =", nrow(mtcars))
plot(mtcars)
\`\`\``,
    tags: ['quarto', 'yaml', 'migration'],
    references: ['https://quarto.org/docs/faq/rmarkdown.html'],
  },
  {
    id: 'quarto-freeze-committed',
    title: 'Commit _freeze/ when freeze is on',
    workflow: 'quarto',
    category: 'structure',
    severity: 'important',
    enforcement: 'automated',
    description: 'With freeze: auto or freeze: true, the _freeze/ directory holds the computed results and belongs in version control',
    details:
      'With freeze set, Quarto stores the results of computations in _freeze/ and skips them on later renders, so a collaborator or a CI job can render the project without running the code. That only works when _freeze/ is committed, and the Quarto publishing guides say so. The automated check applies when _quarto.yml or _quarto.yaml sets freeze to auto or true: it reports a .gitignore line that ignores _freeze. It does not ask git whether the files are tracked.',
    badExample: `# _quarto.yml
execute:
  freeze: auto

# .gitignore
_freeze/`,
    goodExample: `# _quarto.yml
execute:
  freeze: auto

# .gitignore  (_freeze/ is not listed; /_site/ and /.quarto/ are)
/_site/
/.quarto/`,
    tags: ['quarto', 'freeze', 'git'],
    references: [
      'https://quarto.org/docs/projects/code-execution.html',
      'https://quarto.org/docs/publishing/github-pages.html',
    ],
  },
  {
    id: 'quarto-params-declared',
    title: 'Declare every parameter in the YAML header',
    workflow: 'quarto',
    category: 'structure',
    severity: 'important',
    enforcement: 'automated',
    description: 'Every params$name used in a document is declared under params:',
    details:
      'A parameterised document reads values from the params object, which exists only for names declared under params: in the YAML header. Using params$x without the declaration makes rendering fail with an error. The check reads each .qmd (Quarto) or .Rmd (R Markdown) file and compares the keys under params: with params$name and params[["name"]] in code chunks and inline `r` code. A document that assigns its own params object or takes one as a function argument is skipped.',
    badExample: `---
title: "Report"
---

\`\`\`{r}
head(df, params$n)
\`\`\``,
    goodExample: `---
title: "Report"
params:
  n: 10
---

\`\`\`{r}
head(df, params$n)
\`\`\``,
    tags: ['params', 'quarto'],
    references: ['https://quarto.org/docs/computations/parameters.html', 'https://rmarkdown.rstudio.com/lesson-6.html'],
  },
];

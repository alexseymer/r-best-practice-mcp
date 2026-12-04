# R best practices dossier: what holds, what breaks, what to add

> Intended repository path: `docs/r-best-practices-dossier.md`. Evidence base: five research notes (analysis projects, R packages, Shiny apps, Quarto / R Markdown, code style) read between 2026-12-01 and 2026-12-04. Claims carry the URL the notes attach to them. In the tables, bracketed keys such as [R-DESC] are reference-style links defined in the sources list at the end. Anything the researchers could not confirm keeps its **UNVERIFIED** mark or appears under "Gaps".

## Executive summary

The current recommendations are stable across all four project types. The checker's existing practices are mostly sound: of **67 distinct practices** audited, **37 are confirmed, 23 need correction, 2 are contradicted, 2 rest on references that do not support them, and 3 could not be verified**. The checker has **73 practices in total**. The audit covers the **67** that belong to the four focus areas and to code style (workflows `r-script`, `analysis`, `renv`, `targets`, `package`, `shiny`, `shinytest`, `quarto`, `rmarkdown`, `bookdown` and `blogdown`). The six `plumber-*` practices are outside the scope of this dossier and were **not audited**.

The substantive findings are these. `pkg-license` wrongly lets `LICENSE.md` satisfy `file LICENSE`, and `pkg-readme` passes with `README.Rmd` alone. `shiny-modules` calls `callModule()` "deprecated", which the current docs do not say. `shinytest-setup` recommends `load_app_env()`, which is superseded by `load_app_support()`. `bookdown-index` (critical) and `bookdown-config` (important) are too severe because both files are optional. `quarto-yaml` demands front-matter fields Quarto does not require. `quarto-caching` wrongly says caching needs the knitr engine. The `analysis-structure` data/R/output layout is house convention, not a source recommendation. `renv-lock` should be conditional on the project having opted into renv. `shiny-structure` and `shinytest-app` will flag golem apps falsely.

The notes propose **about 112 distinct new practices after merging duplicates**, ranked below. The strongest are deterministic file or field checks that stand in for `R CMD check` (undeclared `pkg::` use, a missing `tests/testthat.R`, a malformed `LICENSE` stub, `Depends:` misuse), plus low-false-positive Shiny security patterns and Quarto/bookdown label and cross-reference checks. The weakest have no primary source (`rscript-set-seed`, `analysis-large-data-tracking`, `analysis-session-info`). They stay guidance or get dropped.

Three structural cautions apply throughout. Text-pattern checks should be capped at "recommended" with "Consider ..." wording, because the checker cannot run R. Several sources are stricter than CRAN (r-pkgs vs Writing R Extensions), so those rules must be labelled convention, not requirement. And the Posit/Yihui book URLs now redirect twice, so every `bookdown.org/yihui/...` reference is outdated.

## Scope and limits

- **Not audited:** the six `plumber-*` practices (73 total, 67 audited).
- **How the pages were read:** the researchers read the cited pages with a summarising fetch tool, so quoted wording is as that tool returned it and may differ slightly from the page. Treat a quote as a pointer to the source, not as verbatim text, until you check it.
- **Not re-checked:** several reference URLs of the existing practices were not fetched again. Rows marked **U** (unverified) and the **UNVERIFIED** marks in the chapters show where.
- **Candidate count:** about 112 candidates is a long list on purpose. It is meant to be cut down; Tier A is the part worth acting on first.
- **Dates:** pages were read between 2026-12-01 and 2026-12-04. Versions named in the text (for example Quarto 1.10, shiny 1.15.0) are those seen on those days.

## Chapter 1. Data analysis projects: one root, no setwd, a committed lockfile

### What the sources agree on

Every source agrees on the core: one project per folder, open it so the working directory is the project root, and never call `setwd()` or use absolute paths. R4DS says "Create one RStudio project for each data analysis project" and "You should never use absolute paths in your scripts, because they hinder sharing" ([R4DS](https://r4ds.hadley.nz/workflow-scripts.html)). Jenny Bryan adds that `rm(list = ls())` "does NOT, in fact, create a fresh R process" and that you should "Restart R very often", build paths with `here()`, and not save or load `.RData` ([tidyverse blog](https://www.tidyverse.org/blog/2017/12/workflow-vs-script/)). `usethis::use_blank_slate()` switches off workspace saving ([usethis](https://usethis.r-lib.org/reference/use_blank_slate.html)); `here` builds root-relative paths ([here](https://here.r-lib.org/)). The `.Rproj` field names it edits (`RestoreWorkspace`, `SaveWorkspace`) are **UNVERIFIED**, as are the root-detection markers of `here`.

```r
# good
dat <- readr::read_csv(here::here("data", "raw", "survey.csv"))
# bad
setwd("C:/Users/me/proj"); rm(list = ls())
dat <- read.csv("/Users/me/data.csv")
```

### The data/R/output layout is house convention

**No primary source read prescribes `data/`, `R/` and `output/`.** R4DS and rstats.wtf only say to keep everything in one folder and number scripts; rstats.wtf says "Depending on project complexity, you might enforce further organization into subfolders" and does not mention `R/`, `output/`, a README or `here::here` ([rstats.wtf](https://rstats.wtf/projects)). The real directory conventions are Wilson et al.'s `doc/ data/ results/ src/ bin/` ([Good enough practices](https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1005510)) and the targets manual's advice to "follow the overall structure of a research compendium or R package" with `R/` for functions ([targets projects](https://books.ropensci.org/targets/projects.html)). `data/raw` versus `data/processed` is a community convention the researcher could not confirm in a primary source. Wilson even names the output directory `results/`. A check that requires all three of data, R and output is stricter than any source, so it should accept `results/`, `output/`, `outputs/`, `data-raw/` and `data/raw/`. The Turing Way agrees on lowercase names without spaces, zero-padded numbers and a README documenting naming ([Turing Way](https://book.the-turing-way.org/reproducible-research/rdm/rdm-storage.html)). Its compendium and project-design pages were not read.

On READMEs, only Wilson gives support: a title, a brief description and contact information, written "for humans" ([Good enough practices](https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1005510)). "Goals, data sources, methodology, findings" is house guidance.

### renv: commit four files, snapshot after the code works

`renv::init()` creates a private library, `renv.lock` and `.Rprofile`. The docs say to "commit `renv.lock`, `.Rprofile`, `renv/settings.json` and `renv/activate.R`" and that renv writes a `.gitignore` itself ([renv intro](https://rstudio.github.io/renv/articles/renv.html)). The collaborating article stresses sharing `.Rprofile` and `renv/activate.R`, and does not mention `settings.json` ([collaborating](https://rstudio.github.io/renv/articles/collaborating.html)). The exact ignore entries in the checker's text (library/, local/, cellar/, lock/, python/, sandbox/, staging/) are **UNVERIFIED**. "Run `renv::snapshot()` after you confirm the code works" is the documented timing, and the default `implicit` snapshot type records only packages "which appear to be used", while `explicit` uses DESCRIPTION and `all` records everything ([snapshot](https://rstudio.github.io/renv/reference/snapshot.html)). `restore()` reinstalls the recorded versions and, after an R upgrade, `retry = TRUE` helps in CI ([restore](https://rstudio.github.io/renv/reference/restore.html)). renv "tracks, but doesn't help with, the version of R" ([renv intro](https://rstudio.github.io/renv/articles/renv.html)). Nothing was read on renv in CI or `renv::status()`.

### targets: one script, functions in R/, store not committed

"Every targets workflow needs a target script file", which loads packages, calls `tar_option_set()`, loads functions and ends by returning a target list ([walkthrough](https://books.ropensci.org/targets/walkthrough.html)). The `_targets/` store "should generally not be committed to Git because of its large size", with a footnote that you may commit `_targets/meta/meta` ([projects](https://books.ropensci.org/targets/projects.html)). File inputs use `format = "file"` so the pipeline "can track them, detect changes, and decide whether to rerun" ([data](https://books.ropensci.org/targets/data.html)). Each target has its own deterministic seed, and `seed = NA` turns reproducibility off ([random](https://books.ropensci.org/targets/random.html)). Parallelism goes through crew controllers, but the crew page does **not** say `tar_make_future()` is superseded (**UNVERIFIED**) ([crew](https://books.ropensci.org/targets/crew.html)). The dependency-analysis chapter was not read.

```r
# good: _targets.R
library(targets); tar_option_set(packages = "dplyr"); tar_source()
list(tar_target(f, "data/raw/x.csv", format = "file"),
     tar_target(raw, readr::read_csv(f)))
# bad: 300 lines of functions in _targets.R; tar_target(raw, read_csv("data/x.csv"))
```

### Version control is thin on primary evidence

Wilson says to use version control but also that raw data "should not change and therefore should not require version tracking", with backups in more than one location ([Good enough practices](https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1005510)). That qualifies the checker's "commit small raw data" advice. `use_git()` "adds important files to `.gitignore`" without saying which ([use_git](https://usethis.r-lib.org/reference/use_git.html)). GitHub's R template ignores `.Rhistory`, `.RData`, `.Ruserdata`, `.Renviron`, `.Rproj.user/`, `rsconnect/`, `.httr-oauth` and `*_cache/` (a tool summary, not verbatim) ([R.gitignore](https://raw.githubusercontent.com/github/gitignore/main/R.gitignore)). Happy Git does not discuss `.gitignore` at all. **Gaps:** no primary source was read for Git LFS or DVC, codebooks, `sessionInfo()`, or `set.seed()` in plain scripts.

## Chapter 2. R packages: a complete DESCRIPTION, Imports over Depends, README.md plus LICENSE stub

### Consensus has not moved

Writing R Extensions (WRE, read for R 4.6.2), the CRAN policy, the CRAN cookbook, R Packages 2e and rOpenSci agree. Nothing read reverses the core as of late 2026. Mandatory DESCRIPTION fields are Package, Version, License, Description, Title, Author and Maintainer, and Author/Maintainer may be omitted when `Authors@R` is given ([WRE](https://cran.r-project.org/doc/manuals/r-release/R-exts.html)). Authors@R needs exactly one `cre` with an email ("Every package must have at least one author (`aut`) and one maintainer (`cre`)") ([R Packages: DESCRIPTION](https://r-pkgs.org/description.html)). The maintainer must be one person, not a mailing list ([CRAN policy](https://cran.r-project.org/web/packages/policies.html)).

```
# good
Title: Read and Write 'Parquet' Files
Description: Fits mixed models as described in Bates et al. (2015) <doi:10.18637/jss.v067.i01>.
Authors@R: person("Ada","Lovelace", email="ada@example.org", role=c("aut","cre"))
# bad
Title: A package for reading parquet files.
Depends: dplyr, ggplot2
```

### Imports not Depends, and where the sources diverge

"Despite the name, you should almost always use `Imports`, not `Depends`"; the legitimate use of `Depends` is a minimum R version ([R-DESC](https://r-pkgs.org/description.html)). Reason: a good package "minimises changes to the global landscape, including the search path" ([dependencies mindset](https://r-pkgs.org/dependencies-mindset-background.html)). Specify minimum, not exact, versions (`>=`, not `==`) ([R-DESC](https://r-pkgs.org/description.html)). `NAMESPACE` is generated by roxygen2 and "not written by hand", and `library()` never belongs below `R/` or `tests/` ([dependencies mindset](https://r-pkgs.org/dependencies-mindset-background.html)). The default for calling external functions is `package::function()`; `@import` "is the least recommended solution" ([dependencies in practice](https://r-pkgs.org/dependencies-in-practice.html)).

Sources disagree or differ in strictness in four places. (1) Version format: r-pkgs says "Always use `.` as the separator, never `-`" and to spell out three components ([lifecycle](https://r-pkgs.org/lifecycle.html)), while WRE accepts `-` and two integers; this is convention, not a CRAN rule. (2) Description ending in a full stop: WRE only asks for "several (complete) sentences" and r-pkgs states no period rule ([WRE](https://cran.r-project.org/doc/manuals/r-release/R-exts.html)), so the checker's rule is an inference. (3) Coverage: the only numeric threshold found is rOpenSci's 75% ("will likely require additional tests or explanation") ([rOpenSci guide](https://devguide.ropensci.org/pkg_building.html)); the checker's 80% is unsourced. (4) Licenses: the cookbook says not to add a LICENSE file for licenses that ship with R ([cookbook](https://contributor.r-project.org/cran-cookbook/description_issues.html)), whereas r-pkgs keeps a build-ignored `LICENSE.md` copy in the repository ([R-LIC](https://r-pkgs.org/license.html)). The distinction is bundle versus repository.

### License and README: two real defects

For `MIT + file LICENSE`, the `LICENSE` file "needs to contain two fields: the year and copyright holder", while `LICENSE.md` is the full-text copy, build-ignored; "You are not permitted to include the full text of standard licenses" ([R-LIC](https://r-pkgs.org/license.html)). So accepting `LICENSE.md` lets a CRAN-invalid package pass. For README, `use_readme_rmd()` build-ignores `README.Rmd` "since only `README.md` should be included in the package bundle" ([R-MD](https://r-pkgs.org/other-markdown.html)), and rOpenSci requires "a README file, named `README.md`" ([rOpenSci guide](https://devguide.ropensci.org/pkg_building.html)).

### Docs, tests, CI

`\donttest{}` is no longer recommended: "CRAN sets a special flag that causes the code to be executed anyway", and `@examplesIf` is "a great alternative" ([R-MAN](https://r-pkgs.org/man.html)). Every non-data Rd needs a `\value` tag ([cookbook](https://contributor.r-project.org/cran-cookbook/docs_issues.html)). Tests "**must** live in files below `tests/testthat/`" with names beginning `test`, and `Config/testthat/edition: 3` enables 3e ([R-TEST](https://r-pkgs.org/testing-basics.html)). CI uses r-lib/actions v2 with `check-r-package@v2` and `actions/checkout@v6` ([GHA](https://github.com/r-lib/actions/tree/v2/examples)). CRAN policy points visible in files include 10 MB tarballs and 5 MB for data or documentation, ASCII-only code, and no writing to the user's home ([CRAN policy](https://cran.r-project.org/web/packages/policies.html)). **Gaps:** the roxygen2 markdown-default date, the testthat 3e release date, `license.db`, `codemeta.json`, community-file names and cran-comments conventions were not sourced.

## Chapter 3. Shiny apps: golem and rhino break naive layout checks, security patterns are the cheapest wins

### Layout: app.R, ui.R/server.R, R/ autoload, golem, rhino

Shiny recognises `app.R` returning `shinyApp()` or the `ui.R` + `server.R` pair ([Posit app formats](https://shiny.posit.co/r/articles/build/app-formats/)). Top-level `R/*.R` files are sourced automatically in alphabetical order, nested directories are ignored, and `R/_disable_autoload.R` opts out ([app formats](https://shiny.posit.co/r/articles/build/app-formats/)). **That Posit page is stale:** it still says the feature exists only from dev 1.3.2.9001. NEWS and the `loadSupport` 1.5.0 reference (search summary only, not fetched) place it as the default since 1.5.0 ([NEWS](https://github.com/rstudio/shiny/blob/main/NEWS.md); [loadSupport](https://shiny.posit.co/r/reference/shiny/1.5.0/loadSupport)). Mastering Shiny recommends large functions in `R/{function-name}.R` ([ch. 18](https://mastering-shiny.org/scaling-functions.html)).

Production apps are often packages. golem "relies on the idea that every shiny application should be built as an R package", with `app_*.R`, `mod_*`, `fct_*` and `utils_*` files ([Engineering Shiny](https://engineering-shiny.org/structuring-project.html)). Rhino keeps a fixed `rhino::app()` one-liner in `app.R` and puts code in `app/main.R`, `app/logic` and `app/view`; "we cannot use the `library()` or `source()` functions" there ([rhino](https://appsilon.github.io/rhino/articles/explanation/application-structure.html)). **The researchers infer that golem apps are likely false positives for `shiny-structure`:** a golem package normally has no root `app.R` unless a deployment file was added, and `create_golem()` behaviour on this point is **UNVERIFIED**. Exempt projects with a DESCRIPTION importing `golem` or an `inst/golem-config.yml`. The `www/` and `global.R` conventions were not covered by any page read.

### Modules, reactivity, validation

Modules should be `xxxUI(id)` with `NS(id)` and `xxxServer(id, ...)` with `moduleServer()`; pass reactives, not values, and return a reactive or list of reactives ([Mastering Shiny ch. 19](https://mastering-shiny.org/scaling-modules.html)). `callModule()` is **not formally deprecated**: the docs say "As of Shiny 1.5.0, we recommend using `moduleServer()` instead of `callModule()`", the v1.15.0 reference shows neither a "deprecated" nor a "superseded" badge ([callModule ref](https://shiny.posit.co/r/reference/shiny/latest/callmodule.html)), and NEWS still lists bug fixes for it in 1.14/1.15 ([NEWS](https://github.com/rstudio/shiny/blob/main/NEWS.md)). "Superseded" (the term the brief uses) is the nearest lifecycle word, but the badge itself is unconfirmed, so practice text should say "superseded by `moduleServer()`; recommended since Shiny 1.5.0", never "deprecated". New-style modules can be tested with `testServer()` ([modules article](https://shiny.posit.co/r/articles/improve/modules/)).

For reactivity, Mastering Shiny's anti-pattern is `observe()` writing `reactiveValues`; the fix is `df <- reactive(head(cars, input$nrows))` ([ch. 16](https://mastering-shiny.org/reactivity-components.html)). Observers are for side effects, prefer `observeEvent()`, and create observers and outputs only at the top level of `server` ([ch. 15](https://mastering-shiny.org/reactivity-objects.html)). Validation uses `req()`, `validate()`, shinyFeedback or shinyvalidate, and a `shinyvalidate` `InputValidator` shows nothing until `iv$enable()` is called ([shinyvalidate](https://rstudio.github.io/shinyvalidate/articles/shinyvalidate.html)). `debounce()`/`throttle()`/`bindEvent()` and the `validate()`/`need()` reference pages were not read.

### Testing and migration

Test at the lowest possible level; browser tests are slower ([Mastering Shiny ch. 21](https://mastering-shiny.org/scaling-testing.html)). That chapter's own build warns that shinytest "is deprecated and may not work with shiny>1.8.1.1", though CRAN still lists shinytest 1.6.1 (2024-05-30) with a migration pointer ([CRAN](https://cran.r-project.org/package=shinytest)). shinytest2 tests live in `tests/testthat/`, `expect_values()` "is the preferred method", and screenshots are "the most brittle expectation" and need an `AppDriver$new(variant=)` ([robust testing](https://rstudio.github.io/shinytest2/articles/robust.html)). `load_app_env()` is "[Superseded]" by `load_app_support()` ([load_app_env](https://rstudio.github.io/shinytest2/reference/load_app_env.html)). Whether `AppDriver` accepts a golem `run_app()` object instead of a directory is **UNVERIFIED**, and it decides whether `shinytest-app` can work on package apps.

### Performance, deployment, security

Load static data once outside `server`, cache with `bindCache()` (shiny 1.6.0) and use `ExtendedTask` (1.8.1) with mirai or future for long tasks ([Mastering Shiny ch. 23](https://mastering-shiny.org/performance.html); [ExtendedTask](https://shiny.posit.co/r/reference/shiny/latest/extendedtask.html); [NEWS](https://github.com/rstudio/shiny/blob/main/NEWS.md)). `renderDataTable()`/`dataTableOutput()` are officially deprecated in favour of DT ([NEWS](https://github.com/rstudio/shiny/blob/main/NEWS.md)). `writeManifest()` produces the `manifest.json` for git-backed Posit Connect and uses `renv.lock` in strict mode ([rsconnect](https://rstudio.github.io/rsconnect/reference/writeManifest.html)). Security is the best-sourced area: "You should never include passwords in the source code of your app", "the combination of parse() and eval() is a big warning sign", never build SQL with `paste` ([Mastering Shiny ch. 22](https://mastering-shiny.org/scaling-security.html)), and `accept=` on `fileInput` "is only a suggestion to the browser" while uploads default to 5 MB ([ch. 9](https://mastering-shiny.org/action-transfer.html)).

```r
# good
dbGetQuery(con, glue::glue_sql("SELECT * FROM t WHERE id = {input$id}", .con = con))
# bad
dbGetQuery(con, paste0("SELECT * FROM t WHERE name = '", input$name, "'"))
eval(parse(text = input$expr))
```

**Gaps:** config-package, Docker, shinyapps.io, DBI parameterised-query and Posit Connect environment-variable docs were not read, so no deployment or config candidates exist.

## Chapter 4. Quarto and R Markdown: new work in Quarto, old formats supported, YAML and labels checked mechanically

### Status in late 2026

Quarto 1.10 (2026-08-03) is current and bundles axe-core for accessibility checks ([Posit](https://opensource.posit.co/blog/2026-08-03_quarto-1-10/)). R Markdown is not deprecated: "R Markdown is not going away!" and "If you like using R Markdown, there's no need to switch!" ([Quarto FAQ](https://quarto.org/docs/faq/rmarkdown.html)). The same FAQ names Quarto Books and Websites as successors of bookdown and blogdown. The blogdown book says parts "are now out of date" ([blogdown](https://pkg.yihui.org/blogdown/)), so Hugo docs outrank it where they differ. CRAN versions were knitr 1.52, rmarkdown 2.32, bookdown 0.48 and blogdown 1.24 ([knitr](https://cran.r-project.org/web/packages/knitr/index.html); [bookdown](https://cran.r-project.org/web/packages/bookdown/index.html); [blogdown](https://cran.r-project.org/web/packages/blogdown/index.html)). No official lifecycle statement was found for blogdown or bookdown. The checker should not flag `.Rmd` as such.

### Quarto authoring rules

Quarto recommends the comment-based `#|` syntax with YAML values ("we recommend using the comment-based syntax to make documents more portable"), and `!expr` rather than `!r` for R expressions ([Using R](https://quarto.org/docs/computations/r.html); [FAQ](https://quarto.org/docs/faq/rmarkdown.html)). Labels should be named ("good practice ... for debuggability and stable resource names") ([Execution options](https://quarto.org/docs/computations/execution-options.html)), lowercase with no underscores, and fig-/tbl-/sec-/eq-/lst- prefixes are reserved for cross-references ([Cross-references](https://quarto.org/docs/authoring/cross-references.html)). Labels must be unique ([R4DS](https://r4ds.hadley.nz/quarto.html)). Alt text uses `fig-alt` ([Figures](https://quarto.org/docs/authoring/figures.html)). `freeze: auto` re-renders only changed sources and "You should check the contents of `_freeze` into version control" ([Managing execution](https://quarto.org/docs/projects/code-execution.html)). The GitHub Pages guide says to ignore `/.quarto/` and the output directory, except when publishing from `docs/` ([GitHub Pages](https://quarto.org/docs/publishing/github-pages.html)). Project metadata inherits from `_quarto.yml` and `_metadata.yml` ([projects](https://quarto.org/docs/projects/quarto-projects.html)), which is why demanding title, author and date per file is a false-positive source.

```
# good
```{r}
#| label: fig-scatter
#| fig-cap: "Fuel economy by weight"
#| fig-alt: "Scatterplot showing mpg decreasing as weight increases"
```
# bad (in a .qmd): ```{r Scatter Plot, fig.cap="...", echo=FALSE}
```

`execute: error: true` makes rendering continue after errors; setting it project-wide hides failures ([R4DS](https://r4ds.hadley.nz/quarto.html)). The Quarto default for `error` in a knitr document was not stated on the pages read (**UNVERIFIED**; the researcher recalls `false`), while knitr's own default is `TRUE` and R Markdown changes it to `FALSE` ([knitr options](https://yihui.org/knitr/options/)). Caching works for both engines: the Jupyter cache is enabled by the same `execute: cache: true`, which contradicts the checker's "needs the knitr engine" claim ([Caching](https://quarto.org/docs/computations/caching.html)). R4DS warns the cache "is based on the code only, not its dependencies" ([R4DS](https://r4ds.hadley.nz/quarto.html)).

### R Markdown, bookdown, blogdown

R Markdown: call `knitr::opts_chunk$set()` in a first, usually `include=FALSE`, setup chunk ([Cookbook](https://pkg.yihui.org/rmarkdown-cookbook/chunk-options)); labels unique, hyphenated, no spaces/periods/underscores; `dependson` does not work as a global option ([knitr options](https://yihui.org/knitr/options/)); use inline `` `r expr` `` for numbers in text and record packages with renv or `sessionInfo()` ([R4DS](https://r4ds.hadley.nz/quarto.html)). No primary source for `here` in R Markdown was fetched. Whether `output:` is optional in R Markdown is **UNVERIFIED**.

bookdown merges files in filename order, skips `_`-prefixed files, merges `index.Rmd` first "if present", and `rmd_files` in `_bookdown.yml` "overrides the default order" ([bookdown usage](https://pkg.yihui.org/bookdown/usage)). So both `index.Rmd` and `_bookdown.yml` are optional. "Each R Markdown file must start immediately with the chapter title using the first-level heading" ([bookdown usage](https://pkg.yihui.org/bookdown/usage)). Figure labels may contain only letters, digits, `/` and `-` ([bookdown figures](https://pkg.yihui.org/bookdown/figures)). blogdown: "we currently recommend Netlify" ([deployment](https://pkg.yihui.org/blogdown/deployment)), and the Netlify chapter's examples (`HUGO_VERSION = "0.24.1"`) are obsolete ([Netlify](https://pkg.yihui.org/blogdown/netlify)). The text of the blogdown content/themes/configuration chapters, bookdown output-formats and Quarto tables pages was not read.

## Chapter 5. Cross-cutting code style: leave lines to lintr and Air, check the project

The tidyverse style rules have not changed in substance (snake_case, `<-`, 80 columns, `"` quotes), but the guide now prefers `|>` ("As of R 4.3.0, the base pipe provides all the features from magrittr that we recommend using") ([pipes](https://style.tidyverse.org/pipes.html)) and asks for lowercase names, zero-padded number prefixes, ISO dates and no "final" ([files](https://style.tidyverse.org/files.html)). lintr 3.4.0 (2026-07-16) ships 26 default linters; native-pipe consistency became a default in 3.3.0, and `<<-` is no longer allowed by `assignment_linter()` in 3.4.0 ([lintr NEWS](https://raw.githubusercontent.com/r-lib/lintr/main/NEWS.md); [default linters](https://lintr.r-lib.org/reference/default_linters.html)). `library_call_linter`, `undesirable_function_linter` and `absolute_path_linter` are not defaults. The 3.3.0 release date was not captured.

For formatting, Air (0.13.0) is now the recommended formatter: "we recommend creating an air.toml ... at your project root even if you plan to use the default Air settings" ([Air config](https://posit-dev.github.io/air/configuration.html)). It formatted dplyr in 0.3 s against 100 s for styler ([tidyverse blog](https://www.tidyverse.org/blog/2025/02/air/)). Yet styler 1.11.0 is maintained and R4DS still recommends it ([styler](https://styler.r-lib.org/); [R4DS style](https://r4ds.hadley.nz/workflow-style.html)), so a checker should accept either. A checker must detect Air by `air.toml`/`.air.toml`, never by the unrelated CRAN package "air" ([CRAN air](https://cran.r-project.org/package=air)). Accept `.lintr` or `.lintr.R` ([lintr NEWS](https://raw.githubusercontent.com/r-lib/lintr/main/NEWS.md)). Neither tool says "commit" the config; that is implied.

Script hygiene rules: never `install.packages()` in a shared script, load packages at the top ([R4DS](https://r4ds.hadley.nz/workflow-scripts.html)), restore global state with `on.exit(add = TRUE)` or withr ([Advanced R](https://adv-r.hadley.nz/functions.html); [withr](https://withr.r-lib.org/)), prefer `tryCatch()` to `try()` and `message()` to `cat()` ([Advanced R conditions](https://adv-r.hadley.nz/conditions.html)), and use `cli_abort()` per the tidyverse error guide ([errors](https://style.tidyverse.org/errors.html)). lintr's undesirable list calls `attach()` "modifies the global search path" and `browser`/`debug` "likely leftover debugging code" ([undesirable functions](https://lintr.r-lib.org/reference/default_undesirable_functions.html)); `rm(list = ls())` and `install.packages()` are not on it. The division of labour is therefore: lintr/Air for tokens and layout; the project checker for tooling config, file-level structure and the few high-signal anti-patterns lintr omits. If `.lintr` exists, defer to it for `T`/`F`.

Two source gaps remain. No Posit page states which trailing characters (`----`, `====`, `####`) make an outline section; the style guide and R4DS show only `-` and `=`. And `withr::defer()` at the top level of a sourced script (withr 3.x changed global-environment deferral) was not verified. The tidyverse guide has no header-comment rule, and the style guide's "rely on Git" advice points away from author/date headers ([files](https://style.tidyverse.org/files.html)).

## Audit of the existing practices: 37 confirmed, 23 need correction

Verdict key: **C** confirmed; **N** needs correction; **X** contradicted by the deciding source; **R** reference outdated or unsupportive; **U** unverified (cited source not read or no source found). "Ref redirect" means the reference resolves only through the double redirect `bookdown.org/yihui/...` to `yihui.org/...` to `pkg.yihui.org/...` (verified by curl on 2026-12-01 per the Quarto notes). That affects the bookdown, rmd and blogdown references below. Counts are of distinct ids (67 of 73; the six `plumber-*` practices are out of scope). The eight `rscript-*` practices were audited twice, once in the analysis note and once in the code-style note; where the two verdicts differ the row says so.

| id | Verdict | Deciding source and note |
|---|---|---|
| rscript-header | N (R) | R4DS: "always start your script with the packages you need"; neither it nor the files chapter prescribes an author/date header ([R4DS], [TSG-FILES]). **Notes disagree:** the analysis note marks it confirmed because the details text admits "house guidance"; the style note marks it needs correction because the cited style guide does not support it. Treat as needs correction (drop "author, date", drop the unsupportive reference, consider guidance). |
| rscript-naming | C | Style guide: lowercase, `-`/`_`, numbers first ([TSG-FILES]). Add zero-padding, `.r` extension and case-collision checks. |
| rscript-functions | C | R4DS: write a function when you copy "more than twice" ([R4DS-FUNC]). The 50-line trigger is a house proxy. Analysis note called it unread; style note read it. |
| rscript-sections | C | Style guide: commented lines of `-` and `=` ([TSG-FILES]); `####` and the 80-line threshold are unsourced. |
| rscript-globals | N | No source recommends `main()`; false-positive-prone on analysis scripts. Reword to "Consider ..." ([ADVR-FUNC], [R4DS]). |
| rscript-errors | N | Advanced R prefers `tryCatch` over `try` but never says to wrap every script ([ADVR-COND]); the check ignores `abort`/`cli_abort`. Replace reference `style.tidyverse.org/syntax.html` with [TSG-ERR]. |
| rscript-cleanup | C | "Always set `add = TRUE` when using `on.exit()`" ([ADVR-FUNC]); add withr `local_*` ([WITHR]). |
| rscript-paths | C | R4DS: never absolute paths, `setwd` "not recommended" ([R4DS]); here supports `here::here` ([HERE]). Extend to `~/`, backslash, `rm(list=ls())`. |
| renv-init | C | init creates library, lockfile, `.Rprofile` ([RENV-INTRO]). |
| renv-lock | N | Commit list confirmed ([RENV-INTRO]), but listed `renv/.gitignore` entries are not on the cited page (**UNVERIFIED**) and the cited collaborating page omits `settings.json` ([RENV-COLLAB]). Severity "critical" must be conditional: only when the project opted into renv (`renv/activate.R`, `.Rprofile` activation or declared use). |
| renv-snapshot | N | "records packages your code actually uses" is true only for `implicit`; timing is "after you confirm the code works" ([RENV-SNAP], [RENV-INTRO]). |
| renv-restore | C | Confirmed ([RENV-RESTORE]); "document in README and use in CI" is house advice. |
| targets-structure | C | "returns a target list at the end" ([TARGETS-PROJ]); suggest naming `tar_source()`. |
| targets-naming | U | tar_target reference not read; snake_case looks like style, not a targets requirement. |
| targets-dependencies | N | File-target tracking and function-change invalidation confirmed ([TARGETS-DATA], [TARGETS-WALK]); "static code analysis" claim not on the cited page (chapter not read). |
| targets-branching | N | crew `controller` confirmed ([TARGETS-CREW]); "tar_make_future() superseded by crew" is **UNVERIFIED**. |
| analysis-structure | N | **House convention, not a source recommendation.** rstats.wtf does not name data/R/output ([RSTATS]); Wilson uses `results/` ([WILSON]); targets says compendium or package ([TARGETS-PROJ]). Requiring all three is stricter than any source. |
| analysis-readme | R | Neither rstats.wtf nor R4DS mentions READMEs. Cite Wilson ([WILSON]); "goals, data sources, methodology, findings" is house guidance. |
| analysis-versioning | N | Wilson: raw data "should not require version tracking" ([WILSON]); "ignore outputs" and "LFS/DVC" have no fetched source; `use_git()` claim confirmed ([USETHIS-GIT]). |
| pkg-roxygen | C | "we don't edit .Rd files directly" ([R-MAN]); mention `@return` and `@returns`; rOpenSci wants examples for all exports ([ROS]). |
| pkg-description | N | Fields confirmed ([WRE]); Description full-stop rule is an inference (say "Consider"). Missing: no package name in Title/Description, quoting, 80-char lines, `cre` email ([R-DESC], [CB-DESC]). |
| pkg-tests | C | Tests "must live in files below tests/testthat/" ([R-TEST]). |
| pkg-namespace | C | "the NAMESPACE file is not written by hand" ([R-DEPM]). |
| pkg-vignettes | C | `use_vignette()` quote verified ([R-VIG]); "(required for the vignette to be built)" and the 3-files proxy are unsourced. |
| pkg-readme | N | Passes on `README.Rmd` alone; "only README.md should be included in the package bundle" ([R-MD], [ROS]). Require `README.md`. |
| pkg-license | N | **Wrongly accepts LICENSE.md** for `file LICENSE` ([R-LIC]). Also: `Apache License (>= 2)` vs r-pkgs `(== 2.0)`; helper is `use_gpl_license()`; bundle-vs-repo wording ([CB-DESC]). |
| pkg-check | C | "pass R CMD check on all major platforms" ([ROS]); r-pkgs.org/R-CMD-check.html not fetched. |
| pkg-coverage | N | The ">80%" is unsourced; rOpenSci's figure is 75% ([ROS]). covr docs not fetched. |
| pkg-structure | C | R/ as code directory; exact sentence unverified. Data-only packages are legal (possible false positive). |
| pkg-library-calls | C | "Never use library() below R/ or tests/" ([R-DEPM], [R-TEST]). Scope too narrow (omits `tests/testthat/*.R`); sources say "Never", so severity is arguably low-balled. |
| pkg-rbuildignore | N | File list matches ([R-STR]); "R CMD check reports them as non-standard files" is unsourced; only fires if `.Rbuildignore` is absent, ignores anchoring. |
| shiny-separation | C (R) | "R/{function-name}.R", "Shiny uses the same convention" ([MS-FUNC]); app-formats autoload text stale (1.3.2.9001) ([SH-FORMATS]); `source()` of `R/` files is redundant. |
| shiny-reactive | C | Mastering Shiny 16.4 anti-pattern ([MS-REACT-COMP]). |
| shiny-observe | C | "stick with observeEvent()" ([MS-REACT-OBJ]). |
| shiny-validation | C | `req`/`validate`/shinyFeedback ([MS-FEEDBACK]); `InputValidator` without `iv$enable()` shows nothing yet counts as passing ([SHINYVALIDATE]). |
| shiny-modules | X | Text says `callModule()` "deprecated since Shiny 1.5.0"; docs say "we recommend using moduleServer()", no badge on the 1.15.0 page ([SH-CALLMODULE], [SH-MODULES], [SH-NEWS]). Reword: "superseded by moduleServer() (recommended since 1.5.0)". |
| shiny-feedback | C | ([MS-FEEDBACK]). |
| shiny-readme | R | basic-app and app-formats do not mention READMEs ([MS-BASIC], [SH-FORMATS]); cite Engineering Shiny 3.1.1 ([ES3]). |
| shiny-structure | N | Confirmed ([SH-FORMATS]) but **golem apps are likely false positives**; exempt DESCRIPTION importing golem or `inst/golem-config.yml` ([ES3]). Rhino passes ([RHINO]). |
| shinytest-structure | C | "always done within testthat" ([ST2-MIGRATION]); keep accepting `tests/shinytest/` ([MS-TEST]). |
| shinytest-recordings | N | `expect_values()` is preferred; screenshots brittle ([ST2-ROBUST]). Retitle to "Write app-level tests with AppDriver (record_test() to start)". |
| shinytest-unit-tests | C | "lowest possible level" ([MS-TEST]); mention `testServer()` ([SH-TESTSERVER]). |
| shinytest-ci-integration | C | `test-app@actions/v1` ([ST2-CI]). |
| shinytest-app | N | Same golem scope problem; AppDriver-with-app-object **UNVERIFIED**. |
| shinytest-setup | N (R) | `load_app_env()` is "[Superseded]" by `load_app_support()` ([ST2-LOADENV]); the reference page is live but describes a superseded function. |
| quarto-labels | C | ([QUARTO-EXEC], [QUARTO-XREF]); add lowercase/hyphen and reserved-prefix rules; `unnamed-chunk-N` claim unsourced. |
| quarto-options | C | `#|` recommended ([QUARTO-R]); the check passes on any `#| label:`. |
| quarto-yaml | N | **Quarto does not require title/author/date** ([QUARTO-HTML]); metadata inherits from `_quarto.yml`/`_metadata.yml` ([QUARTO-PROJ]). Reword to "title (and format, unless set at project level)" and skip inside projects. |
| quarto-caching | X | "cache needs the knitr engine" contradicted: Jupyter cache exists and uses the same option ([QUARTO-CACHE]); freeze claim correct ([QUARTO-FREEZE]); add the code-only caveat ([R4DS-QUARTO]) and commit `_freeze/`. |
| quarto-text | C (weak) | Neither cited page states it; keep as low-severity heuristic. |
| quarto-figures | C | ([QUARTO-FIG]); add `fig-alt` and the `fig-` prefix rule. |
| quarto-tables | N | "Use knitr::kable() or gt" is tool preference, not Quarto advice; reword to `tbl-` label plus `tbl-cap`. |
| rmd-yaml | C (R) | Ref redirect; whether `output:` is required is **UNVERIFIED**. |
| rmd-chunks | C (R) | "assumed to be unique within the document" ([KNITR-OPTS]); ref redirect. |
| rmd-chunk-options | C (R) | `opts_chunk$set()` ([RMD-COOKBOOK]); ref redirect. |
| rmd-inline | C (R) | ([R4DS-QUARTO]); `r-code.html` reference redirects. |
| bookdown-config | N | **Severity too high**: `_bookdown.yml` is optional; `rmd_files` "overrides the default order" ([BOOKDOWN-USAGE]). Downgrade important to recommended. |
| bookdown-index | N | **Severity too high**: index.Rmd "If present, it always merges first" ([BOOKDOWN-USAGE]). Downgrade critical to important (HTML home-page claim stands). |
| bookdown-chapter-naming | C (R) | Filename order, `_` skipped ([BOOKDOWN-USAGE]). |
| bookdown-output-formats | U | Output-formats page resolves but was not read. |
| bookdown-cross-references | C (R) | ([BOOKDOWN-FIG], [BOOKDOWN-XREF]). |
| bookdown-readme | U | No README guidance in cited pages; generic repo hygiene. |
| blogdown-config | C | Hugo config page live; accepting `hugo.*` is right ([HUGO-CONFIG], [BLOGDOWN]). Its "critical" severity was not examined by the researchers. |
| blogdown-content-structure | C (R) | Resolves via redirect. |
| blogdown-theme | N | Hugo-module themes have no `themes/` directory; also pass on `module:` config. Hugo modules docs not verified (gap). |
| blogdown-metadata | C | Hugo front matter YAML/TOML/JSON ([HUGO-FM]). Severity not examined. |
| blogdown-deployment | C | "we currently recommend Netlify" ([BLOGDOWN-DEPLOY]); add Hugo pinning ([BLOGDOWN-NETLIFY]). |

Totals by area (distinct ids): analysis/renv/targets/rscript 19 ids = 8 C, 9 N, 1 R, 1 U; package 12 = 7 C, 5 N; shiny 14 = 8 C, 4 N, 1 X, 1 R; Quarto/bookdown/blogdown 22 = 14 C, 5 N, 1 X, 2 U. The Shiny note's own headline tally ("9 confirmed, 4 correct, 1 references") differs because it counts scope-corrected rows as confirmed. Where a verdict was split, this table uses the stricter one.

## Ranked candidate list: about 112 distinct new practices in three tiers

**How ranked.** Tier A: deterministic file or field facts with a primary-source quote, low false-positive (FP) risk and real downstream impact (R CMD check failure, CRAN rejection, security). Tier B: reliable but narrower, or heuristic with a good source. Tier C: weak or no primary source, high FP, guidance-only, or better merged into an existing practice. **Severity rule from the notes:** file facts may be important; text-pattern heuristics are capped at recommended with "Consider ..." wording. Where a note proposed "important" for a text pattern (the Shiny security rows), that value is shown with the cap noted. "Auto" means automated.

**Id convention.** The researchers use `<prefix>-<kebab-slug>`, where the prefix equals the existing ids' prefix and is derived from the JSON `workflow` field: `rscript` (workflow `r-script`), `renv`, `targets`, `analysis`, `pkg`, `shiny`, `shinytest`, `quarto`, `rmd` (workflow `rmarkdown`), `bookdown`, `blogdown`. Note three wrinkles. The workflow names `r-script` and `rmarkdown` differ from the id prefixes `rscript` and `rmd`. `rmd-*` ids are proposed for rules that also apply to `.qmd` (rmd-no-setwd, rmd-session-info), and Quarto offers paired ids (quarto-/rmd-label-format, quarto-/rmd-params-declared). And two notes proposed the same rule under different ids; this report picks one canonical id and lists the alias.

### Tier A: highest value (ranks 1 to 25)

| # | Proposed id | Type | Title | Severity | Mode | Static check | FP risk | Source |
|---|---|---|---|---|---|---|---|---|
| 1 | pkg-undeclared-namespace-use | package | Every `pkg::` in R/ is declared | important | Auto | Regex `\b([A-Za-z][A-Za-z0-9.]*):::?` in R/*.R (comments, strings, roxygen examples stripped), minus base packages and the package itself; compare to Imports/Suggests/Depends. Flag `:::` to other packages as recommended. | Low-medium | [R-DESC], [WRE], [POL] |
| 2 | pkg-mit-license-stub | package | `+ file LICENSE` stub has YEAR and COPYRIGHT HOLDER | important | Auto | If License has `MIT + file LICENSE` (or BSD), `LICENSE` must exist with `YEAR:` and `COPYRIGHT HOLDER:`; flag full license text in `LICENSE` and `GPL ... + file LICENSE` with full text. Companion to the pkg-license fix. | Low | [R-LIC], [CB-DESC] |
| 3 | pkg-testthat-runner | package | `tests/testthat.R` present with `test_check(` | important | Auto | `tests/testthat/` exists but `tests/testthat.R` missing or lacks `test_check(`. | Low | [R-TEST] |
| 4 | pkg-authors-cre-email | package | Authors@R has exactly one `cre` with email, and an `aut` | important | Auto | Parse `Authors@R` `person(` blocks; for `Maintainer:` use `^[^<]+<[^@>]+@[^>]+>$`. | Low-medium (`c()` vectors, `as.person()`) | [R-DESC], [WRE], [POL] |
| 5 | pkg-depends-packages | package | Use Imports, not Depends, for packages | important | Auto | Split `Depends:`; flag any entry other than `R (>= x)`. | Low (extension packages) | [R-DESC], [R-DEPM], [ROS] |
| 6 | pkg-rd-value | package | Every non-data Rd has `\value` | important | Auto | man/*.Rd without `\docType{data}` / `\docType{package}` must contain `\value{`; or roxygen `@export` blocks need `@return`/`@returns`. | Low (Rd form) | [CB-DOCS], [R-MAN], [ROS] |
| 7 | pkg-testthat-in-suggests | package | testthat/knitr/rmarkdown declared when used | important | Auto | `tests/testthat/` without testthat in Suggests/Imports; vignettes/*.Rmd without knitr/rmarkdown or `VignetteBuilder`. | Low | [R-TEST], [R-VIG], [WRE] |
| 8 | shiny-no-hardcoded-secrets | shiny | No credentials in app code | important (cap recommended) | Auto | `(password\|passwd\|pwd\|secret\|token\|api_?key)\s*(=\|<-)\s*"[^"]{4,}"`, excluding `Sys.getenv(`, `config::get(`, `keyring::`, placeholders; also committed `.Renviron` not ignored. | Medium | [MS-SEC] |
| 9 | shiny-sql-injection | shiny | No SQL built with paste()/sprintf() | important (cap recommended) | Auto | `dbGetQuery\|dbExecute\|dbSendQuery` argument containing `paste(`, `paste0(`, `sprintf(`, `glue(` (not `glue_sql(`). | Low-medium | [MS-SEC] |
| 10 | shiny-no-eval-input | shiny | Never parse()/eval() user input | important (cap recommended) | Auto | `eval(parse(` / `parse(text=` co-occurring with `input$`; lower-confidence variant flags any `eval(parse(`. | Low with `input$` | [MS-SEC] |
| 11 | shiny-no-source-upload | shiny | Do not source()/render uploaded files | important (cap recommended) | Auto | `source(`, `sys.source(`, `rmarkdown::render(`, `quarto_render(` with `$datapath` argument. | Low | [MS-SEC] |
| 12 | quarto-unique-labels | quarto/rmd | Chunk labels unique per document | important | Auto | Collect `#| label:` and header labels per file; report duplicates; skip if `knitr.duplicate.label = "allow"`. | Low | [R4DS-QUARTO], [KNITR-OPTS] |
| 13 | quarto-crossref-targets | quarto | Every `@fig-/@tbl-/@sec-` has a target | important | Auto | Collect refs from prose and labels/`{#...}` ids; for books, across chapters. | Low single doc; medium books/includes | [QUARTO-XREF] |
| 14 | quarto-yaml-expr-tag | quarto | Use `!expr`, not `!r`; no R tags in document/project YAML | important | Auto | Grep `#\|.*!r\s` in chunks and `!r`/`!expr` in front matter, `_quarto.yml`, `_metadata.yml`. | Low | [QUARTO-FAQ] |
| 15 | quarto-freeze-committed | quarto | Commit `_freeze/` when freeze is on | important | Auto | `_quarto.yml` sets `freeze: auto\|true` and `.gitignore` matches `_freeze`; untracked check only if git available. | Low | [QUARTO-FREEZE], [QUARTO-GHPAGES] |
| 16 | bookdown-chapter-heading | bookdown | Each chapter starts with a level-1 heading | important | Auto | First non-blank line after YAML matches `^# ` for each merged .Rmd except index; `# (PART)`/`# (APPENDIX)` allowance is from memory (**UNVERIFIED**). | Low | [BOOKDOWN-USAGE] |
| 17 | bookdown-figure-label-chars | bookdown | Captioned chunk labels use only `[A-Za-z0-9/-]` | important | Auto | Chunks with `fig.cap` whose label contains `_`, `.` or space. | Very low | [BOOKDOWN-FIG] |
| 18 | renv-activate-profile | renv | `.Rprofile` sources `renv/activate.R` | important | Auto | `renv/activate.R` exists but `.Rprofile` missing or lacks `source\(.*renv/activate\.R`. | Low (custom activation) | [RENV-COLLAB] |
| 19 | renv-gitignore-overreach | renv | Do not ignore renv.lock, activate.R, settings.json, .Rprofile | important ("Consider") | Auto | Evaluate `.gitignore` (with `!` negations) for those paths or whole `renv/`. | Low-medium (complex negations) | [RENV-INTRO], [RENV-COLLAB] |
| 20 | targets-gitignore-store | targets | Ignore `_targets/` | recommended | Auto | `_targets.R` exists and `.gitignore` lacks `_targets/`. | Low (teams committing `_targets/meta/meta`, a documented footnote) | [TARGETS-PROJ] |
| 21 | rscript-no-rm-all (alias rscript-no-rm-list) | analysis/style | No `rm(list = ls())` | recommended | Auto | `\brm\s*\(\s*list\s*=\s*ls\s*\(` in .R/.Rmd/.qmd, comments and strings stripped. Not covered by lintr defaults. | Very low | [BRYAN] |
| 22 | analysis-no-saved-workspace (alias rscript-no-workspace-file) | analysis/style | No `.RData`/`.Rhistory`; blank slate | recommended | Auto | `.RData`/`.Rdata`/`.Rhistory` in tree or tracked by git; `.Rproj` `RestoreWorkspace`/`SaveWorkspace` not `No` (field names **UNVERIFIED**). | Low (deliberate cached .RData) | [BRYAN], [USETHIS-BLANK], [R4DS] |
| 23 | rscript-no-install-packages | style | No package installation in shared scripts | recommended | Auto | `install\.packages\(`, `remotes::install_`, `devtools::install_`, `pak::pkg_install(`, `BiocManager::install(`; exempt `install*.R`, `setup*.R`, `renv/`, `.Rprofile`. | Low-medium (bootstrap scripts) | [R4DS] |
| 24 | shiny-module-server | shiny | Prefer `moduleServer()` over `callModule()` | recommended | Auto | `\bcallModule\s*\(`; message "superseded; recommended since 1.5.0; enables testServer()". Complements the shiny-modules text fix. | Low | [SH-CALLMODULE] |
| 25 | shinytest-superseded-load-app-env | shiny | Use `load_app_support()` | recommended | Auto | `load_app_env(` in tests/. | Low | [ST2-LOADENV] |

### Tier B: solid but narrower or heuristic (ranks 26 to 73)

| # | Proposed id | Type | Title | Severity | Mode | Static check | FP risk | Source |
|---|---|---|---|---|---|---|---|---|
| 26 | pkg-namespace-generated | package | NAMESPACE generated by roxygen | recommended | Auto | R/ has `#'` roxygen with `@export`/`@importFrom` but NAMESPACE lacks first line `# Generated by roxygen2: do not edit by hand`; also check `RoxygenNote`. | Low | [R-DEPM], [R-MAN] |
| 27 | pkg-readme-rendered | package | README.Rmd has README.md and is build-ignored | recommended | Auto | Require README.md; Rmd newer than md; `^README\.Rmd$` in `.Rbuildignore`. Implements pkg-readme fix. | Medium (mtime after git clone) | [R-MD] |
| 28 | pkg-rbuildignore-coverage | package | Dev files matched by anchored patterns | recommended | Auto | Test present dev files (*.Rproj, .Rproj.user, README.Rmd, LICENSE.md, cran-comments.md, data-raw, pkgdown, _pkgdown.yml, .github, codecov.yml, paper.md) against case-insensitive Perl patterns; flag unanchored ones. | Low | [R-STR], [ROS] |
| 29 | pkg-license-standard-name | package | License uses a CRAN-recognised form | important | Auto | Allowlist (e.g. `GPL (>= 3)`, `MIT + file LICENSE`, `Apache License (== 2.0)`); unknown as recommended. Needs R's `license.db` (not read). | Medium | [R-DESC], [R-LIC], [POL] |
| 30 | pkg-testthat-edition | package | `Config/testthat/edition: 3` | recommended | Auto | tests present or testthat in Suggests and field absent or not 3. | Low (deliberate 2e) | [R-TEST] |
| 31 | pkg-test-file-naming | package | Test files `test-*.R` mirroring `R/*.R` | recommended | Auto | (a) non-`test|helper|setup|teardown` .R in `tests/testthat/` never run; (b) count of R/ files without a mirror. | Medium for (b) | [R-TEST] |
| 32 | pkg-news-md | package | NEWS.md with one heading per version | recommended | Auto | First `# ` heading matches `# <Package> (development version\|<Version>)`; non-dev version needs matching heading. | Low-medium (NEWS.Rd legal) | [R-MD], [R-LIFE] |
| 33 | pkg-version-format | package | Three components, `.9000` dev, `.` separator | recommended | Auto | `^\d+\.\d+\.\d+(\.\d+)?$`; message "Consider" because WRE allows `1.2-3`. | Medium | [R-LIFE], [WRE] |
| 34 | pkg-exact-version-pin | package | `>=` not `==` for dependencies | recommended | Auto | `\(\s*==` in Depends/Imports/LinkingTo. | Low | [R-DESC] |
| 35 | pkg-prefer-authors-r | package | Authors@R instead of Author/Maintainer | recommended | Auto | `Author:`/`Maintainer:` without `Authors@R:`. | Low | [CB-DESC], [POL], [ROS] |
| 36 | pkg-examples-dontrun | package | Avoid wrapping all examples in `\dontrun`/`\donttest` | recommended | Auto | Count wrappers in man/*.Rd; message "Consider @examplesIf". | Medium (credentials/API) | [R-MAN] |
| 37 | pkg-non-ascii-code | package | ASCII-only R code; Encoding if DESCRIPTION non-ASCII | recommended (Encoding part important) | Auto | Bytes >0x7F in R/*.R outside comments; non-ASCII DESCRIPTION without `Encoding:`. | Low | [WRE] |
| 38 | pkg-file-sizes | package | Data/docs at most 5 MB, package at most 10 MB | recommended (important if >10 MB) | Auto | Sum data/, inst/extdata, vignettes, inst/doc and the tree minus `.Rbuildignore`. | Medium (compressed tarball smaller) | [POL] |
| 39 | pkg-description-urls | package | URL and BugReports present, BugReports single URL | recommended | Auto | Field presence; suggest `.../issues`. | Low | [WRE], [R-DESC] |
| 40 | pkg-ci-workflow | package | R CMD check in CI | recommended | Auto | `.github/workflows/*.y*ml` contains `r-lib/actions/check-r-package@v2` or `rcmdcheck`; flag `@v1`, old `checkout`. | Low (other CI) | [GHA], [ROS] |
| 41 | pkg-vignette-metadata | package | Vignette metadata consistent | recommended | Auto | `%\VignetteIndexEntry{X}` equals YAML `title:`; `%\VignetteEngine`; `VignetteBuilder: knitr`. | Low | [R-VIG] |
| 42 | pkg-citation-bibentry | package | `inst/CITATION` uses `bibentry()` | recommended | Auto | `bibentry(` present; flag `citEntry(`, `personList(`. | Low | [ROS] |
| 43 | shiny-upload-validation | shiny | Validate uploaded file type server-side | recommended | Auto | If `fileInput(` exists, require `file_ext(`, `validate(` or `req(` referencing `$name`/`$datapath`. | Medium | [MS-TRANSFER] |
| 44 | shiny-upload-size-limit | shiny | Deliberate upload size limit | recommended | Auto | `shiny.maxRequestSize = -1\|Inf` or above threshold. | Low | [MS-TRANSFER] |
| 45 | shiny-deprecated-datatable | shiny | Use `DT::renderDT`/`DTOutput` | recommended | Auto | `shiny::renderDataTable(`/`dataTableOutput(`, or unqualified without `library(DT)`. | Low-medium | [SH-NEWS] |
| 46 | shiny-autoload-nested | shiny | R/ subdirectories are not autoloaded; no double `source("R/...")` | recommended | Auto | `R/<subdir>/*.R` never sourced (non-package); `source("R/...")` when autoload on. | Low | [SH-FORMATS], [SH-LOADSUPPORT] |
| 47 | shiny-shinyvalidate-enabled | shiny | Enable InputValidator | recommended | Auto | `InputValidator$new(` requires `$enable(` in same file. | Low | [SHINYVALIDATE] |
| 48 | shiny-deploy-lockfile | shiny | Pin dependencies for deployment | recommended | Auto | One of `renv.lock`, `manifest.json`, DESCRIPTION exists; if both manifest and lock, guidance (strict mode agreement). | Low | [WRITEMANIFEST] |
| 49 | shinytest-migrate-legacy | shiny | Migrate shinytest to shinytest2 | recommended | Auto | `tests/shinytest/`, `shinytest::`, `ShinyDriver$new(`, `recordTest(`, `testApp(`. | Low | [ST2-MIGRATION], [MS-TEST] |
| 50 | shinytest-prefer-values | shiny | Prefer `expect_values()`; set `variant` for screenshots | recommended | Auto | `expect_screenshot(` with no `AppDriver$new(... variant=)`; info on ratio. | Low (variant rule), medium (ratio) | [ST2-ROBUST] |
| 51 | shinytest-snaps-hygiene | shiny | Commit `_snaps`, ignore `*.new.*` | recommended | Auto | `.gitignore` lacks `*.new.png`; committed `*.new.png/json`. | Low | [ST2-START] |
| 52 | quarto-label-format (alias rmd-label-format) | quarto/rmd | Lowercase, hyphenated labels | recommended (important for `fig-`/`tbl-` labels in .qmd) | Auto | Flag `[\s_.]` or uppercase; extends quarto-labels / rmd-chunks. | Low-medium (underscores work in HTML) | [QUARTO-XREF], [KNITR-OPTS] |
| 53 | quarto-hashpipe-options | quarto | `#|` options with dashed names in .qmd | recommended | Auto | Chunk headers with options after the engine; dotted names (`fig.cap`) in `#|`; suggest `knitr::convert_chunk_header()`. | Low | [QUARTO-R], [CONVERT-HEADER] |
| 54 | quarto-fig-alt | quarto | Alt text with `fig-alt` | recommended | Auto (heuristic) | Chunks with `fig-cap` or plotting calls lacking `fig-alt`/`fig.alt`. | Medium (knitr falls back to `fig.cap`) | [QUARTO-FIG], [KNITR-OPTS], [QUARTO-110] |
| 55 | quarto-gitignore-output | quarto | Ignore `/.quarto/` and output dir | recommended | Auto | Compute output dir (`output-dir`, `_site`, `_book`); skip if `docs`. | Low-medium | [QUARTO-GHPAGES], [QUARTO-BOOKS] |
| 56 | quarto-no-global-error-true | quarto | No project-wide `error: true` | recommended | Auto | `execute: error: true` in `_quarto.yml`, `_metadata.yml`, doc YAML, or `opts_chunk$set(error = TRUE)`. | Low-medium | [QUARTO-EXEC], [R4DS-QUARTO] |
| 57 | quarto-params-declared (alias rmd-params-declared) | quarto/rmd | Every `params$x` is declared | important | Auto | Compare YAML `params:` keys to `params\$name`, `params[["x"]]`. | Low | [QUARTO-PARAMS] |
| 58 | rmd-dependson-global | rmd | No `dependson` in `opts_chunk$set()` | recommended | Auto | `opts_chunk\$set\([^)]*dependson`. | Very low | [KNITR-OPTS] |
| 59 | rmd-no-setwd (extends rscript-paths) | rmd/quarto | No `setwd()` or absolute paths in documents | recommended | Auto (heuristic) | `setwd(` in chunks; literal paths `^(/\|[A-Za-z]:\\\|~/)` in `read_*`/`load`/`source`. Merge with analysis note's rscript-paths-extended (`~/`, UNC, `file.choose()`). | Medium (URLs, regex) | [R4DS-QUARTO], [R4DS], [RSTATS] |
| 60 | analysis-project-marker | analysis | Root marker present | recommended | Auto | Root has `*.Rproj`, `.here`, `_targets.R`, `DESCRIPTION`, `.git` or `.vscode`. | Positron/VS Code users | [R4DS], [RSTATS] |
| 61 | analysis-gitignore-session-files | analysis | Ignore session files | recommended | Auto | With `.git`, `.gitignore` lacks `.Rhistory`, `.RData`, `.Rproj.user`. Happy Git silent; R template is the source. | Global gitignore, parent repo | [RGITIGNORE], [USETHIS-GIT] |
| 62 | analysis-secrets-files-ignored | analysis | Ignore `.httr-oauth`, `.Renviron`, `.Ruserdata` | recommended | Auto | File present without `.gitignore` line. R template lists them without rationale. | Low | [RGITIGNORE] |
| 63 | renv-settings-json | renv | `renv/settings.json` committed | recommended | Auto | `renv.lock` present, `renv/settings.json` missing. | Low | [RENV-INTRO] |
| 64 | renv-lock-valid | renv | Lockfile parses | recommended | Auto | JSON with `R.Version` and `Packages` entries having `Version` and `Source`. | Low | [RENV-INTRO] |
| 65 | renv-lock-coverage | renv | Used packages are in the lockfile | recommended | Auto (heuristic) | `library()`/`require()`/`requireNamespace()`/`pkg::` vs lock `Packages` minus base/recommended; "Consider renv::snapshot()". | `.renvignore`, explicit mode, `pacman`, `box` | [RENV-SNAP] |
| 66 | renv-activate-without-lock | renv | activate.R without lockfile | recommended | Auto | `renv/activate.R` present, `renv.lock` absent. | Low | [RENV-INTRO] |
| 67 | targets-functions-in-r-dir | targets | Functions in `R/`, not `_targets.R` | recommended | Auto (heuristic) | More than 2 functions in `_targets.R` and no `R/` or `tar_source(`/`source(`. | Teaching pipelines | [TARGETS-WALK], [TARGETS-PROJ] |
| 68 | rscript-no-attach | style | Avoid `attach()` | recommended | Auto | `(?<![\w.])attach\s*\(`. | Very low | [LINTR-UNDESIRABLE] |
| 69 | rscript-library-at-top | style | Load packages at top | recommended | Auto | Later column-0 `library(`/`require(` after first non-preamble code line. | Medium (conditional loads) | [TSG-FILES], [LINTR-LIBCALL] |
| 70 | rscript-lint-config | style | Commit `.lintr` or `.lintr.R` | recommended | Auto | File at root when any .R exists; message "Consider". | Low | [LINTR-USING], [LINTR-NEWS] |

Tier B, continued (ranks 71 to 73; all automated, recommended, low FP):

| # | Proposed id | Type | Title | Severity | Mode | Static check | FP risk | Source |
|---|---|---|---|---|---|---|---|---|
| 71 | rscript-formatter-config | style | Commit `air.toml` (or styler signal) | recommended | Auto | `air.toml`/`.air.toml` at root, empty file valid; warn if both exist; accept `styler` in DESCRIPTION or pre-commit `style-files`. | Low-medium (styler teams) | [AIR-CONFIG] |
| 72 | rscript-filename-case-collision | style | No names differing only in case | recommended | Auto | Group by lowercased name per directory. | Very low | [TSG-FILES] |
| 73 | rscript-no-debug-leftovers | style | No `browser()`/`debug()`/`trace()` | recommended | Auto | `\b(browser\|debugonce\|debug\|undebug\|trace\|untrace)\s*\(`. | Low | [LINTR-UNDESIRABLE] |

### Tier C: weak source, high false-positive risk, guidance-only or best merged (ranks 74 to 111)

| # | Proposed id | Type | Title | Severity | Mode | Static check | FP risk | Source |
|---|---|---|---|---|---|---|---|---|
| 74 | pkg-library-in-tests | package | No `library()` in test files | recommended | Auto | Scan `tests/testthat/test-*.R`. Better merged into pkg-library-calls. | Low-medium | [R-TEST], [R-DEPM] |
| 75 | pkg-exported-examples | package | Exports have examples | recommended | Auto | `@export` without `@examples`/`@examplesIf`. | Medium (S3, re-exports) | [ROS] |
| 76 | pkg-package-doc | package | `"_PACKAGE"` help topic | recommended | Auto | grep `"_PACKAGE"` or Rd `\docType{package}`. | Low | [R-MAN], [R-DEPP] |
| 77 | pkg-import-whole-package | package | Prefer `pkg::fun` over `@import` | recommended | Auto | NAMESPACE `^import\(`, roxygen `@import `. | Low-medium (rlang/data.table) | [R-DEPP] |
| 78 | pkg-print-cat-messages | package | `message()`/cli, not `print()`/`cat()` | recommended | Auto | `cat(`/`print(` outside `print.*`, `format.*`, `str.*`, `summary.*`. | High | [CB-CODE], [ROS] |
| 79 | pkg-cran-code-smells | package | CRAN cookbook code issues (split into sub-ids) | recommended | Auto | `T`/`F`; `set.seed(` in functions; `options(`/`par(`/`setwd(` without `on.exit(`; `<<-`; `installed.packages(`; `options(warn=-1)`; `install.packages(`; `~/`; `mc.cores` above 2. | Medium-high | [CB-CODE], [POL] |
| 80 | pkg-description-quoting-doi | package | Quote software names; `<doi:...>` form | recommended | Auto | Unquoted declared package names; `doi: 10.` with space; bare `https://`. | Medium | [CB-DESC], [R-DESC], [WRE] |
| 81 | pkg-community-files | package | Code of conduct and contributing files | recommended | Guidance/Auto | `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md` in root or `.github/` (file names not sourced). | Low | [ROS] |
| 82 | pkg-snake-case-exports | package | snake_case exports | recommended | Auto | `export(name)` not `^[a-z][a-z0-9_]*$` and not S3/operator. | Medium-high | [ROS] |
| 83 | pkg-custom-field-config-prefix | package | Custom fields use `Config/` | recommended | Auto | Fields outside WRE set and not `Config/*`. | Medium (list upkeep) | [R-DESC] |
| 84 | shiny-observer-derived-state | shiny | Derive with `reactive()`, not observers writing reactiveValues | recommended | Auto (heuristic) | Names from `reactiveValues(`/`reactiveVal(` assigned in `observe*` bodies reading `input$`; brace matching needed. | High | [MS-REACT-COMP] |
| 85 | shiny-nested-observers | shiny | Observers/outputs only at top level | recommended | Auto (heuristic) | `observe*(`/`output$x <-` inside another `observe*`/`render*`. | Medium | [MS-REACT-OBJ] |
| 86 | shiny-module-reactive-args | shiny | Pass reactives, not values | recommended | Auto (heuristic) | Call sites of functions using `moduleServer(` with bare `input$x` args. | Medium | [MS-MODULES] |
| 87 | shiny-module-per-file | shiny | One module per file | recommended | Guidance/Auto | More than one `moduleServer(` per file. | Low-medium | [MS-MODULES], [ES3] |
| 88 | shiny-data-load-outside-server | shiny | Load static data once | recommended | Auto (heuristic) | `read.csv(`, `readRDS(`, `fread(`, `load(` inside `server` not in reactive, no `input$`. | Medium | [MS-PERF] |
| 89 | shiny-rhino-conventions | shiny | Respect rhino structure | recommended | Auto (only if `rhino.yml`) | `library(`/`require(`/`source(` in `app/**/*.R`; `app.R` beyond `rhino::app()`. | Low | [RHINO] |
| 90 | shiny-long-task-async | shiny | Use ExtendedTask for long tasks | recommended | Guidance | `future_promise(` in `observeEvent(` without `ExtendedTask$new(`; needs Shiny at least 1.8.1. | High | [SH-EXTTASK], [SH-NEWS] |
| 91 | shinytest-module-testserver | shiny | Test modules with `testServer()` | recommended | Auto | `moduleServer(` present, no `testServer(` in tests/. | Medium | [SH-TESTSERVER], [SH-MODULES] |
| 92 | quarto-reserved-prefix | quarto | Reserved prefixes only for cross-referenced floats | recommended | Auto | `fig-` label without `fig-cap`; `tbl-` without `tbl-cap`. | Medium | [QUARTO-R] |
| 93 | quarto-sec-number-sections | quarto | `@sec-` needs `number-sections` | recommended | Auto | Requires `number-sections: true` in doc/project YAML (books default **UNVERIFIED**). | Medium | [QUARTO-XREF] |
| 94 | quarto-freeze-for-projects | quarto | Consider `freeze: auto` for computational sites/books | recommended | Auto (heuristic) | `type: website\|book`, many R chunks, no `freeze`. | Medium (CI re-render valid) | [QUARTO-FREEZE], [QUARTO-GHPAGES] |
| 95 | rmd-setup-chunk | rmd | First `setup` chunk with `include=FALSE` | recommended | Auto | `opts_chunk$set(` not in first R chunk or not `include=FALSE`. | Medium | [RMD-COOKBOOK], [R4DS-QUARTO] |
| 96 | rmd-session-info (alias analysis-session-info) | rmd/analysis | Record the computational environment | recommended | Guidance | Pass if `renv.lock` or `sessionInfo()`/`sessioninfo::session_info()` present. No primary source for plain scripts. | Medium | [R4DS-QUARTO] |
| 97 | blogdown-hugo-version-pinned | blogdown | Pin the Hugo version | recommended | Auto | `HUGO_VERSION` in `netlify.toml`, `.Rprofile` `blogdown.hugo.version` (**UNVERIFIED**, from memory), or CI mention. | Medium | [BLOGDOWN-NETLIFY] |
| 98 | quarto-migration-guidance | quarto | Consider Quarto for new books/sites | recommended | Guidance | Optional info note when `_bookdown.yml`/Hugo config present. | n/a | [QUARTO-FAQ] |
| 99 | analysis-raw-data-separate | analysis | Raw data separate from results | recommended | Auto (weak) | One of `data/raw`, `data-raw`, `raw_data`, `data/original` and a distinct results dir. Names are convention. | Single-file projects | [WILSON] |
| 100 | analysis-no-write-to-raw | analysis | Do not write into raw data | recommended | Auto (heuristic) | `write_csv`/`saveRDS`/`ggsave`/`writexl` to a literal under `data/raw`, `data-raw/raw`, `raw/`. | Download scripts in data-raw | [WILSON] |
| 101 | analysis-readme-content | analysis | README has title, run instructions, data | recommended | Auto (heuristic) | No `#` title, no `renv::restore`/`tar_make`/run mention, no data mention. | Short/non-English READMEs | [WILSON], [TURING] |
| 102 | analysis-data-documentation | analysis | Document data | info/recommended | Auto | `data/` has files but no README/codebook/dictionary and no data section in root README. | Tiny data | [WILSON] |
| 103 | rscript-numbered-order | analysis/style | Numbered scripts when 3+ | recommended | Auto (heuristic) | Three or more root/`scripts/` files, none numbered, no `_targets.R`/Makefile/run_all. | Library-style scripts | [R4DS], [TSG-FILES] |
| 104 | rscript-set-seed | analysis | `set.seed()` with random functions | info | Auto | `sample(`, `rnorm(`, `slice_sample(` with no `set.seed(`/`with_seed` anywhere. **PRIMARY SOURCE GAP** for plain scripts. | High | [TARGETS-RANDOM] (targets side only) |
| 105 | analysis-large-data-tracking | analysis | Track large data via LFS/DVC or ignore | recommended | Auto (heuristic) | Files above about 50 MB in `data/` with no `filter=lfs`, `.dvc` or ignore rule. **No primary source found.** | Medium | none |
| 106 | targets-input-file-format | targets | File inputs use `format = "file"` | recommended | Auto (heuristic) | `tar_target` command reads quoted literal path without `format = "file"`. | Moderate | [TARGETS-DATA] |
| 107 | targets-seed-option | targets | No `seed = NA` or top-level `set.seed()` | info | Auto | Flag both in `_targets.R`; the second is an inference. | Low | [TARGETS-RANDOM] |
| 108 | targets-tarchetypes-loaded | targets | Load tarchetypes when used | recommended | Auto (heuristic) | `tar_plan(`, `tar_render(`, `tar_map(`, `tar_file(` without `library(tarchetypes)`. Function list **UNVERIFIED**. | `tar_source()` loads it | [TARGETS-WALK] |
| 109 | targets-package-declaration | targets | Declare packages used by targets | info | Auto | `R/*.R` `library()` for packages not loaded in `_targets.R` or `tar_option_set(packages=)`. | Medium | [TARGETS-WALK] |
| 110 | rscript-library-not-require | style | `library()` rather than `require()` | recommended | Auto | Column-0 `require(` not in `if (!require(`. | Medium | [LINTR-UNDESIRABLE] |
| 111 | rscript-filename-order / rscript-no-version-suffix / rscript-scoped-global-state / rscript-no-superassign | style | Zero-padded numbers and ISO dates; no "final"/"v2"/"copy"; restore global state; avoid `<<-`/`->>`/`:::` | recommended | Auto | Respectively: mixed-width numeric prefixes and `\d{2}[-_.]\d{2}[-_.]\d{4}`; stem matches `(final\|_v\d+\|copy\|_old\|backup)`; `options(`/`par(`/`Sys.setenv(`/`sink(` in functions without `on.exit`/withr and `on.exit` without `add = TRUE`; `<<-\|->>\|\w:::\w`. First two sub-findings of rscript-naming, third extends rscript-cleanup. | Medium each | [TSG-FILES], [R4DS], [WITHR], [ADVR-FUNC], [LINTR-UNDESIRABLE], [LINTR-NEWS] |

Not proposed: `rscript-true-false` and `rscript-native-pipe`, which belong to lintr (`T_and_F_symbol_linter`, `pipe_consistency_linter`) ([lintr default linters](https://lintr.r-lib.org/reference/default_linters.html)). The notes also advise merging 33/34/32/10/21/28 of the package list into broader practices.

**Count discrepancies in the notes.** The package note's headline says 24 candidates but lists 34 (numbered 1 to 34); the Shiny note says 20 but lists 23; the Quarto note says 17 but lists 21. This report used the lists, not the headlines. Row 111 bundles four style candidates and rows 52/57/59/96 bundle aliased or paired ids, so the number of rows (111) is lower than the number of ids.

## Corrections to existing practice texts

**Package.** `pkg-license`: accept only `LICENSE` (or `LICENCE`; the British spelling was **not verified** in `License:`) as the `+ file LICENSE` stub, require YEAR and COPYRIGHT HOLDER, treat `LICENSE.md` as the build-ignored full-text copy, use `Apache License (== 2.0)`, and cite `use_gpl_license()` ([R-LIC], [CB-DESC]). `pkg-readme`: require `README.md`; if only `README.Rmd` exists, say "render with devtools::build_readme()" ([R-MD], [ROS]). `pkg-description`: add "do not repeat or start with the package name", single quotes for software, `cre` with email; word the full-stop rule as "Consider" ([WRE], [R-DESC]). `pkg-coverage`: cite 75% (rOpenSci) or drop the number ([ROS]). `pkg-rbuildignore`: remove or source the "non-standard files" claim and add anchoring ([R-STR]). `pkg-library-calls`: extend to `tests/testthat/*.R` excluding `tests/testthat.R` ([R-TEST]). `pkg-roxygen`: mention `@return` and `@returns`.

**Shiny.** `shiny-modules`: replace "deprecated since Shiny 1.5.0" with "superseded by `moduleServer()` (recommended since Shiny 1.5.0); `callModule()` still works and is still maintained" ([SH-CALLMODULE], [SH-NEWS]). `shinytest-setup`: replace `load_app_env()` with `load_app_support()` (or `local_app_support()`/`with_app_support()`) ([ST2-LOADENV]). `shinytest-recordings`: retitle to app-level tests with `AppDriver`, prefer `expect_values()` ([ST2-ROBUST]). `shiny-structure` and `shinytest-app`: exempt golem and rhino. `shiny-readme`: cite Engineering Shiny 3.1.1 ([ES3]). `shiny-separation`: note stale autoload text and add loadSupport ([SH-LOADSUPPORT]). `shiny-validation`: require `iv$enable()`.

**Analysis and style.** `analysis-structure`: label as house convention, accept `results/`, `output/`, `outputs/`, `data-raw/`, `data/raw/`; cite Wilson and targets ([WILSON], [TARGETS-PROJ]). `analysis-readme`: cite Wilson, not rstats.wtf/R4DS. `analysis-versioning`: add Wilson's raw-data caveat; remove or source "ignore outputs" and "LFS/DVC". `renv-lock`: make severity conditional; drop or source the `renv/.gitignore` entries. `renv-snapshot`: restrict the "actually uses" claim to implicit mode and fix the timing. `targets-dependencies`, `targets-branching`: soften unsourced claims. `rscript-header`: drop "author, date". `rscript-globals`: reword as "Consider ...". `rscript-errors`: accept `abort`/`cli_abort`, replace the syntax reference with the errors chapter. `rscript-paths`: add `~/`, backslash paths and the Bryan and `absolute_path_linter` references. Align scan scope: some practices scan root only, others root plus one level, which makes results surprising.

**Quarto/bookdown/blogdown.** `quarto-yaml`: "title (and format, unless set at project level)"; skip in projects ([QUARTO-HTML], [QUARTO-PROJ]). `quarto-caching`: delete "needs the knitr engine"; add code-only caveat and `_freeze/` commit ([QUARTO-CACHE], [R4DS-QUARTO]). `quarto-tables`: drop `kable`/`gt`; require `tbl-` label and `tbl-cap`. `bookdown-index`: critical to important. `bookdown-config`: important to recommended ([BOOKDOWN-USAGE]). `blogdown-theme`: pass on Hugo `module:` config. **All** `bookdown.org/yihui/...` references: replace with `pkg.yihui.org/...` equivalents, e.g. `https://pkg.yihui.org/bookdown/usage` and `https://pkg.yihui.org/rmarkdown-book/html-document`. `quarto-labels`/`quarto-figures`: add cross-references page, `fig-alt`.

## What this changes

The audit shows that the checker's weakness is less wrong advice than miscalibrated certainty. Most defects are severities and scopes: critical for optional bookdown files, important for golem apps, critical for renv-less projects, and "deprecated" where the docs say "recommend instead". The highest-leverage fixes are therefore a conditional-severity layer and a project-type detector (golem, rhino, renv opt-in, Quarto project) that run before the per-practice checks. The cheapest new coverage comes from checks that replace `R CMD check` (undeclared namespaces, missing test runner, license stub) and from Shiny security patterns, which have first-party quotes and tight regexes.

Two open questions would change the work. If golem and rhino apps are common in the target users' repositories, the **UNVERIFIED** `AppDriver` and `create_golem()` behaviours need a real test before shipping `shinytest-app`. And the missing primary sources (here root markers, `.Rproj` field names, LFS/DVC, `set.seed` in plain scripts, Quarto's `error` default) mean the rows that depend on them should ship as guidance until someone confirms them against a real project.

## Sources

Key to bracketed table references. Pages were read 2026-12-01 to 2026-12-04; the notes record which URLs were fetched and which were not re-fetched.

**Analysis projects and renv/targets.** [R4DS] https://r4ds.hadley.nz/workflow-scripts.html . [R4DS-FUNC] https://r4ds.hadley.nz/functions.html . [R4DS-QUARTO] https://r4ds.hadley.nz/quarto.html . [R4DS style] https://r4ds.hadley.nz/workflow-style.html . [BRYAN] https://www.tidyverse.org/blog/2017/12/workflow-vs-script/ . [RSTATS] https://rstats.wtf/projects . [WILSON] https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1005510 . [TURING] https://book.the-turing-way.org/reproducible-research/rdm/rdm-storage.html (also https://book.the-turing-way.org/reproducible-research/reproducible-research) . [HERE] https://here.r-lib.org/ . [USETHIS-BLANK] https://usethis.r-lib.org/reference/use_blank_slate.html . [USETHIS-GIT] https://usethis.r-lib.org/reference/use_git.html . [RGITIGNORE] https://raw.githubusercontent.com/github/gitignore/main/R.gitignore . [RENV-INTRO] https://rstudio.github.io/renv/articles/renv.html . [RENV-COLLAB] https://rstudio.github.io/renv/articles/collaborating.html . [RENV-SNAP] https://rstudio.github.io/renv/reference/snapshot.html . [RENV-RESTORE] https://rstudio.github.io/renv/reference/restore.html . [TARGETS-WALK] https://books.ropensci.org/targets/walkthrough.html . [TARGETS-PROJ] https://books.ropensci.org/targets/projects.html . [TARGETS-DATA] https://books.ropensci.org/targets/data.html . [TARGETS-RANDOM] https://books.ropensci.org/targets/random.html . [TARGETS-CREW] https://books.ropensci.org/targets/crew.html . Carpentries (search snippet only, secondary): https://carpentries-incubator.github.io/git-Rstudio-course/02-ignore/index.html .

**R packages.** [R-DESC] https://r-pkgs.org/description.html . [R-LIFE] https://r-pkgs.org/lifecycle.html . [R-DEPP] https://r-pkgs.org/dependencies-in-practice.html . [R-DEPM] https://r-pkgs.org/dependencies-mindset-background.html . [R-MAN] https://r-pkgs.org/man.html . [R-TEST] https://r-pkgs.org/testing-basics.html . [R-MD] https://r-pkgs.org/other-markdown.html . [R-LIC] https://r-pkgs.org/license.html . [R-STR] https://r-pkgs.org/structure.html#sec-rbuildignore . [R-VIG] https://r-pkgs.org/vignettes.html . [WRE] https://cran.r-project.org/doc/manuals/r-release/R-exts.html . [POL] https://cran.r-project.org/web/packages/policies.html . [CB-DESC] https://contributor.r-project.org/cran-cookbook/description_issues.html . [CB-CODE] https://contributor.r-project.org/cran-cookbook/code_issues.html . [CB-DOCS] https://contributor.r-project.org/cran-cookbook/docs_issues.html . [ROS] https://devguide.ropensci.org/pkg_building.html . [TT-SKIP] https://testthat.r-lib.org/reference/skip.html . [GHA] https://github.com/r-lib/actions/tree/v2/examples . Presumed live but not re-fetched: https://roxygen2.r-lib.org/articles/roxygen2.html, https://roxygen2.r-lib.org/articles/namespace.html, https://r-pkgs.org/testing-design.html, https://r-pkgs.org/R-CMD-check.html, https://covr.r-lib.org/ .

**Shiny.** [SH-FORMATS] https://shiny.posit.co/r/articles/build/app-formats/ . [SH-CALLMODULE] https://shiny.posit.co/r/reference/shiny/latest/callmodule.html . [SH-NEWS] https://github.com/rstudio/shiny/blob/main/NEWS.md . [SH-MODULES] https://shiny.posit.co/r/articles/improve/modules/ . [SH-TESTSERVER] https://shiny.posit.co/r/reference/shiny/latest/testserver.html . [SH-EXTTASK] https://shiny.posit.co/r/reference/shiny/latest/extendedtask.html . [SH-LOADSUPPORT] https://shiny.posit.co/r/reference/shiny/1.5.0/loadSupport (search summary only; a `latest/loadSupport.html` URL was also suggested). bindCache https://shiny.posit.co/r/reference/shiny/latest/bindcache.html . fileInput https://shiny.posit.co/r/reference/shiny/latest/fileinput.html . [MS-BASIC] https://mastering-shiny.org/basic-app.html . [MS-FEEDBACK] https://mastering-shiny.org/action-feedback.html . [MS-TRANSFER] https://mastering-shiny.org/action-transfer.html . [MS-FUNC] https://mastering-shiny.org/scaling-functions.html . [MS-MODULES] https://mastering-shiny.org/scaling-modules.html . [MS-TEST] https://mastering-shiny.org/scaling-testing.html . [MS-SEC] https://mastering-shiny.org/scaling-security.html . [MS-REACT-OBJ] https://mastering-shiny.org/reactivity-objects.html . [MS-REACT-COMP] https://mastering-shiny.org/reactivity-components.html . [MS-PERF] https://mastering-shiny.org/performance.html . [ES3] https://engineering-shiny.org/structuring-project.html . golem https://thinkr-open.github.io/golem/ . [RHINO] https://appsilon.github.io/rhino/articles/explanation/application-structure.html . shinytest2: [ST2-START] https://rstudio.github.io/shinytest2/articles/shinytest2.html, [ST2-MIGRATION] https://rstudio.github.io/shinytest2/articles/z-migration.html, [ST2-ROBUST] https://rstudio.github.io/shinytest2/articles/robust.html, [ST2-CI] https://rstudio.github.io/shinytest2/articles/use-ci.html, [ST2-LOADENV] https://rstudio.github.io/shinytest2/reference/load_app_env.html . [SHINYVALIDATE] https://rstudio.github.io/shinyvalidate/articles/shinyvalidate.html . [WRITEMANIFEST] https://rstudio.github.io/rsconnect/reference/writeManifest.html . [CRAN shinytest] https://cran.r-project.org/package=shinytest . Not re-fetched: `mastering-shiny.org/basic-reactivity.html`, `shinytest2/reference/record_test.html`, `shinytest2/reference/AppDriver.html`, `usethis.r-lib.org/reference/use_github_action.html`, and the shiny reactive/observeEvent/req/validate/withProgress reference pages.

**Quarto, R Markdown, bookdown, blogdown.** [QUARTO-110] https://opensource.posit.co/blog/2026-08-03_quarto-1-10/ . Quarto 1.8: https://quarto.org/docs/blog/posts/2025-10-13-1.8-release and https://opensource.posit.co/blog/2025-10-13_1.8-release/ . [QUARTO-FAQ] https://quarto.org/docs/faq/rmarkdown.html . [QUARTO-R] https://quarto.org/docs/computations/r.html . [QUARTO-EXEC] https://quarto.org/docs/computations/execution-options.html . [QUARTO-XREF] https://quarto.org/docs/authoring/cross-references.html . [QUARTO-FIG] https://quarto.org/docs/authoring/figures.html . [QUARTO-CACHE] https://quarto.org/docs/computations/caching.html . [QUARTO-FREEZE] https://quarto.org/docs/projects/code-execution.html . [QUARTO-PROJ] https://quarto.org/docs/projects/quarto-projects.html . [QUARTO-BOOKS] https://quarto.org/docs/books/ . [QUARTO-GHPAGES] https://quarto.org/docs/publishing/github-pages.html . [QUARTO-PARAMS] https://quarto.org/docs/computations/parameters.html . [QUARTO-HTML] https://quarto.org/docs/output-formats/html-basics.html . [KNITR-OPTS] https://yihui.org/knitr/options/ . [CONVERT-HEADER] https://search.r-project.org/CRAN/refmans/knitr/html/convert_chunk_header.html (also https://posit.co/6-productivity-hacks-for-quarto/) . [RMD-COOKBOOK] https://pkg.yihui.org/rmarkdown-cookbook/chunk-options . [BOOKDOWN-USAGE] https://pkg.yihui.org/bookdown/usage . [BOOKDOWN-FIG] https://pkg.yihui.org/bookdown/figures . [BOOKDOWN-XREF] https://pkg.yihui.org/bookdown/cross-references . [BLOGDOWN] https://pkg.yihui.org/blogdown/ . [BLOGDOWN-DEPLOY] https://pkg.yihui.org/blogdown/deployment . [BLOGDOWN-NETLIFY] https://pkg.yihui.org/blogdown/netlify . [HUGO-CONFIG] https://gohugo.io/configuration/introduction/ . [HUGO-FM] https://gohugo.io/content-management/front-matter/ . CRAN: https://cran.r-project.org/web/packages/knitr/index.html, https://cran.r-project.org/web/packages/rmarkdown/index.html, https://cran.r-project.org/web/packages/bookdown/index.html, https://cran.r-project.org/web/packages/blogdown/index.html, https://cran.r-project.org/web/packages/quarto/index.html . Unfetched: https://github.com/rstudio/blogdown (no lifecycle statement found).

**Code style.** [TSG-FILES] https://style.tidyverse.org/files.html . Syntax https://style.tidyverse.org/syntax.html . [TSG-PIPES] https://style.tidyverse.org/pipes.html . Functions https://style.tidyverse.org/functions.html . [TSG-ERR] https://style.tidyverse.org/errors.html . [ADVR-FUNC] https://adv-r.hadley.nz/functions.html . [ADVR-COND] https://adv-r.hadley.nz/conditions.html . [WITHR] https://withr.r-lib.org/ . cli_abort https://cli.r-lib.org/reference/cli_abort.html . lintr: [LINTR-NEWS] https://raw.githubusercontent.com/r-lib/lintr/main/NEWS.md (and https://lintr.r-lib.org/news/index.html), [LINTR-UNDESIRABLE] https://lintr.r-lib.org/reference/default_undesirable_functions.html, default linters https://lintr.r-lib.org/reference/default_linters.html, [LINTR-LIBCALL] https://lintr.r-lib.org/reference/library_call_linter.html, [LINTR-USING] https://lintr.r-lib.org/articles/lintr.html, absolute path https://lintr.r-lib.org/reference/absolute_path_linter.html, CRAN https://cran.r-project.org/package=lintr . Air: https://posit-dev.github.io/air/ , [AIR-CONFIG] https://posit-dev.github.io/air/configuration.html , https://posit-dev.github.io/air/formatter.html , https://www.tidyverse.org/blog/2025/02/air/ , https://github.com/posit-dev/air/releases . styler https://styler.r-lib.org/ . Unrelated CRAN "air": https://cran.r-project.org/package=air .

[R4DS]: https://r4ds.hadley.nz/workflow-scripts.html
[R4DS-FUNC]: https://r4ds.hadley.nz/functions.html
[R4DS-QUARTO]: https://r4ds.hadley.nz/quarto.html
[BRYAN]: https://www.tidyverse.org/blog/2017/12/workflow-vs-script/
[RSTATS]: https://rstats.wtf/projects
[WILSON]: https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1005510
[TURING]: https://book.the-turing-way.org/reproducible-research/rdm/rdm-storage.html
[HERE]: https://here.r-lib.org/
[USETHIS-BLANK]: https://usethis.r-lib.org/reference/use_blank_slate.html
[USETHIS-GIT]: https://usethis.r-lib.org/reference/use_git.html
[RGITIGNORE]: https://raw.githubusercontent.com/github/gitignore/main/R.gitignore
[RENV-INTRO]: https://rstudio.github.io/renv/articles/renv.html
[RENV-COLLAB]: https://rstudio.github.io/renv/articles/collaborating.html
[RENV-SNAP]: https://rstudio.github.io/renv/reference/snapshot.html
[RENV-RESTORE]: https://rstudio.github.io/renv/reference/restore.html
[TARGETS-WALK]: https://books.ropensci.org/targets/walkthrough.html
[TARGETS-PROJ]: https://books.ropensci.org/targets/projects.html
[TARGETS-DATA]: https://books.ropensci.org/targets/data.html
[TARGETS-RANDOM]: https://books.ropensci.org/targets/random.html
[TARGETS-CREW]: https://books.ropensci.org/targets/crew.html
[R-DESC]: https://r-pkgs.org/description.html
[R-LIFE]: https://r-pkgs.org/lifecycle.html
[R-DEPP]: https://r-pkgs.org/dependencies-in-practice.html
[R-DEPM]: https://r-pkgs.org/dependencies-mindset-background.html
[R-MAN]: https://r-pkgs.org/man.html
[R-TEST]: https://r-pkgs.org/testing-basics.html
[R-MD]: https://r-pkgs.org/other-markdown.html
[R-LIC]: https://r-pkgs.org/license.html
[R-STR]: https://r-pkgs.org/structure.html#sec-rbuildignore
[R-VIG]: https://r-pkgs.org/vignettes.html
[WRE]: https://cran.r-project.org/doc/manuals/r-release/R-exts.html
[POL]: https://cran.r-project.org/web/packages/policies.html
[CB-DESC]: https://contributor.r-project.org/cran-cookbook/description_issues.html
[CB-CODE]: https://contributor.r-project.org/cran-cookbook/code_issues.html
[CB-DOCS]: https://contributor.r-project.org/cran-cookbook/docs_issues.html
[ROS]: https://devguide.ropensci.org/pkg_building.html
[GHA]: https://github.com/r-lib/actions/tree/v2/examples
[SH-FORMATS]: https://shiny.posit.co/r/articles/build/app-formats/
[SH-CALLMODULE]: https://shiny.posit.co/r/reference/shiny/latest/callmodule.html
[SH-NEWS]: https://github.com/rstudio/shiny/blob/main/NEWS.md
[SH-MODULES]: https://shiny.posit.co/r/articles/improve/modules/
[SH-TESTSERVER]: https://shiny.posit.co/r/reference/shiny/latest/testserver.html
[SH-EXTTASK]: https://shiny.posit.co/r/reference/shiny/latest/extendedtask.html
[SH-LOADSUPPORT]: https://shiny.posit.co/r/reference/shiny/1.5.0/loadSupport
[MS-BASIC]: https://mastering-shiny.org/basic-app.html
[MS-FEEDBACK]: https://mastering-shiny.org/action-feedback.html
[MS-TRANSFER]: https://mastering-shiny.org/action-transfer.html
[MS-FUNC]: https://mastering-shiny.org/scaling-functions.html
[MS-MODULES]: https://mastering-shiny.org/scaling-modules.html
[MS-TEST]: https://mastering-shiny.org/scaling-testing.html
[MS-SEC]: https://mastering-shiny.org/scaling-security.html
[MS-REACT-OBJ]: https://mastering-shiny.org/reactivity-objects.html
[MS-REACT-COMP]: https://mastering-shiny.org/reactivity-components.html
[MS-PERF]: https://mastering-shiny.org/performance.html
[ES3]: https://engineering-shiny.org/structuring-project.html
[RHINO]: https://appsilon.github.io/rhino/articles/explanation/application-structure.html
[ST2-START]: https://rstudio.github.io/shinytest2/articles/shinytest2.html
[ST2-MIGRATION]: https://rstudio.github.io/shinytest2/articles/z-migration.html
[ST2-ROBUST]: https://rstudio.github.io/shinytest2/articles/robust.html
[ST2-CI]: https://rstudio.github.io/shinytest2/articles/use-ci.html
[ST2-LOADENV]: https://rstudio.github.io/shinytest2/reference/load_app_env.html
[SHINYVALIDATE]: https://rstudio.github.io/shinyvalidate/articles/shinyvalidate.html
[WRITEMANIFEST]: https://rstudio.github.io/rsconnect/reference/writeManifest.html
[QUARTO-110]: https://opensource.posit.co/blog/2026-08-03_quarto-1-10/
[QUARTO-FAQ]: https://quarto.org/docs/faq/rmarkdown.html
[QUARTO-R]: https://quarto.org/docs/computations/r.html
[QUARTO-EXEC]: https://quarto.org/docs/computations/execution-options.html
[QUARTO-XREF]: https://quarto.org/docs/authoring/cross-references.html
[QUARTO-FIG]: https://quarto.org/docs/authoring/figures.html
[QUARTO-CACHE]: https://quarto.org/docs/computations/caching.html
[QUARTO-FREEZE]: https://quarto.org/docs/projects/code-execution.html
[QUARTO-PROJ]: https://quarto.org/docs/projects/quarto-projects.html
[QUARTO-BOOKS]: https://quarto.org/docs/books/
[QUARTO-GHPAGES]: https://quarto.org/docs/publishing/github-pages.html
[QUARTO-PARAMS]: https://quarto.org/docs/computations/parameters.html
[QUARTO-HTML]: https://quarto.org/docs/output-formats/html-basics.html
[KNITR-OPTS]: https://yihui.org/knitr/options/
[CONVERT-HEADER]: https://search.r-project.org/CRAN/refmans/knitr/html/convert_chunk_header.html
[RMD-COOKBOOK]: https://pkg.yihui.org/rmarkdown-cookbook/chunk-options
[BOOKDOWN-USAGE]: https://pkg.yihui.org/bookdown/usage
[BOOKDOWN-FIG]: https://pkg.yihui.org/bookdown/figures
[BOOKDOWN-XREF]: https://pkg.yihui.org/bookdown/cross-references
[BLOGDOWN]: https://pkg.yihui.org/blogdown/
[BLOGDOWN-DEPLOY]: https://pkg.yihui.org/blogdown/deployment
[BLOGDOWN-NETLIFY]: https://pkg.yihui.org/blogdown/netlify
[HUGO-CONFIG]: https://gohugo.io/configuration/introduction/
[HUGO-FM]: https://gohugo.io/content-management/front-matter/
[TSG-FILES]: https://style.tidyverse.org/files.html
[TSG-ERR]: https://style.tidyverse.org/errors.html
[ADVR-FUNC]: https://adv-r.hadley.nz/functions.html
[ADVR-COND]: https://adv-r.hadley.nz/conditions.html
[WITHR]: https://withr.r-lib.org/
[LINTR-NEWS]: https://raw.githubusercontent.com/r-lib/lintr/main/NEWS.md
[LINTR-UNDESIRABLE]: https://lintr.r-lib.org/reference/default_undesirable_functions.html
[LINTR-LIBCALL]: https://lintr.r-lib.org/reference/library_call_linter.html
[LINTR-USING]: https://lintr.r-lib.org/articles/lintr.html
[AIR-CONFIG]: https://posit-dev.github.io/air/configuration.html

# Changelog

## 0.9.0 (not released yet)

The server is now an MCP server only. The web interface, the REST API, the command-line tool and the editor add-ins
are removed. The last version with them is tagged `v0.8.5-legacy`.

### Added
- Optional PostHog analytics on the information page, on only when both `POSTHOG_KEY` and `PRIVACY_CONTACT` are set.
  It records a page view and the events `section_opened` and `config_copied`, with no cookies or browser storage.
  Browsers that send Do Not Track or Global Privacy Control do not load it. `/privacy` serves a legal and privacy notice.
- Link previews: Open Graph and Twitter card tags and a 1200 x 630 preview image (`/og.png`), so a shared link looks right
  in Teams, WhatsApp, Slack and LinkedIn. The absolute addresses come from `PUBLIC_URL`, or on Render from
  `RENDER_EXTERNAL_URL`.

### Changed (breaking)
- The four guided prompts now have English names, descriptions and instructions: `new-r-package`, `new-shiny-app`,
  `new-quarto-project` (with the `format` argument) and `new-data-analysis`. They were `neues-r-paket`, `neue-shiny-app`,
  `neues-quarto-projekt` and `neue-datenanalyse`.

### Changed
- The information page of the hosted server has a new design: a wall of all practices as hexagons, a worked example
  of a check, and two self-hosted typefaces. The skip link no longer switches to the Overview tab.

### Changed (breaking)
- Three tools instead of six: `check_project` (detection and validation in one call), `get_practice` and
  `create_project`. `detect_workflow`, `validate_project`, `validate_file`, `list_practices` and `generate_template` are
  removed.
- `create_project` returns the file list for a standard project (package, shiny, quarto, rmarkdown, analysis). The client
  writes the files. Missing details are asked through MCP elicitation or listed for the assistant to ask.
- The package template's DESCRIPTION title is `Utility Functions` instead of a placeholder. It follows title case and does not repeat the package name.
- Heuristic checks (content-based, not a fact about the project) are at most `recommended` and say "Consider ...":
  `rscript-functions`, `rscript-errors`, `rscript-cleanup`, `rscript-globals`, `quarto-text`, `shiny-separation`,
  `shiny-validation`, `plumber-status`, `plumber-validation` and `plumber-error` were `important` or `critical`.
- Package practices corrected after the dossier audit: `pkg-license` accepts only the short `LICENSE` (or `LICENCE`) stub for
  `file LICENSE`, not `LICENSE.md`; `pkg-readme` requires a rendered `README.md` (a `README.Rmd` alone is reported and
  points to `devtools::build_readme()`); `pkg-library-calls` also scans `tests/testthat/`; `pkg-description` reports a Title
  that starts with the package name. Texts of `pkg-coverage` (no unsourced 80%), `pkg-rbuildignore` (no unsourced
  claim), `pkg-roxygen` (`@returns`) and `pkg-license` (Apache `== 2.0`, `use_gpl_license()`) fixed.
- Shiny practices corrected after the dossier audit: `shiny-structure` and `shinytest-app` no longer report golem apps (they have
  no root `app.R`); `shiny-validation` counts a shinyvalidate `InputValidator` only when `$enable()` is called. Texts: `callModule()`
  is superseded, not deprecated; `load_app_env()` is superseded by `load_app_support()`; `shinytest-recordings` is retitled
  (prefer `expect_values()`, `record_test()` is a starting point); `shiny-readme` cites Engineering Production-Grade Shiny Apps.
- Quarto, bookdown and blogdown practices corrected after the dossier audit: `quarto-yaml` is skipped in a Quarto project (a
  `_quarto.yml` or `_metadata.yml` supplies the metadata) and no longer asks for author and date; `bookdown-index` is
  `important` (was `critical`) and `bookdown-config` is `recommended` (was `important`), because both files are optional;
  `blogdown-theme` passes when the Hugo configuration declares a module. Texts: `quarto-caching` no longer says caching needs
  the knitr engine and asks to commit `_freeze/`; `quarto-tables` no longer prescribes `kable()` or `gt`. All
  `bookdown.org/yihui/...` references now point to their `pkg.yihui.org` addresses, which return 200 without redirects.
- Analysis, renv, targets and script practices corrected after the dossier audit: `analysis-structure` accepts the common
  alternatives (data: `data/` or `data-raw/`; code: `R/`, `src/` or `scripts/`; results: `output/`, `outputs/` or `results/`) and is
  labelled house convention, because no source prescribes one layout; `renv-lock` is `important` when an `renv/` folder exists
  and only `recommended` when there is no sign of renv (it was always `critical`); `rscript-errors` also accepts `abort()` and
  `cli_abort()`; `rscript-paths` also reports `~/` paths. Texts: `analysis-readme` and `analysis-versioning` cite Wilson et al.
  (raw data needs no version tracking; the unsourced "ignore outputs" and "Git LFS or DVC" advice is gone), `renv-snapshot`
  describes the snapshot types and timing, `targets-dependencies` and `targets-branching` drop claims the sources do not make,
  and `rscript-header` no longer asks for author and date.
- Seven new package practices from the dossier (Tier A), which stand in for parts of `R CMD check`:
  `pkg-undeclared-namespace-use` (a `pkg::` call whose package is not in DESCRIPTION; `:::` to another package as a
  recommendation), `pkg-mit-license-stub` (the `MIT`/`BSD + file LICENSE` stub holds only `YEAR` and `COPYRIGHT HOLDER`),
  `pkg-testthat-runner` (`tests/testthat.R` with `test_check()`), `pkg-authors-cre-email` (one maintainer with an email, and an
  author), `pkg-depends-packages` (packages in `Imports`, not `Depends`), `pkg-rd-value` (a `\value` section in every Rd file for
  a function) and `pkg-testthat-in-suggests` (testthat, knitr, rmarkdown and `VignetteBuilder` declared when used).
- Six new Shiny practices from the dossier (Tier A), all heuristics, so all `recommended` and worded "Consider ...":
  `shiny-no-hardcoded-secrets` (a password, token or API key set to a string literal, or a `.Renviron` that is not ignored),
  `shiny-sql-injection` (a query passed to `dbGetQuery()`, `dbExecute()` and the like that is built with `paste()`, `sprintf()` or
  `glue()` from non-constant parts), `shiny-no-eval-input` (`parse()` or `eval(parse())` given `input$...`),
  `shiny-no-source-upload` (`source()`, `render()` and the like given an uploaded file's `$datapath`), `shiny-module-server`
  (`callModule()` is superseded by `moduleServer()`) and `shinytest-superseded-load-app-env` (`load_app_env()` is superseded by
  `load_app_support()`).
- Six new Quarto and bookdown practices from the dossier (Tier A), which catch errors a render would raise:
  `quarto-unique-labels` (a chunk label used twice in a document, or in a whole bookdown book), `quarto-crossref-targets`
  (`@fig-...`, `@tbl-...`, `@sec-...` without a target; in a Quarto project targets in other files count),
  `quarto-yaml-expr-tag` (the R Markdown tag `!r` in Quarto YAML or chunk options; use `!expr`), `quarto-freeze-committed`
  (`_freeze/` ignored in `.gitignore` while `freeze` is on), `bookdown-chapter-heading` (a chapter file that does not start with a
  level-1 heading) and `bookdown-figure-label-chars` (a captioned figure chunk whose label has characters other than letters,
  digits, `/` and `-`).
- Six new project hygiene practices from the dossier (Tier A): `renv-activate-profile` (`renv/activate.R` exists but `.Rprofile`
  does not source it), `renv-gitignore-overreach` (`.gitignore` hides `renv.lock`, `renv/activate.R`, `renv/settings.json` or
  `.Rprofile`; negations are honoured), `targets-gitignore-store` (`_targets/` is not ignored), `rscript-no-rm-all`
  (`rm(list = ls())`), `rscript-no-install-packages` (`install.packages()`, `remotes::install_*()` and the like outside
  install/setup scripts) and `analysis-no-saved-workspace` (`.RData`, `.Rhistory` in the project root).
- Six more practices from the dossier (Tier B): `analysis-gitignore-session-files` and `analysis-secrets-files-ignored`
  (`.Rhistory`, `.RData`, `.Rproj.user`, `.httr-oauth`, `.Renviron`, `.Ruserdata` in `.gitignore`), `shinytest-snaps-hygiene`
  (commit `_snaps`, ignore `*.new.*`), `quarto-params-declared` (`params$x` without a `params:` entry, for Quarto and R
  Markdown), `rscript-no-attach` and `rscript-no-debug-leftovers` (`browser()`, `debug()`, `trace()`).
- Nine more package practices from the dossier (Tier B): `pkg-namespace-generated`, `pkg-testthat-edition`, `pkg-news-md`,
  `pkg-exact-version-pin` (`==` in Depends, Imports, LinkingTo), `pkg-prefer-authors-r`, `pkg-description-urls` (`URL` and
  `BugReports`), `pkg-ci-workflow` (R CMD check in GitHub Actions, outdated `@v1` actions), `pkg-vignette-metadata`
  (`%\VignetteIndexEntry` equals the title, `%\VignetteEngine` set) and `pkg-citation-bibentry`. The package template now
  ships `NEWS.md` and an `R-CMD-check` workflow; it cannot know the repository URL, so `pkg-description-urls` stays open for it.
- The package template is corrected so that it follows these rules: the maintainer's email is a named `email =` argument (it was
  passed as the family name), `LICENSE` is the short stub with `LICENSE.md` for the full text and an `.Rbuildignore`, the
  year is the current year, and `tests/testthat.R` and `Config/testthat/edition: 3` are added.
- `plumber-validation` no longer treats any `if (` as validation. A validation helper, `stopifnot()`, `req()`, or a guard such as `if (is.null(x)) stop(...)` counts; a plain `if` does not.
- `check_project` requires an absolute `path` (`INVALID_PARAMETER`) and reports a file given in place of a folder as
  `NOT_A_FOLDER`.
- `pkg-description` checks the content of Title (no trailing full stop, at most 65 characters, no "A package ..." start, title case by a word-list heuristic) and that Description ends with a full stop. These findings are recommended and say "Consider".
- `pkg-tests` looks for `tests/testthat/` (the R Packages layout), not just any `tests/` folder.
- `rscript-naming` accepts lowercase words joined by `_` or `-`, as the tidyverse style guide does (`data-cleaning.R` is
  no longer reported).
- The publish and release workflows start only on tags of digits, such as `v1.2.3`. The broader `v*.*.*` also matched
  `v0.8.5-legacy`, which started both workflows (they failed without secrets, and nothing was published).
- Node.js 20 or newer is required (it was 18). The MCP SDK's HTTP transport needs it, and Node 18 is out of support. CI tests
  Node 20 and 22, and the Docker image uses Node 22.

### Added
- The information page opens on a new Overview tab that works as a landing page: what the server does, how it works, what makes it different, a comparison with documentation search and with the R-session MCP servers. Practices, System and Setup stay as they were.
- A hosted HTTP server (`node dist/http.js`): MCP over Streamable HTTP at `POST /mcp` and `GET /health`. In this mode the
  server offers `check_files`, which validates files sent as text, instead of `check_project`, and it never reads its own
  disk for a client. It limits requests per client, body size and concurrency, checks the `Origin` header, and does not log
  request bodies.
- An information page on the hosted server (`GET /`) with three sections: Practices (search, filter, details, examples and
  references), System (status, version, build, uptime, counts, limits, tools) and Setup (configuration for Claude Code,
  Claude Desktop, Cursor and VS Code, hosted and local). It is read-only, needs no external files, and works with a
  Content-Security-Policy of `'self'`. Read-only JSON for it at `/api/practices` and `/api/system`.
- `compose.yaml` (Docker's preferred name; it was `docker-compose.yml` in the first hosting commits) and
  [HOSTING.md](HOSTING.md) for running the hosted server: loopback port for a reverse proxy,
  non-root user, read-only file system, no capabilities, memory limit, health check, rotated logs, and `GIT_SHA` and
  `BUILD_TIME` build arguments shown on `/health`. CI starts the image in HTTP mode and the compose stack.
- `compose.traefik.yaml`: Traefik labels and network for the hosted server, with the names of the network, entrypoint and
  certificate resolver as variables. Routing and rate limiting were tested against Traefik 3.1.
- HOSTING.md explains the upgrade from the old dashboard version: the old `r-practices-api` container is not part of the
  new compose file, so `docker compose down` leaves it running on port 3000 and the new container cannot start. Use
  `docker compose up -d --build --remove-orphans`.
- `docs/r-best-practices-dossier.md`: a sourced dossier on R best practices for analysis projects, packages, Shiny and
  Quarto / R Markdown, with an audit of the existing practices (67 of 73) and a ranked list of candidates for new ones.
- The server logs only the tool name and the argument names, no argument values.
- Four guided prompts: `neues-r-paket`, `neue-shiny-app`, `neues-quarto-projekt` (with a `format` argument) and
  `neue-datenanalyse`.
- Practices as MCP resources: `practice://<id>` and an index at `practices://all`.
- Installation from GitHub: a `prepare` script builds the server on install, so `npm exec --package=github:…` works.

### Removed
- CLI (`r-practices`), REST API, dashboard, Docker Compose and nginx files, VS Code extension, RStudio add-in, analysis
  and module code, the community practice gate, the browser engine, and the project documents that described them.
- The example projects moved to `tests/fixtures/examples` (test data only).


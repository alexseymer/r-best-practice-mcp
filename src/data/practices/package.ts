import { Practice } from '../../types/practice.js';

export const packagePractices: Practice[] = [
  {
    id: 'pkg-roxygen',
    title: 'Use roxygen2 for documentation',
    workflow: 'package',
    category: 'documentation',
    severity: 'important',
    enforcement: 'automated',
    description: "Document functions with #' @param, #' @return (or #' @returns) and #' @export",
    details:
      "Keeping documentation next to the code means it is updated together with the function, and roxygen2 generates the man/*.Rd files and NAMESPACE entries for you. Describe every parameter, the return value (@return or @returns) and at least one example. The automated check only reports a package in which none of the .R files directly under R/ (subdirectories are not searched) contains a roxygen comment line, i.e. a line starting with #' (leading whitespace allowed). One such line anywhere is enough to pass, and it stays silent when R/ has no .R files or a file cannot be read; it does not judge how complete the documentation is.",
    badExample: `# R/stats.R
# Computes the standard error
se <- function(x, na.rm = FALSE) {
  if (na.rm) x <- x[!is.na(x)]
  stats::sd(x) / sqrt(length(x))
}`,
    goodExample: `# R/stats.R
#' Standard error of the mean
#'
#' @param x A numeric vector.
#' @param na.rm Should missing values be removed first?
#' @return A single number.
#' @export
#' @examples
#' se(c(1, 2, 3, 4))
se <- function(x, na.rm = FALSE) {
  if (na.rm) x <- x[!is.na(x)]
  stats::sd(x) / sqrt(length(x))
}`,
    tags: ['roxygen', 'documentation'],
    references: [
      'https://r-pkgs.org/man.html',
      'https://roxygen2.r-lib.org/articles/roxygen2.html',
    ],
  },
  {
    id: 'pkg-description',
    title: 'Maintain accurate DESCRIPTION file',
    workflow: 'package',
    category: 'structure',
    severity: 'critical',
    enforcement: 'automated',
    description: 'Keep Package, Version, Title, Description, Authors@R and License current',
    details:
      'DESCRIPTION holds the metadata that R, CRAN and users rely on: name, version, title, authors, license and dependencies. Keep the Title in title case without a trailing period, write a full-sentence Description, and declare every package you use under Imports or Suggests. The automated check reports a missing DESCRIPTION file, and any of the fields Package, Version, Title, Description and License that is absent. It also requires either Authors@R or both Author and Maintainer. Field names are matched at the start of a line (a word inside another field does not count). The values get light content checks, reported under the same id at recommended severity: no full stop at the end of Title, Title of at most 65 characters, no Title starting with "A package" or "This package", a Title in title case (capitalised main words, small words such as for and of lowercase, quoted software names and code-like words skipped), and a Description that ends with a full stop. The title-case check is a word-list heuristic.',
    badExample: `Package: mypkg
Version: 1.0
Title: a package that does stuff.
License: whatever`,
    goodExample: `Package: mypkg
Version: 0.1.0
Title: Summarise Survey Responses
Description: Provides helpers to clean and summarise survey data.
Authors@R: person("Ada", "Lovelace", email = "ada@example.com",
    role = c("aut", "cre"))
License: MIT + file LICENSE
Imports: dplyr
Suggests: testthat (>= 3.0.0)
Config/testthat/edition: 3
Encoding: UTF-8`,
    tags: ['description', 'metadata'],
    references: ['https://r-pkgs.org/description.html'],
  },
  {
    id: 'pkg-tests',
    title: 'Include comprehensive tests',
    workflow: 'package',
    category: 'testing',
    severity: 'important',
    enforcement: 'automated',
    description: 'Use testthat package in tests/testthat/ directory',
    details:
      'Automated tests let you change code with confidence and catch regressions before users do. Use testthat with the third edition, keep one test file per source file in tests/testthat/, and cover both normal behavior and edge cases. The automated check verifies that a tests/testthat/ directory exists next to DESCRIPTION; it does not run the tests or measure how thorough they are.',
    badExample: `mypkg/
  DESCRIPTION
  NAMESPACE
  R/
    stats.R
# no tests/ directory`,
    goodExample: `# Created with usethis::use_testthat(3)
# tests/testthat/test-stats.R
test_that("se() ignores missing values when asked", {
  expect_equal(se(c(1, 2, NA), na.rm = TRUE), se(c(1, 2)))
})

test_that("se() propagates NA by default", {
  expect_true(is.na(se(c(1, 2, NA))))
})`,
    tags: ['testing', 'testthat'],
    references: [
      'https://r-pkgs.org/testing-basics.html',
      'https://r-pkgs.org/testing-design.html',
    ],
  },
  {
    id: 'pkg-namespace',
    title: 'Use NAMESPACE correctly',
    workflow: 'package',
    category: 'structure',
    severity: 'important',
    enforcement: 'automated',
    description: 'Export public functions and import dependencies properly',
    details:
      "NAMESPACE decides which functions your package exports and which functions it imports from other packages. Do not edit it by hand: add #' @export and #' @importFrom tags in roxygen comments and let devtools::document() regenerate the file. The automated check only reports a project that has a DESCRIPTION file but no NAMESPACE file; it does not compare the exports against your code or detect a hand-edited file.",
    badExample: `# NAMESPACE edited by hand and out of date
export(se)
import(dplyr)
# helper() was added later but never exported or documented`,
    goodExample: `# R/stats.R
#' @importFrom stats sd
#' @export
se <- function(x) sd(x) / sqrt(length(x))

# Then regenerate NAMESPACE in the console:
# devtools::document()

# NAMESPACE (generated, do not edit)
export(se)
importFrom(stats,sd)`,
    tags: ['namespace', 'exports'],
    references: [
      'https://r-pkgs.org/dependencies-mindset-background.html',
      'https://r-pkgs.org/dependencies-in-practice.html',
      'https://roxygen2.r-lib.org/articles/namespace.html',
    ],
  },
  {
    id: 'pkg-vignettes',
    title: 'Include vignettes for complex features',
    workflow: 'package',
    category: 'documentation',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Add vignettes/ directory with usage examples',
    details:
      'Function reference pages explain single functions, while a vignette shows how they work together to solve a real problem. Create one with usethis::use_vignette(), which also adds knitr and rmarkdown to Suggests and sets VignetteBuilder: knitr in DESCRIPTION (required for the vignette to be built). The automated check is a heuristic: it fires when there is no vignettes/ directory and R/ holds at least three .R files directly in R/ (subdirectories are not counted), which is used as a proxy for a package complex enough to need a guide. It does not check the vignette content or DESCRIPTION.',
    badExample: `mypkg/
  DESCRIPTION
  R/
    import.R
    clean.R
    summarise.R
    plot.R
  # no vignettes/ directory`,
    goodExample: `# In the console (also sets VignetteBuilder and Suggests)
usethis::use_vignette("getting-started")

# DESCRIPTION (added by use_vignette())
Suggests: knitr, rmarkdown
VignetteBuilder: knitr

# vignettes/getting-started.Rmd
---
title: "Getting started with mypkg"
output: rmarkdown::html_vignette
vignette: >
  %\\VignetteIndexEntry{Getting started with mypkg}
  %\\VignetteEngine{knitr::rmarkdown}
  %\\VignetteEncoding{UTF-8}
---`,
    tags: ['vignettes', 'documentation'],
    references: ['https://r-pkgs.org/vignettes.html'],
  },
  {
    id: 'pkg-readme',
    title: 'Create comprehensive README',
    workflow: 'package',
    category: 'documentation',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Include installation, basic usage, and example',
    details:
      'The README is the first thing people see on GitHub and CRAN, so it should say what the package does, how to install it and show a short working example. Write it as README.Rmd and render it with devtools::build_readme() so the example output stays correct, and commit the rendered README.md. The automated check requires a README.md in the project root; a README.Rmd alone does not pass, because the Rmd is only the source. It does not read the content.',
    badExample: `mypkg/
  DESCRIPTION
  R/
  # no README.md or README.Rmd`,
    goodExample: `# mypkg

Summarise survey responses in a few lines of code.

## Installation

\`\`\`r
# install.packages("pak")
pak::pak("ada/mypkg")
\`\`\`

## Example

\`\`\`r
library(mypkg)
se(c(1, 2, 3, 4))
\`\`\``,
    tags: ['readme', 'documentation'],
    references: [
      'https://r-pkgs.org/other-markdown.html',
      'https://devguide.ropensci.org/pkg_building.html',
    ],
  },
  {
    id: 'pkg-license',
    title: 'Declare a license and ship the LICENSE file it needs',
    workflow: 'package',
    category: 'structure',
    severity: 'critical',
    enforcement: 'automated',
    description:
      'Set the License field in DESCRIPTION, with a LICENSE file when it says file LICENSE',
    details:
      'Without a license nobody else may legally use or modify your code. Pick a license with usethis (for example usethis::use_mit_license()), which fills in the License field of DESCRIPTION and creates the files it needs. Licenses such as MIT and BSD need a short template file, so DESCRIPTION says License: MIT + file LICENSE, and that file must be named LICENSE and hold YEAR and COPYRIGHT HOLDER. LICENSE.md is a different file: it holds the full license text for GitHub readers and is left out of the built package, so it does not satisfy file LICENSE. Well-known licenses such as GPL-3 or Apache License (== 2.0) are written by name and need no LICENSE file (usethis has use_gpl_license() and use_apache_license()). The automated check reports a DESCRIPTION without a License field, and a License field that says file LICENSE (or file LICENCE) when neither a LICENSE nor a LICENCE file exists in the package root; a LICENSE.md alone does not count. It does not validate the license name or the file contents.',
    badExample: `Package: mypkg
Version: 0.1.0
License: file LICENSE
# but no LICENSE file in the repository`,
    goodExample: `# In the console
usethis::use_mit_license("Ada Lovelace")

# DESCRIPTION
License: MIT + file LICENSE

# LICENSE (the short file the License field points to)
YEAR: 2026
COPYRIGHT HOLDER: Ada Lovelace

# LICENSE.md is optional: the full text for GitHub readers, not part of the built package

# Licenses written by name need no LICENSE file, e.g.
# License: GPL (>= 3)`,
    tags: ['license', 'legal'],
    references: ['https://r-pkgs.org/license.html'],
  },
  {
    id: 'pkg-check',
    title: 'Pass devtools::check() without errors',
    workflow: 'package',
    category: 'testing',
    severity: 'important',
    enforcement: 'guidance',
    description: 'Resolve all check() errors, warnings, and notes',
    details:
      'devtools::check() runs R CMD check, which catches undocumented arguments, missing dependencies, broken examples and many other problems. Run it often during development and automatically in continuous integration, and fix every error, warning and note before release. This is guidance only; the validator never runs R code, so it cannot verify the result of a check.',
    badExample: `# Only load the code and hope for the best
devtools::load_all()
# warnings and notes pile up unnoticed:
# W  checking for missing documentation entries
# N  checking R code for possible problems`,
    goodExample: `# Run the full check locally
devtools::check()

# Run it on every push (GitHub Actions)
usethis::use_github_action("check-standard")

# Goal:
# 0 errors | 0 warnings | 0 notes`,
    tags: ['check', 'quality'],
    references: ['https://r-pkgs.org/R-CMD-check.html'],
  },
  {
    id: 'pkg-coverage',
    title: 'Measure test coverage and close important gaps',
    workflow: 'package',
    category: 'testing',
    severity: 'recommended',
    enforcement: 'guidance',
    description: 'Use the covr package to measure test coverage and look at the untested code',
    details:
      'Coverage shows which lines of your package are never executed by the tests, pointing at untested behavior. Measure it with the covr package, inspect the report for important gaps, and treat any threshold as a guide rather than a goal in itself (the rOpenSci package review uses 75%). This is guidance only; the validator does not run tests and cannot compute coverage.',
    badExample: `# Tests exist but nobody knows what they cover
devtools::test()
# no coverage measured, large untested branches go unnoticed`,
    goodExample: `# Measure coverage locally
cov <- covr::package_coverage()
covr::percent_coverage(cov)

# Browse the untested lines
covr::report(cov)

# Track it in CI
usethis::use_coverage()`,
    tags: ['testing', 'coverage'],
    references: [
      'https://covr.r-lib.org/',
      'https://r-pkgs.org/testing-design.html',
      'https://devguide.ropensci.org/pkg_building.html',
    ],
  },
  {
    id: 'pkg-structure',
    title: 'Keep package source code in an R/ directory',
    workflow: 'package',
    category: 'structure',
    severity: 'important',
    enforcement: 'automated',
    description: 'An R package keeps its source files in the R/ directory next to DESCRIPTION',
    details:
      'R only loads and installs code from the R/ directory, so scripts placed elsewhere are not part of the package. Put functions in R/ with one file per topic, and keep exploratory scripts in a separate folder that is excluded with .Rbuildignore. The automated check only verifies that the R/ directory exists next to DESCRIPTION (it runs only once DESCRIPTION is present); it does not inspect the files inside.',
    badExample: `mypkg/
  DESCRIPTION
  NAMESPACE
  functions.R
  utils.R`,
    goodExample: `mypkg/
  DESCRIPTION
  NAMESPACE
  R/
    stats.R
    utils.R
  man/
  tests/
    testthat/`,
    tags: ['package', 'structure'],
    references: ['https://r-pkgs.org/structure.html'],
  },
  {
    id: 'pkg-library-calls',
    title: 'Do not call library() or require() in package code',
    workflow: 'package',
    category: 'dependency',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Declare dependencies in DESCRIPTION and NAMESPACE instead of attaching packages',
    details:
      "library() and require() attach a package to the user's search path as a side effect and hide the dependency from R CMD check. Declare it under Imports in DESCRIPTION and call it as pkg::fun() or with an @importFrom tag. This is a heuristic: it scans the files directly in R/ and in tests/testthat/ (not tests/testthat.R, which is where library(testthat) belongs), ignores comments and the text inside strings, and reports one finding for the first call to library() or require(). requireNamespace() is fine and is not flagged.",
    badExample: `# R/plots.R
library(ggplot2)
plot_it <- function(df) ggplot(df, aes(x, y)) + geom_point()`,
    goodExample: `# R/plots.R
plot_it <- function(df) {
  ggplot2::ggplot(df, ggplot2::aes(x, y)) + ggplot2::geom_point()
}
# DESCRIPTION: Imports: ggplot2`,
    tags: ['dependencies', 'namespace'],
    references: ['https://r-pkgs.org/dependencies-in-practice.html'],
  },
  {
    id: 'pkg-rbuildignore',
    title: 'Exclude development files with .Rbuildignore',
    workflow: 'package',
    category: 'structure',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Files that are not part of the package must be listed in .Rbuildignore',
    details:
      'Files such as the .Rproj file, .github/, README.Rmd, cran-comments.md or _pkgdown.yml are development files, not part of the package users install. Without .Rbuildignore they are bundled into the built package. List them there, one regular expression per line, anchored with ^ and $. The check runs once DESCRIPTION is present and reports when one of those files exists next to it but .Rbuildignore does not.',
    badExample: `mypkg/
  DESCRIPTION
  mypkg.Rproj
  .github/`,
    goodExample: `mypkg/
  DESCRIPTION
  mypkg.Rproj
  .github/
  .Rbuildignore   # ^.*\\.Rproj$  and  ^\\.github$`,
    tags: ['package', 'build'],
    references: ['https://r-pkgs.org/structure.html#sec-rbuildignore'],
  },
  {
    id: 'pkg-undeclared-namespace-use',
    title: 'Declare every package you call with pkg::',
    workflow: 'package',
    category: 'dependency',
    severity: 'important',
    enforcement: 'automated',
    description: 'A package used with pkg:: in R/ must be listed in Imports or Suggests in DESCRIPTION',
    details:
      'A function that calls pkg::fun() needs pkg to be installed, and R CMD check fails when the package is not declared. List the package under Imports when the code needs it to run, or under Suggests when it is optional. The automated check reads the files directly in R/, ignores comments, strings and roxygen text, and reports every pkg:: or pkg::: whose package is not named in Depends, Imports, Suggests, LinkingTo or Enhances. The packages that ship with R (base, stats, utils, ...) and the package itself are skipped. A use of pkg::: (an internal function of another package) is reported separately as a recommendation. Code in tests/ and vignettes/ is not scanned.',
    badExample: `# R/plots.R
plot_it <- function(df) {
  ggplot2::ggplot(df, ggplot2::aes(x, y)) + ggplot2::geom_point()
}
# DESCRIPTION has no ggplot2 line`,
    goodExample: `# R/plots.R
plot_it <- function(df) {
  ggplot2::ggplot(df, ggplot2::aes(x, y)) + ggplot2::geom_point()
}
# DESCRIPTION
# Imports:
#     ggplot2
# (usethis::use_package("ggplot2") adds the line)`,
    tags: ['dependencies', 'description', 'cran'],
    references: [
      'https://r-pkgs.org/description.html',
      'https://cran.r-project.org/doc/manuals/r-release/R-exts.html',
      'https://cran.r-project.org/web/packages/policies.html',
    ],
  },
  {
    id: 'pkg-mit-license-stub',
    title: 'Keep the LICENSE stub short: YEAR and COPYRIGHT HOLDER',
    workflow: 'package',
    category: 'structure',
    severity: 'important',
    enforcement: 'automated',
    description: 'For MIT or BSD + file LICENSE the LICENSE file holds only YEAR and COPYRIGHT HOLDER',
    details:
      'The licenses MIT and BSD need a short template file, which DESCRIPTION points to with License: MIT + file LICENSE. That file must be named LICENSE and contain the two fields YEAR and COPYRIGHT HOLDER. It must not hold the full license text: CRAN does not allow a copy of a standard license inside the package. Keep the full text in LICENSE.md, which is excluded from the build with .Rbuildignore. usethis::use_mit_license() sets all of this up. The automated check applies when License is MIT, BSD_2_clause or BSD_3_clause with + file LICENSE and a LICENSE (or LICENCE) file exists: it reports a file that holds the full license text, or that lacks YEAR or COPYRIGHT HOLDER. A missing LICENSE file is reported by pkg-license. Licenses such as GPL are not checked.',
    badExample: `# DESCRIPTION
# License: MIT + file LICENSE

# LICENSE
MIT License

Copyright (c) 2026 Ada Lovelace

Permission is hereby granted, free of charge, to any person obtaining a copy ...`,
    goodExample: `# DESCRIPTION
# License: MIT + file LICENSE

# LICENSE (the short stub)
YEAR: 2026
COPYRIGHT HOLDER: Ada Lovelace

# LICENSE.md (the full text, listed in .Rbuildignore as ^LICENSE\\.md$)`,
    tags: ['license', 'cran'],
    references: [
      'https://r-pkgs.org/license.html',
      'https://contributor.r-project.org/cran-cookbook/description_issues.html',
    ],
  },
  {
    id: 'pkg-testthat-runner',
    title: 'Add tests/testthat.R so R CMD check runs the tests',
    workflow: 'package',
    category: 'testing',
    severity: 'important',
    enforcement: 'automated',
    description: 'A package with tests/testthat/ needs tests/testthat.R that calls test_check()',
    details:
      'The test files in tests/testthat/ are run by R CMD check through tests/testthat.R, which calls test_check("<package>"). Without that file the tests exist but R CMD check never runs them, so a broken package passes the check. usethis::use_testthat(3) creates the folder and the file. The automated check applies when tests/testthat/ exists next to DESCRIPTION: it reports a missing tests/testthat.R, and a tests/testthat.R without a test_check( call (comments ignored). It does not read the tests themselves.',
    badExample: `mypkg/
  DESCRIPTION
  tests/
    testthat/
      test-hello.R
    # no tests/testthat.R`,
    goodExample: `mypkg/
  DESCRIPTION
  tests/
    testthat.R          # library(testthat); library(mypkg); test_check("mypkg")
    testthat/
      test-hello.R`,
    tags: ['testing', 'testthat'],
    references: ['https://r-pkgs.org/testing-basics.html'],
  },
  {
    id: 'pkg-authors-cre-email',
    title: 'Name one maintainer with an email, and at least one author',
    workflow: 'package',
    category: 'structure',
    severity: 'important',
    enforcement: 'automated',
    description: 'Authors@R needs exactly one person with role cre (with an email address) and one with role aut',
    details:
      'Every package needs at least one author (role "aut") and exactly one maintainer (role "cre"), and the maintainer must have an email address, because CRAN contacts the maintainer there. One person may have both roles: role = c("aut", "cre"). The automated check reads the person( calls in Authors@R (named arguments role and email) and reports no maintainer, more than one, a maintainer without an email, and no author. If Authors@R is absent and the older Maintainer field is used, that field must look like Name <name@example.org>. When Authors@R is built in another way (as.person(), a variable) the check stays silent rather than guess.',
    badExample: `Authors@R:
    person("Ada", "Lovelace", role = c("aut", "cre"))   # no email`,
    goodExample: `Authors@R:
    person("Ada", "Lovelace", email = "ada@example.org", role = c("aut", "cre"))`,
    tags: ['description', 'maintainer', 'cran'],
    references: [
      'https://r-pkgs.org/description.html',
      'https://cran.r-project.org/doc/manuals/r-release/R-exts.html',
    ],
  },
  {
    id: 'pkg-depends-packages',
    title: 'Use Imports, not Depends, for the packages you need',
    workflow: 'package',
    category: 'dependency',
    severity: 'important',
    enforcement: 'automated',
    description: 'List packages under Imports. Depends is for the R version, or for an extension package',
    details:
      'Depends attaches the listed packages to the search path whenever your package is loaded, which changes what users see and can mask their own functions. Imports loads the package only for your code. Use Depends only for the R version (R (>= 4.1)) or when your package extends another one and users need it attached, for example an extension of ggplot2. The automated check reports every Depends entry other than R. Extension packages are the legitimate exception, so read the message as a prompt to decide.',
    badExample: `Depends:
    R (>= 4.1),
    dplyr`,
    goodExample: `Depends:
    R (>= 4.1)
Imports:
    dplyr`,
    tags: ['dependencies', 'description'],
    references: [
      'https://r-pkgs.org/dependencies-mindset-background.html',
      'https://r-pkgs.org/description.html',
    ],
  },
  {
    id: 'pkg-rd-value',
    title: 'Describe the return value of every documented function',
    workflow: 'package',
    category: 'documentation',
    severity: 'important',
    enforcement: 'automated',
    description: 'Every Rd file for a function needs a \\value section (roxygen: @return or @returns)',
    details:
      'CRAN requires a \\value section in the documentation of every exported function, also for functions that return nothing: say that the function is called for its side effects. roxygen2 writes the section from @return or @returns. The automated check reads the .Rd files directly in man/ and reports each one that has no \\value section, except data documentation (\\docType{data}), package documentation (\\docType{package}) and internal topics (\\keyword{internal}). It checks the generated Rd files, so run devtools::document() first. A package without a committed man/ directory is not checked.',
    badExample: `#' Standard error of the mean
#'
#' @param x A numeric vector.
#' @export
se <- function(x) stats::sd(x) / sqrt(length(x))`,
    goodExample: `#' Standard error of the mean
#'
#' @param x A numeric vector.
#' @returns A single number.
#' @export
se <- function(x) stats::sd(x) / sqrt(length(x))

#' Print a greeting
#'
#' @returns No return value, called for its side effects.
#' @export
greet <- function() cat("hello\\n")`,
    tags: ['documentation', 'roxygen', 'cran'],
    references: [
      'https://contributor.r-project.org/cran-cookbook/docs_issues.html',
      'https://r-pkgs.org/man.html',
      'https://devguide.ropensci.org/pkg_building.html',
    ],
  },
  {
    id: 'pkg-testthat-in-suggests',
    title: 'Declare testthat, knitr and rmarkdown when you use them',
    workflow: 'package',
    category: 'dependency',
    severity: 'important',
    enforcement: 'automated',
    description: 'Tests need testthat in Suggests. Vignettes need knitr, rmarkdown and VignetteBuilder',
    details:
      'Tools that only the tests or the vignettes need belong in Suggests, and R CMD check fails when they are used but not declared. A package with tests/testthat/ needs testthat in Suggests (or Imports). A package with R Markdown vignettes in vignettes/ needs knitr and rmarkdown in Suggests and the field VignetteBuilder: knitr. usethis::use_testthat() and usethis::use_vignette() set these up. The automated check reports each missing declaration. Quarto vignettes are not checked.',
    badExample: `# DESCRIPTION has no testthat and no VignetteBuilder
mypkg/
  DESCRIPTION
  tests/testthat/test-hello.R
  vignettes/intro.Rmd`,
    goodExample: `# DESCRIPTION
Suggests:
    testthat (>= 3.0.0),
    knitr,
    rmarkdown
VignetteBuilder: knitr`,
    tags: ['testing', 'vignettes', 'dependencies'],
    references: [
      'https://r-pkgs.org/testing-basics.html',
      'https://r-pkgs.org/vignettes.html',
    ],
  },
  {
    id: 'pkg-namespace-generated',
    title: 'Let roxygen2 write NAMESPACE',
    workflow: 'package',
    category: 'structure',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Consider generating NAMESPACE with roxygen2 instead of editing it by hand',
    details:
      'When the code carries roxygen2 tags such as @export or @importFrom, NAMESPACE is an output of devtools::document(). A hand-edited file drifts from the tags and the next document() call overwrites or refuses it. roxygen2 starts the file it writes with the line "# Generated by roxygen2: do not edit by hand". The check applies when a file in R/ has a roxygen tag that affects NAMESPACE and reports a NAMESPACE whose first line is not that header. It is a heuristic about workflow, so the message starts with Consider.',
    badExample: `# NAMESPACE written by hand
export(hello)

# R/hello.R
#' @export
hello <- function() 1`,
    goodExample: `# NAMESPACE
# Generated by roxygen2: do not edit by hand
export(hello)

# R/hello.R
#' @export
hello <- function() 1`,
    tags: ['roxygen2', 'namespace'],
    references: ['https://roxygen2.r-lib.org/articles/namespace.html', 'https://r-pkgs.org/dependencies-in-practice.html'],
  },
  {
    id: 'pkg-testthat-edition',
    title: 'Use the testthat 3rd edition',
    workflow: 'package',
    category: 'testing',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Consider Config/testthat/edition: 3 in DESCRIPTION',
    details:
      'The third edition of testthat has clearer snapshot, condition and comparison behaviour and is what current documentation assumes. A package opts in with Config/testthat/edition: 3 in DESCRIPTION. The check applies when tests/testthat exists or testthat is a dependency, and reports a missing field or a value other than 3. A package that stays on the second edition on purpose can ignore it, so the message starts with Consider.',
    badExample: `Suggests:
    testthat (>= 3.0.0)`,
    goodExample: `Suggests:
    testthat (>= 3.0.0)
Config/testthat/edition: 3`,
    tags: ['testthat', 'description'],
    references: ['https://testthat.r-lib.org/articles/third-edition.html', 'https://r-pkgs.org/testing-basics.html'],
  },
  {
    id: 'pkg-news-md',
    title: 'Keep a NEWS.md with a heading per version',
    workflow: 'package',
    category: 'documentation',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Consider NEWS.md with "# package (development version)" or "# package x.y.z" at the top',
    details:
      'A NEWS.md tells users what changed. The R Packages book recommends one heading per version with the newest first, and a "(development version)" heading while the version has a development component such as .9000. The check reports a package with no NEWS.md, NEWS or NEWS.Rd, and a NEWS.md whose first level-1 heading does not name the development version or the current DESCRIPTION version. It is a heuristic about workflow, so the message starts with Consider.',
    badExample: `# NEWS.md
* fixed a bug`,
    goodExample: `# mypkg (development version)

* Fixed a bug in \`hello()\`.

# mypkg 0.1.0

* First release.`,
    tags: ['news', 'documentation'],
    references: ['https://r-pkgs.org/other-markdown.html', 'https://r-pkgs.org/lifecycle.html'],
  },
  {
    id: 'pkg-exact-version-pin',
    title: 'Require a minimum version, not an exact one',
    workflow: 'package',
    category: 'dependency',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Consider ">=" instead of "==" in Depends, Imports and LinkingTo',
    details:
      'A requirement such as dplyr (== 1.1.4) makes the package uninstallable for everyone who has any other version and conflicts with other packages that need a newer one. Packages declare the minimum version they need; applications pin exact versions with renv. The check reads the version requirements in Depends, Imports and LinkingTo and reports each that uses ==.',
    badExample: `Imports:
    dplyr (== 1.1.4)`,
    goodExample: `Imports:
    dplyr (>= 1.1.0)`,
    tags: ['description', 'dependencies'],
    references: ['https://r-pkgs.org/dependencies-in-practice.html', 'https://cran.r-project.org/doc/manuals/r-release/R-exts.html'],
  },
  {
    id: 'pkg-prefer-authors-r',
    title: 'Use Authors@R',
    workflow: 'package',
    category: 'documentation',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Consider Authors@R instead of the Author and Maintainer fields',
    details:
      'Authors@R records each person with roles (author, maintainer, contributor, funder) and lets R generate the Author and Maintainer fields. CRAN and rOpenSci ask for it. The check reports a DESCRIPTION that has Author or Maintainer and no Authors@R.',
    badExample: `Author: Jane Doe
Maintainer: Jane Doe <jane@example.org>`,
    goodExample: `Authors@R:
    person("Jane", "Doe", email = "jane@example.org", role = c("aut", "cre"))`,
    tags: ['description', 'authors'],
    references: ['https://r-pkgs.org/description.html', 'https://contributor.r-project.org/cran-cookbook/description_issues.html'],
  },
  {
    id: 'pkg-description-urls',
    title: 'Give DESCRIPTION a URL and BugReports',
    workflow: 'package',
    category: 'documentation',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Consider URL and BugReports fields, with a single URL in BugReports',
    details:
      'URL points users to the home of the package (repository or website) and BugReports to the issue tracker; CRAN shows both and R uses BugReports for bug.report(). The check reports a DESCRIPTION without either field and a BugReports value that holds more than one URL.',
    badExample: `Package: mypkg
Title: Utility Functions`,
    goodExample: `URL: https://github.com/me/mypkg
BugReports: https://github.com/me/mypkg/issues`,
    tags: ['description', 'urls'],
    references: ['https://r-pkgs.org/description.html', 'https://cran.r-project.org/doc/manuals/r-release/R-exts.html'],
  },
  {
    id: 'pkg-ci-workflow',
    title: 'Run R CMD check in continuous integration',
    workflow: 'package',
    category: 'testing',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Consider a CI workflow that runs R CMD check on every push',
    details:
      'R CMD check on one machine misses problems that appear on other systems or after a dependency update. The r-lib/actions examples provide a maintained workflow. The check looks in .github/workflows for check-r-package, rcmdcheck or R CMD check, flags r-lib/actions at @v1 and actions/checkout at @v1 or @v2, and stays silent for projects that use another CI system (GitLab, Travis, AppVeyor, Azure, CircleCI, Jenkins).',
    badExample: `# no .github/workflows directory`,
    goodExample: `# .github/workflows/R-CMD-check.yaml
- uses: actions/checkout@v4
- uses: r-lib/actions/setup-r@v2
- uses: r-lib/actions/check-r-package@v2`,
    tags: ['ci', 'github-actions'],
    references: ['https://github.com/r-lib/actions/tree/v2/examples', 'https://usethis.r-lib.org/reference/use_github_action.html'],
  },
  {
    id: 'pkg-vignette-metadata',
    title: 'Keep vignette metadata consistent',
    workflow: 'package',
    category: 'documentation',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Consider matching %\\VignetteIndexEntry and title, and setting %\\VignetteEngine',
    details:
      'R builds the vignette index from the %\\VignetteIndexEntry line, and %\\VignetteEngine tells R which engine renders the file. When the index entry differs from the title, the index and the page disagree. The check reads each .Rmd and .qmd file in vignettes/ and reports a missing index entry, a missing engine or an index entry that differs from the YAML title.',
    badExample: `---
title: "Getting started"
---

<!-- no %\\Vignette lines -->`,
    goodExample: `---
title: "Getting started"
vignette: >
  %\\VignetteIndexEntry{Getting started}
  %\\VignetteEngine{knitr::rmarkdown}
  %\\VignetteEncoding{UTF-8}
---`,
    tags: ['vignettes', 'documentation'],
    references: ['https://r-pkgs.org/vignettes.html'],
  },
  {
    id: 'pkg-citation-bibentry',
    title: 'Write inst/CITATION with bibentry()',
    workflow: 'package',
    category: 'documentation',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Consider bibentry() in inst/CITATION instead of citEntry() and personList()',
    details:
      'citEntry(), citHeader(), citFooter() and personList() are deprecated; bibentry() produces the same output in the supported way. The check reads inst/CITATION when it exists and reports use of the old functions or a file without bibentry().',
    badExample: `citEntry(entry = "Manual", title = "mypkg", author = personList(person("Jane", "Doe")))`,
    goodExample: `bibentry(bibtype = "Manual", title = "mypkg", author = person("Jane", "Doe"), year = "2026")`,
    tags: ['citation', 'documentation'],
    references: ['https://stat.ethz.ch/R-manual/R-devel/library/utils/html/bibentry.html', 'https://devguide.ropensci.org/pkg_building.html'],
  },
];

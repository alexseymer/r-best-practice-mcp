import { Practice } from '../../types/practice.js';

export const analysisPractices: Practice[] = [
  {
    id: 'analysis-structure',
    title:
      'Use a predictable directory structure',
    workflow: 'analysis',
    category: 'structure',
    severity: 'recommended',
    enforcement: 'automated',
    description:
      'Keep data, code and results in separate directories, for example data/, R/ and output/ (common alternatives are accepted)',
    details:
      'A predictable layout separates raw data, reusable code and generated results, so collaborators (and you in six months) know where everything lives. The sources do not prescribe one layout: Wilson et al. (2017) suggest doc/, data/, results/, src/ and bin/, and the targets manual recommends the structure of a research compendium or an R package, with R/ for functions. data/, R/ and output/ is therefore house convention. The check reports one finding for each of three roles that has no directory in the project root: data (data/ or data-raw/), code (R/, src/ or scripts/) and results (output/, outputs/ or results/). Names are matched exactly; it does not look inside the directories. Keep raw data read-only and write every generated file to the results directory.',
    badExample: `my-analysis/
  analysis.R
  data.csv
  plot1.png
  results_final_v2.csv`,
    goodExample: `my-analysis/
  README.md
  data/
    raw/
  R/
    clean_data.R
  scripts/
    01_run_analysis.R
  output/
    figures/`,
    tags: ['structure', 'organization'],
    references: [
      'https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1005510',
      'https://books.ropensci.org/targets/projects.html',
      'https://r4ds.hadley.nz/workflow-scripts.html',
    ],
  },
  {
    id: 'analysis-readme',
    title: 'Include README explaining analysis',
    workflow: 'analysis',
    category: 'documentation',
    severity: 'recommended',
    enforcement: 'automated',
    description:
      'Document what the analysis is, where the data came from and how to rerun it',
    details:
      'A README is the first thing a reader opens. Wilson et al. (2017) ask for the project title, a brief description and contact information, and for metadata written for humans. Stating the question, the data sources, how to rerun the analysis and what was found is house advice that goes beyond that. The check (part of the analysis project validation) passes when the project root contains a file named README.md, README.Rmd or README; it does not read the content, so the advice about what to include is not verified. Names are matched exactly, so readme.md does not count on case-sensitive file systems. Include the R version or a pointer to the renv lockfile so results can be reproduced.',
    badExample: `my-analysis/
  analysis.R
  data/
  # no README: nobody knows what question is answered
  # or which script to run first`,
    goodExample: `# Customer churn analysis

## Question
Which factors predict churn within 90 days?

## Data
data/raw/customers.csv (CRM export, 2024-03-01)

## How to run
1. renv::restore()
2. source("scripts/01_run_analysis.R")

## Findings
See output/report.html.`,
    tags: ['documentation', 'readme'],
    references: [
      'https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1005510',
      'https://book.the-turing-way.org/reproducible-research/rdm/rdm-storage.html',
    ],
  },
  {
    id: 'analysis-versioning',
    title: 'Put the analysis under version control',
    workflow: 'analysis',
    category: 'structure',
    severity: 'important',
    enforcement: 'automated',
    description:
      'Track code, a data provenance note and renv.lock under version control',
    details:
      'Version control records how code changed, lets you undo mistakes and makes it clear which commit produced a given result. The check looks for a .git entry (directory or file) in the project directory or any parent directory and reports when none is found; it does not verify what is committed or ignored. Use usethis::use_git(), then commit code, renv.lock and a note recording where each raw file came from (source, date, checksum). Raw data that never changes needs no version tracking (Wilson et al., 2017), but keep it backed up in more than one place.',
    badExample: `my-analysis/
  analysis.R
  analysis_v2.R
  analysis_v2_final.R
  results_final_FINAL.csv
  # no .git directory anywhere above this folder`,
    goodExample: `# in the R console, from the project root
usethis::use_git()

# then, in a shell
git add R/ scripts/ README.md renv.lock data/README.md
git commit -m "Add cleaning script and data provenance notes"

# .gitignore: regenerate large or generated files instead of committing them
output/
data/raw/*.parquet`,
    tags: ['versioning', 'reproducibility'],
    references: [
      'https://happygitwithr.com/',
      'https://usethis.r-lib.org/reference/use_git.html',
      'https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1005510',
    ],
  },
  {
    id: 'analysis-no-saved-workspace',
    title: 'Do not keep a saved workspace',
    workflow: 'analysis',
    category: 'structure',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Consider deleting .RData and .Rhistory from the project',
    details:
      'A saved .RData file is restored at startup and lets results depend on objects nobody can reproduce from the code. The tidyverse workflow guidance and usethis::use_blank_slate() recommend never saving or restoring the workspace. The check reports a .RData, .Rdata or .Rhistory file in the project root. It does not read .Rproj settings. It is a heuristic, so the message starts with Consider.',
    badExample: `my-analysis/
  .RData
  .Rhistory
  analysis.R`,
    goodExample: `my-analysis/
  analysis.R   # every object is rebuilt from code
  .gitignore   # lists .RData and .Rhistory`,
    tags: ['workspace', 'reproducibility'],
    references: ['https://usethis.r-lib.org/reference/use_blank_slate.html', 'https://www.tidyverse.org/blog/2017/12/workflow-vs-script/'],
  },
  {
    id: 'analysis-gitignore-session-files',
    title: 'Ignore R session files',
    workflow: 'analysis',
    category: 'structure',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Consider adding .Rhistory, .RData and .Rproj.user to .gitignore',
    details:
      'R and RStudio write .Rhistory, .RData and .Rproj.user into the project folder. They hold local state, are not part of the analysis and make diffs noisy; the community R.gitignore template lists them. The check applies when the project root has a .git folder or a .gitignore, and reports the names the root .gitignore does not ignore (comments, negation, wildcards and a trailing / are understood). A global gitignore or a parent repository is not read, so the message starts with Consider.',
    badExample: `# .gitignore
data/raw/`,
    goodExample: `# .gitignore
.Rhistory
.RData
.Rproj.user/`,
    tags: ['git', 'reproducibility'],
    references: ['https://raw.githubusercontent.com/github/gitignore/main/R.gitignore', 'https://usethis.r-lib.org/reference/git_vaccinate.html'],
  },
  {
    id: 'analysis-secrets-files-ignored',
    title: 'Ignore files that hold credentials',
    workflow: 'analysis',
    category: 'security',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Consider adding .httr-oauth, .Renviron and .Ruserdata to .gitignore',
    details:
      '.httr-oauth stores OAuth tokens, .Renviron usually holds API keys and .Ruserdata is per-user state. Committing them publishes credentials. The community R.gitignore template lists all three. The check applies when the project root has a .git folder or a .gitignore, and reports the first of the three that exists and is not ignored by the root .gitignore. Commit a .Renviron.example without values so collaborators know which variables to set.',
    badExample: `# .Renviron is in the project and in the repository
API_KEY=abc123`,
    goodExample: `# .gitignore
.Renviron
.httr-oauth
.Ruserdata`,
    tags: ['security', 'git'],
    references: ['https://raw.githubusercontent.com/github/gitignore/main/R.gitignore', 'https://httr.r-lib.org/articles/secrets.html'],
  },
];

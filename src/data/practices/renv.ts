import { Practice } from '../../types/practice.js';

export const renvPractices: Practice[] = [
  {
    id: 'renv-init',
    title: 'Initialize renv for reproducibility',
    workflow: 'renv',
    category: 'dependency',
    severity: 'important',
    enforcement: 'automated',
    description: 'Run renv::init() at project start',
    details:
      'renv::init() creates a private package library for the project, writes renv.lock and adds renv/activate.R plus a line in .Rprofile so that every R session starts with that library. Run it once at the start of the project. The automated check reports a project that has an renv.lock file but no renv/activate.R file, which usually means the lockfile was copied without the rest of the renv setup.',
    badExample: `my-project/
  renv.lock
  analysis.R
  # renv/ and .Rprofile are missing,
  # so R uses the global library`,
    goodExample: `# In the console, once per project
renv::init()

my-project/
  .Rprofile        # source("renv/activate.R")
  renv.lock
  renv/
    activate.R
    settings.json
  analysis.R`,
    tags: ['renv', 'initialization'],
    references: [
      'https://rstudio.github.io/renv/articles/renv.html',
      'https://rstudio.github.io/renv/reference/init.html',
    ],
  },
  {
    id: 'renv-lock',
    title: 'Track renv.lock in version control',
    workflow: 'renv',
    category: 'structure',
    severity: 'important',
    enforcement: 'automated',
    description: 'Commit renv.lock to git for reproducible environments',
    details:
      'The lockfile records the exact version and source of every package, so collaborators and servers can recreate the same environment. Commit renv.lock together with renv/activate.R, renv/settings.json and .Rprofile. renv::init() writes a .gitignore for you so that the private library is not committed; do not ignore the whole renv/ directory. The automated check only verifies that renv.lock exists in the project root; it does not inspect git or .gitignore. The severity depends on whether the project opted into renv: important when renv/ exists, recommended when there is no sign of renv.',
    badExample: `# .gitignore
renv.lock
renv/

# collaborators cannot reproduce the environment`,
    goodExample: `# renv/.gitignore (written by renv::init(); entries are relative to renv/)
library/
local/
cellar/
lock/
python/
sandbox/
staging/

# Commit the lockfile, the bootstrap script and .Rprofile
git add renv.lock renv/activate.R renv/settings.json .Rprofile
git commit -m "Update renv lockfile"`,
    tags: ['renv', 'vcs'],
    references: [
      'https://rstudio.github.io/renv/articles/collaborating.html',
      'https://rstudio.github.io/renv/articles/renv.html',
    ],
  },
  {
    id: 'renv-snapshot',
    title: 'Use renv::snapshot() to update dependencies',
    workflow: 'renv',
    category: 'structure',
    severity: 'important',
    enforcement: 'guidance',
    description:
      'Snapshot once the code works with new or updated packages',
    details:
      'renv::snapshot() records the packages in renv.lock. By default (type = "implicit") these are the packages your project code appears to use, as found by renv::dependencies(); type = "explicit" uses only the Depends and Imports of DESCRIPTION, and "all" records everything installed. Run it after you have confirmed that the code works with a new or updated package, and before you commit, so the lockfile does not lag behind the code. This is guidance only; the validator does not compare the lockfile against the installed library or your scripts.',
    badExample: `# Install a package but forget to record it
renv::install("dplyr")
# renv.lock does not list dplyr, so teammates
# get an error when they run the project`,
    goodExample: `renv::install("dplyr")
# use the package in your code, then record it
renv::status()
renv::snapshot()

# commit the changed lockfile
# git commit -am "Add dplyr"`,
    tags: ['renv', 'workflow'],
    references: ['https://rstudio.github.io/renv/reference/snapshot.html'],
  },
  {
    id: 'renv-restore',
    title: 'Use renv::restore() to initialize environment',
    workflow: 'renv',
    category: 'dependency',
    severity: 'important',
    enforcement: 'guidance',
    description: 'New users run renv::restore() to install exact versions',
    details:
      'After cloning a project, renv::restore() installs the exact package versions recorded in renv.lock into the project library. Document this step in the README and use the same command in continuous integration. This is guidance only; the validator cannot tell whether the library is in sync with the lockfile.',
    badExample: `# New collaborator installs whatever is latest
install.packages(c("dplyr", "ggplot2"))
# versions differ from the original analysis`,
    goodExample: `# After cloning the repository
# (renv bootstraps itself via .Rprofile)
renv::restore()

# Check that library and lockfile agree
renv::status()`,
    tags: ['renv', 'setup'],
    references: [
      'https://rstudio.github.io/renv/reference/restore.html',
      'https://rstudio.github.io/renv/articles/collaborating.html',
    ],
  },
  {
    id: 'renv-activate-profile',
    title: 'Load renv from .Rprofile',
    workflow: 'renv',
    category: 'dependency',
    severity: 'important',
    enforcement: 'automated',
    description: 'renv/activate.R must be sourced from .Rprofile so R starts the project library',
    details:
      'renv/activate.R only takes effect when the project .Rprofile sources it; renv::init() and renv::activate() write that line. Without it, a collaborator who opens the project uses their own library and renv::restore() has no effect on a normal session. The check reports a project that has renv/activate.R but no .Rprofile, or an .Rprofile without a source() call that names renv/activate.R. Comments are ignored. It does not run R.',
    badExample: `# renv/activate.R exists, but .Rprofile is missing or empty
# R starts with the user library, not the project library`,
    goodExample: `# .Rprofile
source("renv/activate.R")`,
    tags: ['renv', 'setup'],
    references: ['https://rstudio.github.io/renv/articles/collaborating.html', 'https://rstudio.github.io/renv/articles/renv.html'],
  },
  {
    id: 'renv-gitignore-overreach',
    title: 'Do not ignore the files renv needs',
    workflow: 'renv',
    category: 'dependency',
    severity: 'important',
    enforcement: 'automated',
    description: 'Consider committing renv.lock, renv/activate.R, renv/settings.json and .Rprofile',
    details:
      'Collaborators restore an environment from renv.lock and bootstrap renv through renv/activate.R and .Rprofile; renv/settings.json holds project settings. The renv documentation says to commit these and to ignore only the library folders, which renv does in renv/.gitignore. The check reads the root .gitignore (comments, negation with !, *, ?, **, a trailing / and a leading /) and reports when one of the four files exists and is ignored, directly or through an ignored parent directory. It is a heuristic that does not read nested or global ignore files, so the message starts with Consider.',
    badExample: `# .gitignore
renv/
renv.lock
.Rprofile`,
    goodExample: `# .gitignore (renv keeps its own renv/.gitignore for the library)
.Rproj.user
.Rhistory`,
    tags: ['renv', 'git'],
    references: ['https://rstudio.github.io/renv/articles/collaborating.html', 'https://rstudio.github.io/renv/articles/renv.html'],
  },
];

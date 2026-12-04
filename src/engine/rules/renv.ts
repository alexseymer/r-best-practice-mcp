import { RuleDef } from './types.js';
import { isDirectoryAt, pathExists } from './helpers.js';

export const renvRules: RuleDef[] = [
  {
    id: 'renv-lock',
    workflows: ['renv'],
    async run({ dirPath, fsys }) {
      if (await pathExists(fsys, `${dirPath}/renv.lock`)) return [];
      // Only a project that already has an renv/ folder has opted into renv; otherwise this is a suggestion.
      const optedIn = await isDirectoryAt(fsys, `${dirPath}/renv`);
      return [
        {
          id: 'renv-lock',
          severity: optedIn ? 'important' : 'recommended',
          category: 'structure',
          message: optedIn
            ? 'renv is set up but there is no renv.lock file'
            : 'Consider renv: there is no renv.lock file',
          suggestions: ['Run renv::init() to create renv.lock'],
        },
      ];
    },
  },
  {
    id: 'renv-init',
    workflows: ['renv'],
    async run({ dirPath, fsys }) {
      if (!(await pathExists(fsys, fsys.join(dirPath, 'renv.lock')))) return [];
      if (await pathExists(fsys, fsys.join(dirPath, 'renv', 'activate.R'))) return [];
      return [
        {
          id: 'renv-init',
          severity: 'important',
          category: 'dependency',
          message: 'renv.lock exists but renv is not initialized/activated in this project',
          suggestions: [
            'Run renv::init() to set up the project library and renv/activate.R',
            'Run renv::activate() if the lockfile came from another checkout, then renv::restore()',
          ],
          details: 'renv/activate.R is missing, so R will not load the project library on startup.',
        },
      ];
    },
  },
];

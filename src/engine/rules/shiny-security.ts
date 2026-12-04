/**
 * Shiny checks for security and for superseded APIs. They read the app source (app.R, ui.R, server.R, global.R and
 * R/*.R) and are heuristics: a pattern in the text is not proof of a vulnerability, so every finding is a
 * recommendation that starts with "Consider".
 */
import { RuleDef } from './types.js';
import { callArguments, findFiles, lineAt, maskRSource, pathExists, readText } from './helpers.js';
import { loadShinySources } from './shiny.js';

/** A variable or argument whose name ends in password, secret, token or api key, set to a string literal. */
const SECRET_ASSIGNMENT =
  /\b([A-Za-z0-9_.]*(?:password|passwd|pwd|secret|token|api_?key))\s*(?:<-|=(?!=))\s*(["'])((?:(?!\2).){4,})\2/gi;

/** Values that are placeholders, labels or the keyword itself rather than a credential. */
const PLACEHOLDER = /^(?:\W+|x+|\*+|changeme|change[-_ ]me|your[-_ ].*|<.*>|example.*|todo|none|null|na|password|secret|token|test)$/i;

const SQL_CALL = /\b(dbGetQuery|dbExecute|dbSendQuery|dbSendStatement|dbSendUpdate)\s*\(/g;
const STRING_BUILDER = /(?:^|[^\w.])(paste0?|sprintf|glue)\s*\(/g;
const EVAL_PARSE = /\beval\s*\(\s*parse\s*\(|\bparse\s*\(\s*text\s*=/g;
const SOURCE_CALL = /\b(source|sys\.source|render|quarto_render)\s*\(/g;
const USES_INPUT = /\binput\s*(?:\$|\[\[)/;
const CALL_MODULE = /(?:^|[^\w.$@])callModule\s*\(/;

/** True when the text, without its string literals, still contains a name: something other than constants is added. */
function hasVariablePart(args: string): boolean {
  const withoutStrings = args.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '').replace(/\b(?:sep|collapse)\s*=/g, '');
  return /[A-Za-z_.]/.test(withoutStrings);
}

export const shinySecurityRules: RuleDef[] = [
  {
    id: 'shiny-no-hardcoded-secrets',
    workflows: ['shiny'],
    async run({ dirPath, fsys }) {
      const sources = await loadShinySources(fsys, dirPath);
      for (const { file, code } of sources) {
        for (const m of code.matchAll(SECRET_ASSIGNMENT)) {
          const value = m[3];
          if (PLACEHOLDER.test(value) || /\s/.test(value)) continue;
          return [
            {
              id: 'shiny-no-hardcoded-secrets',
              severity: 'recommended',
              category: 'security',
              message: `Consider reading ${m[1]} from the environment: the app source sets it to a string literal`,
              file,
              line: lineAt(code, m.index),
              suggestions: [
                'Read secrets with Sys.getenv("NAME"), config::get() or keyring, and keep them out of the repository',
                'Put local values in .Renviron and add it to .gitignore',
              ],
            },
          ];
        }
      }

      // A .Renviron that is committed hands out whatever it holds.
      if (await pathExists(fsys, `${dirPath}/.Renviron`)) {
        const ignore = (await readText(fsys, `${dirPath}/.gitignore`)) ?? '';
        if (!/^\/?\.Renviron\s*$/m.test(ignore)) {
          return [
            {
              id: 'shiny-no-hardcoded-secrets',
              severity: 'recommended',
              category: 'security',
              message: 'Consider adding .Renviron to .gitignore: the project has a .Renviron that is not ignored',
              file: `${dirPath}/.Renviron`,
              suggestions: ['Add a line .Renviron to .gitignore and keep a .Renviron.example without values'],
            },
          ];
        }
      }
      return [];
    },
  },
  {
    id: 'shiny-sql-injection',
    workflows: ['shiny'],
    async run({ dirPath, fsys }) {
      for (const { file, code } of await loadShinySources(fsys, dirPath)) {
        for (const call of code.matchAll(SQL_CALL)) {
          const args = callArguments(code, call.index + call[0].length - 1);
          if (args === null) continue;
          for (const builder of args.matchAll(STRING_BUILDER)) {
            const open = builder.index + builder[0].length - 1;
            const inner = callArguments(args, open);
            if (inner === null) continue;
            // glue() puts the variable inside the template string: glue("... {input$id}").
            const interpolates = builder[1] === 'glue' && /\{[^{}]+\}/.test(inner);
            if (!hasVariablePart(inner) && !interpolates) continue;
            return [
              {
                id: 'shiny-sql-injection',
                severity: 'recommended',
                category: 'security',
                message: `Consider a parameterised query: ${call[1]}() is given a query built with ${builder[1]}()`,
                file,
                line: lineAt(code, call.index),
                suggestions: [
                  'Pass values as parameters: DBI::dbGetQuery(con, "SELECT * FROM t WHERE id = ?", params = list(id))',
                  'Or build the query with glue::glue_sql(), which quotes values',
                ],
              },
            ];
          }
        }
      }
      return [];
    },
  },
  {
    id: 'shiny-no-eval-input',
    workflows: ['shiny'],
    async run({ dirPath, fsys }) {
      for (const { file, code } of await loadShinySources(fsys, dirPath)) {
        for (const m of code.matchAll(EVAL_PARSE)) {
          const parseOpen = code.indexOf('(', m.index + m[0].indexOf('parse'));
          const args = callArguments(code, parseOpen);
          if (args === null || !USES_INPUT.test(args)) continue;
          return [
            {
              id: 'shiny-no-eval-input',
              severity: 'recommended',
              category: 'security',
              message: 'Consider not evaluating user input: parse() is given a value from input$',
              file,
              line: lineAt(code, m.index),
              suggestions: [
                'Map the input to a fixed set of allowed choices, for example with switch(), instead of running text as code',
                'If you must evaluate, validate against an allow-list first',
              ],
            },
          ];
        }
      }
      return [];
    },
  },
  {
    id: 'shiny-no-source-upload',
    workflows: ['shiny'],
    async run({ dirPath, fsys }) {
      for (const { file, code } of await loadShinySources(fsys, dirPath)) {
        for (const m of code.matchAll(SOURCE_CALL)) {
          const args = callArguments(code, m.index + m[0].length - 1);
          if (args === null || !/\$datapath\b/.test(args)) continue;
          return [
            {
              id: 'shiny-no-source-upload',
              severity: 'recommended',
              category: 'security',
              message: `Consider not running an uploaded file: ${m[1]}() is given the path of an uploaded file ($datapath)`,
              file,
              line: lineAt(code, m.index),
              suggestions: [
                'Read an uploaded file as data (read.csv(), readRDS() of trusted formats) instead of running it as code',
                'Never source() or render a file a user can choose',
              ],
            },
          ];
        }
      }
      return [];
    },
  },
  {
    id: 'shiny-module-server',
    workflows: ['shiny'],
    async run({ dirPath, fsys }) {
      for (const { file, code } of await loadShinySources(fsys, dirPath)) {
        const m = CALL_MODULE.exec(code);
        if (!m) continue;
        return [
          {
            id: 'shiny-module-server',
            severity: 'recommended',
            category: 'structure',
            message: 'Consider moduleServer(): callModule() is superseded (recommended since Shiny 1.5.0)',
            file,
            line: lineAt(code, m.index + m[0].indexOf('callModule')),
            suggestions: [
              'Write the module server as function(id) { moduleServer(id, function(input, output, session) { ... }) }',
              'moduleServer() also lets you test a module with testServer()',
            ],
          },
        ];
      }
      return [];
    },
  },
  {
    id: 'shinytest-superseded-load-app-env',
    workflows: ['shinytest', 'shiny'],
    async run({ dirPath, fsys }) {
      const files = await findFiles(fsys, fsys.join(dirPath, 'tests'), /\.[Rr]$/);
      for (const file of files) {
        const text = await readText(fsys, file);
        if (text === null) continue;
        const code = maskRSource(text, true);
        const m = /(?:^|[^\w.$@])load_app_env\s*\(/.exec(code);
        if (!m) continue;
        return [
          {
            id: 'shinytest-superseded-load-app-env',
            severity: 'recommended',
            category: 'testing',
            message: 'Consider load_app_support(): load_app_env() is superseded',
            file,
            line: lineAt(code, m.index + m[0].indexOf('load_app_env')),
            suggestions: ['Use shinytest2::load_app_support() (or local_app_support() / with_app_support())'],
          },
        ];
      }
      return [];
    },
  },
];

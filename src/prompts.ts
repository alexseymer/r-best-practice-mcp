/**
 * Guided project creation. Each prompt tells the client's assistant which questions to ask the
 * user and how to call create_project with the answers. The assistant writes the returned files.
 */
import type { Prompt, GetPromptResult } from '@modelcontextprotocol/sdk/types.js';

interface GuidedPrompt {
  name: string;
  description: string;
  /** Project type passed to create_project; `format` picks it when given. */
  type: string;
  label: string;
  arguments?: Prompt['arguments'];
}

const GUIDED_PROMPTS: GuidedPrompt[] = [
  {
    name: 'new-r-package',
    description: 'Create a new R package with the standard structure (DESCRIPTION, tests, documentation)',
    type: 'package',
    label: 'R package',
  },
  {
    name: 'new-shiny-app',
    description: 'Create a new Shiny app with a modular structure',
    type: 'shiny',
    label: 'Shiny app',
  },
  {
    name: 'new-quarto-project',
    description: 'Create a new Quarto or R Markdown document project',
    type: 'quarto',
    label: 'Quarto or R Markdown project',
    arguments: [
      {
        name: 'format',
        description: 'quarto (default) or rmarkdown',
        required: false,
      },
    ],
  },
  {
    name: 'new-data-analysis',
    description: 'Create a new data analysis project with a folder structure and renv',
    type: 'analysis',
    label: 'data analysis project',
  },
];

export const PROMPTS: Prompt[] = GUIDED_PROMPTS.map(({ name, description, arguments: args }) => ({
  name,
  description,
  arguments: args,
}));

export function getPrompt(name: string, args: Record<string, string> = {}): GetPromptResult | undefined {
  const guided = GUIDED_PROMPTS.find((p) => p.name === name);
  if (!guided) return undefined;

  const type = guided.name === 'new-quarto-project' && args.format === 'rmarkdown' ? 'rmarkdown' : guided.type;

  const text = [
    `Create a new ${guided.label}.`,
    '',
    '1. Ask the user for the project name. For a package, letters, digits and dots are allowed, and the name starts with a letter.',
    '2. Ask for the author name and, optionally, the e-mail address.',
    `3. Call the create_project tool with type="${type}" and the answers.`,
    '4. If the response has the code NEEDS_INPUT, ask the questions it names and call the tool again.',
    '5. Write each returned file relative to the target folder. Ask for the target folder if it is not clear. Create only the files that were returned.',
    '6. Do not overwrite existing files without asking the user first.',
    '7. At the end, summarize what was created and name the next step.',
  ].join('\n');

  return {
    description: guided.description,
    messages: [{ role: 'user', content: { type: 'text', text } }],
  };
}

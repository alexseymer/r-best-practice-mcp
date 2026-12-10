# R Best Practices MCP Server

An [MCP](https://modelcontextprotocol.io) server for R projects. Your AI assistant can use it to check a project against
R best practices, explain each practice, and create a standard project with you, step by step.

It works with Claude Code, Cursor and other MCP clients over stdio, or as a hosted server over HTTP. A small web page
shows an overview, the practices, the system status and the setup for each client. There is no REST API for the tools and no
command-line tool: the server and the assistant are the whole product.

## What it gives your assistant

| Kind | Name | What it does |
| --- | --- | --- |
| Tool | `check_project` | Detects the project type (or uses the one you give) and returns the findings, with severity and suggestions. |
| Tool | `get_practice` | Explains one practice: why it matters, what is checked, good and bad examples, references. |
| Tool | `create_project` | Returns the files of a standard project. The assistant writes them into your folder. |
| Prompt | `neues-r-paket` | Guides you through a new R package. |
| Prompt | `neue-shiny-app` | Guides you through a new Shiny app. |
| Prompt | `neues-quarto-projekt` | Guides you through a Quarto or R Markdown project (`format` argument: `quarto` or `rmarkdown`). |
| Prompt | `neue-datenanalyse` | Guides you through a data analysis project with `renv`. |
| Resource | `practice://<id>` | One practice as Markdown. |
| Resource | `practices://all` | An index of all practices, grouped by project type. |

The knowledge base holds 113 practices for 12 project types. 102 are checked automatically, 11 are guidance only.

## Live

The server is hosted at **[r-best-practice-mcp.onrender.com](https://r-best-practice-mcp.onrender.com)**. The page shows the
practices, the system status and the setup for each client. Connect your client to the MCP endpoint:

```bash
claude mcp add --transport http r-practices https://r-best-practice-mcp.onrender.com/mcp
```

The hosted server has `check_files` (files sent as text) instead of `check_project`, and it keeps no data. On a free Render
plan the first request after a quiet period can take about a minute.

## Install

The server is not published to npm or Docker Hub yet. Install it straight from GitHub.

### Claude Code

```bash
claude mcp add --scope user r-practices -- npm exec --yes --package=github:alexseymer/r-best-practice-mcp -- r-best-practices-mcp
```

Or add it to a project's `.mcp.json`:

```json
{
  "mcpServers": {
    "r-practices": {
      "command": "npm",
      "args": ["exec", "--yes", "--package=github:alexseymer/r-best-practice-mcp", "--", "r-best-practices-mcp"]
    }
  }
}
```

### Cursor

Add the same entry to `~/.cursor/mcp.json` (all projects) or `.cursor/mcp.json` (one project).

### Docker

```bash
docker build -t r-practices https://github.com/alexseymer/r-best-practice-mcp.git
```

Then use `docker run -i --rm r-practices` as the command in your client's MCP configuration.

### Updating

`npm exec` caches the package. To get a newer version, pin a commit (`github:alexseymer/r-best-practice-mcp#<sha>`) or
clear the npm cache.

## Host it yourself

The same image can run as a hosted server over HTTP, with an information page (practices, system status, setup for each
client). Clients then connect with a URL instead of starting the server themselves. See [HOSTING.md](HOSTING.md).

## Using it

- Ask "check this project" with the absolute path of the project folder. The assistant calls `check_project`.
- Ask "explain `pkg-readme`". The assistant calls `get_practice`, or reads `practice://pkg-readme`.
- Run a prompt, for example `/mcp__r-practices__neues-r-paket` in Claude Code. The assistant asks for the project
  name, the author and an optional e-mail address, then writes the files into the folder you name.

The server never writes files itself. `create_project` only returns the file list, and the prompts tell the assistant to ask before it replaces an existing file.

## Development

Requires Node.js 20 or newer.

```bash
npm install      # also builds the server (prepare script)
npm run build    # compile to dist/
npm test         # unit and regression tests
npm run lint
```

Start the server by hand for a quick check:

```bash
printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"t","version":"0"}}}' \
  | node dist/index.js
```

The architecture, the rules for adding practices and templates, and the product specification are in
[SPEC.md](SPEC.md) and [CLAUDE.md](CLAUDE.md).

## Contributing

Contributions are welcome in two forms: **code** (engine, tools, templates, docs) and **best practices**
(the knowledge base that the server checks and explains). Small pull requests with one concern each are
easiest to review. Read [CLAUDE.md](CLAUDE.md) before a larger change, and [CONTRIBUTING.md](CONTRIBUTING.md)
for setup and style notes.

### Code

1. Fork the repository and create a branch from `main`.
2. Keep the change inside the product scope in [SPEC.md](SPEC.md) (§1 and §7): detect, check, explain and
   create. The server does not run R, fix projects, or store them.
3. Add or update tests under `tests/`. Run `npm test`, `npm run lint` and `npx tsc --noEmit` before you open
   a pull request.
4. Open a PR with a short summary of *why* the change is needed. CI must be green before merge.

Useful entry points: tools and schemas in `src/tools/`, rules in `src/engine/rules/`, templates in
`src/engine/templates/`, the hosted page in `src/web/`.

### Best practices

Practices live as plain data in `src/data/practices/<workflow>.ts` (one object per practice). Before you add
or change one, skim the [R best practices dossier](docs/r-best-practices-dossier.md).

A practice needs at least:

```typescript
{
  id: 'pkg-example',                 // unique, lowercase-hyphen
  title: 'Practice Title',
  workflow: 'package',               // one of the 12 workflows
  category: 'documentation',
  severity: 'important',             // critical | important | recommended | info
  enforcement: 'guidance',           // use 'automated' only together with a rule of the same id
  description: 'Short summary.',
  details: 'Why it matters and, for automated practices, what the check looks at.',
  badExample: '...',
  goodExample: '...',
  references: ['https://r-pkgs.org/'], // at least one verified https URL
  tags: ['example'],
}
```

- New community contributions should use `enforcement: 'guidance'`. An automated check needs a matching
  `RuleDef` in `src/engine/rules/` and tests in `tests/unit/rules/` — usually a follow-up by a maintainer.
- `tests/unit/practice-content.test.ts` enforces details, distinct examples and https references.
- Prefer improving an existing practice over adding a near-duplicate. Keep the id stable once published.

Open a PR that changes only the practice data when you can; mix in rule or template code only when the
automated check is part of the same change.

## License

MIT. See [LICENSE](LICENSE).

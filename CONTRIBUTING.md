# Contributing to R Best Practices MCP Server

Thank you for your interest in contributing! This file covers the workflow. The architecture and the step-by-step
guides for practices, rules and templates are in [CLAUDE.md](CLAUDE.md); what the product does and its scope are in
[SPEC.md](SPEC.md). Where this file and [CLAUDE.md](CLAUDE.md) disagree, CLAUDE.md wins.

## Code of Conduct

Be respectful and constructive in all interactions. We welcome contributors from all backgrounds and experience levels.

## How we work

Small, focused, cooperating programs, and open, iterative development: small pull requests with one concern each,
merged when CI is green. Read [Principles](CLAUDE.md#principles) before a larger change, and keep the change inside
the scope in [SPEC.md](SPEC.md) §1 and §7.

## Getting started

Requires Node.js 20 or newer, Git, and some familiarity with TypeScript and Jest.

```bash
# Fork and clone the repository
git clone https://github.com/YOUR-USERNAME/r-best-practice-mcp.git
cd r-best-practice-mcp

npm install                       # also builds dist/ (prepare script)
git checkout -b your-change main  # branch from main
```

## Making changes

### Code style

- TypeScript strict mode. `npx tsc --noEmit` and `npm run lint` must pass.
- camelCase for variables and functions, PascalCase for types and classes.
- One responsibility per function. Prefer `async`/`await` over `.then()`.
- Comment only non-obvious logic.
- Logs go to stderr. Stdout is reserved for the MCP protocol.

The modules and their responsibilities are listed under [Architecture](CLAUDE.md#architecture).

### Adding a best practice

Practices are plain data in `src/data/practices/<workflow>.ts`. Read the
[R best practices dossier](docs/r-best-practices-dossier.md) first, then follow
[Adding a best practice](CLAUDE.md#adding-a-best-practice). The required fields are also shown in the README under
[Contributing](README.md#contributing).

- New practices use `enforcement: 'guidance'`. An automated check needs a matching rule and tests (often a separate
  follow-up).
- `tests/unit/practice-content.test.ts` requires `details`, distinct good and bad examples and at least one `https`
  reference. Run it with `npm test -- practice-content`.
- Prefer a focused pull request: practice data alone when possible.

### Adding a rule (automated check)

One rule is one `RuleDef` in `src/engine/rules/<workflow>.ts`, with the same id as its practice and tests in
`tests/unit/rules/<workflow>.test.ts`. See [Adding a rule](CLAUDE.md#adding-a-rule-automated-check).

### Adding a project template

One generator per project type in `src/engine/templates/<workflow>.ts`, called from the switch in
`src/engine/template-generator.ts`. See [Adding a project template](CLAUDE.md#adding-a-project-template).

### Adding or changing an MCP tool

The server has three tools on purpose. A new tool needs a change in [SPEC.md](SPEC.md) first. Tool names,
descriptions and input schemas are defined in `src/tools/schemas.ts`; the calls are handled in `src/server.ts`.
Document the change in [README.md](README.md).

## Testing

All new code needs tests. Fixtures are in `tests/fixtures/`, including example projects under
`tests/fixtures/examples/`. See [Testing](CLAUDE.md#testing).

```bash
npm test                          # all tests with coverage
npm run test:watch                # watch mode
npm test -- mcp-surface           # one file, by name
```

- Name tests clearly, for example `should validate R package structure`.
- Test the normal case and the error cases: missing files, invalid input, edge cases.
- Aim for 90% coverage or more for new code. `npm test` prints the coverage report.

## Commit messages

The subject is in the imperative and describes the change, for example `Add a rule for missing NEWS.md`. The body
explains why. See [Commit and pull request conventions](CLAUDE.md#commit-and-pull-request-conventions).

## Submitting changes

Before you open a pull request:

```bash
npm test
npm run lint
npx tsc --noEmit
```

Then push the branch to your fork and open a pull request against `main`. Fill in the
[pull request template](.github/pull_request_template.md). Keep one concern per pull request and update the
documentation where a user will look for it. The pull request is merged when CI is green.

## Bug reports and feature requests

Use the [GitHub issues](https://github.com/alexseymer/r-best-practice-mcp/issues) and the issue templates in
[.github/ISSUE_TEMPLATE](.github/ISSUE_TEMPLATE). For a bug, include the steps to reproduce, expected and actual
behavior, your environment (Node version, OS) and any error messages. For a feature, describe the use case, a
proposed solution and the alternatives you considered. Questions are welcome as issues too.

Security problems: see [SECURITY.md](SECURITY.md).

## Development tips

```bash
npm run build && node --inspect-brk dist/index.js   # attach a debugger to the stdio server
time npm test -- mcp-surface                       # time one test file
```

## Questions and further reading

- Architecture and conventions: [CLAUDE.md](CLAUDE.md)
- Product and scope: [SPEC.md](SPEC.md)
- Hosted mode: [HOSTING.md](HOSTING.md)
- Release steps: [PUBLISH.md](PUBLISH.md)
- Questions: [GitHub issues](https://github.com/alexseymer/r-best-practice-mcp/issues)

Thank you for contributing to better R development practices!

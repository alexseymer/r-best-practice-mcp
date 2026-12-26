# Handoff: status of the project

Whoever finishes a piece of work updates this file: what is done, what is open, the next step. Every statement names
its source. As of 2026-12-26, based on the last fetch of `origin`.

## Status (Stand)

- Version 0.9.0 is not released. `package.json` says `0.9.0`, the CHANGELOG heading says "not released yet", and the
  only tag is `v0.8.5-legacy` (`git tag`). Sources: [CHANGELOG.md](../CHANGELOG.md), [SPEC.md](../SPEC.md) §8 "Open questions", item 3.
- The product is an MCP server only: three tools, four guided prompts, practices as resources, and a hosted HTTP mode
  with an information page. Sources: [SPEC.md](../SPEC.md) §3, [CLAUDE.md](../CLAUDE.md).
- npm and Docker Hub: not published yet. Source: [SPEC.md](../SPEC.md) §6, [PUBLISH.md](../PUBLISH.md).
- `main` is at `d30135f`: optional PostHog analytics on the information page and a privacy notice are merged with
  #96, on top of the npm audit fix (#97, `1c9bba3`). Source: `git log --oneline -3 main`.
- On `d30135f` plus the CONTRIBUTING.md change, `npm test` passes 47 suites with 1679 tests, and `npx tsc --noEmit`
  and `npm run lint` pass (run on 2026-12-26).
- CONTRIBUTING.md (OFF-007) matches the current workflow: branch from `main`, commit subjects in the imperative, rules
  in `src/engine/rules/`, templates in `src/engine/templates/`, tools in `src/tools/schemas.ts`, no coverage
  threshold, issues instead of Discussions, checks `npm test`, `npm run lint`, `npx tsc --noEmit`. Detailed steps are
  linked to [CLAUDE.md](../CLAUDE.md). Source: [CONTRIBUTING.md](../CONTRIBUTING.md), branch
  `office/2026-12-26-contributing`.

## Open (Offen)

- Release date of 0.9.0: [SPEC.md](../SPEC.md) §8 "Open questions", item 3. See [PUBLISH.md](../PUBLISH.md) for the steps.
- Which project type `create_project` adds next: [SPEC.md](../SPEC.md) §8 "Open questions", item 1.
- Filter for the practice list as a tool, or the resource index only: [SPEC.md](../SPEC.md) §8 "Open questions", item 2.
- Candidate practices not yet added (Tiers A to C): [dossier](r-best-practices-dossier.md), section "Ranked candidate
  list".

## Next step (Nächster Schritt)

Open, user decides.

## Check command (Prüfbefehl)

```bash
npm ci          # or npm install; the prepare script builds dist/
npm test        # all tests with coverage
npm run lint
npx tsc --noEmit
```

## References (Verweise)

- [SPEC.md](../SPEC.md): what the product does, scope, open questions.
- [CLAUDE.md](../CLAUDE.md): development guide, architecture, conventions.
- [CHANGELOG.md](../CHANGELOG.md), [PUBLISH.md](../PUBLISH.md), [HOSTING.md](../HOSTING.md),
  [CONTRIBUTING.md](../CONTRIBUTING.md).
- [R best practices dossier](r-best-practices-dossier.md).

# Handoff: status of the project

Whoever finishes a piece of work updates this file: what is done, what is open, the next step. Every statement names
its source. As of 2026-12-26, based on the last fetch of `origin`.

## Status (Stand)

- Version 0.9.0 is not released. `package.json` says `0.9.0`, the CHANGELOG heading says "not released yet", and the
  only tag is `v0.8.5-legacy` (`git tag`). Sources: [CHANGELOG.md](../CHANGELOG.md), [SPEC.md](../SPEC.md) §8 "Open questions", item 3.
- The product is an MCP server only: three tools, four guided prompts, practices as resources, and a hosted HTTP mode
  with an information page. Sources: [SPEC.md](../SPEC.md) §3, [CLAUDE.md](../CLAUDE.md).
- npm and Docker Hub: not published yet. Source: [SPEC.md](../SPEC.md) §6, [PUBLISH.md](../PUBLISH.md).
- `origin/main` is at `1c9bba3` (npm audit fix, #97). The local `main` is one commit behind, at `399ecb9` (link
  previews, #95). Source: `git log main..origin/main`.
- The branch `claude/fix-npm-audit` (`a26927f`) has the same tree as `1c9bba3`, so it is merged as a squash.
  Source: `git diff a26927f 1c9bba3` (empty).
- The branch `claude/posthog-analytics` is **not in main**. It adds three commits on top of `399ecb9`:
  `6ecc3d6` (optional PostHog analytics on the information page), `3bf8bcd` (privacy notice) and `1b8b441` (limit
  analytics to page views and two events). Source: `git log main..claude/posthog-analytics`,
  [CHANGELOG.md](../CHANGELOG.md) "Added".
- On 2026-12-26 `origin/main` (`1c9bba3`, audit fix) was merged into the PostHog work, without a rebase, because the
  branch is already on GitHub. The merge had no conflicts. `package.json` and `package-lock.json` now equal
  `origin/main`, and the three PostHog commits are unchanged. `npm audit`: 17 vulnerabilities before the merge
  (6 moderate, 9 high, 2 critical), 0 after. Source: `git merge-base --is-ancestor origin/main HEAD`,
  `git diff origin/main HEAD -- package.json package-lock.json` (empty), `npm audit`.
- After the merge, `npm test` passes 47 suites with 1679 tests, and `npx tsc --noEmit` and `npm run lint` pass (run on
  2026-12-26).

## Open (Offen)

- Pull request for `claude/posthog-analytics` into main: open, the user opens it. The audit fix is merged in already.
- CONTRIBUTING.md (OFF-007): after the pull request.
- Release date of 0.9.0: [SPEC.md](../SPEC.md) §8 "Open questions", item 3. See [PUBLISH.md](../PUBLISH.md) for the steps.
- Which project type `create_project` adds next: [SPEC.md](../SPEC.md) §8 "Open questions", item 1.
- Filter for the practice list as a tool, or the resource index only: [SPEC.md](../SPEC.md) §8 "Open questions", item 2.
- Candidate practices not yet added (Tiers A to C): [dossier](r-best-practices-dossier.md), section "Ranked candidate
  list".

## Next step (Nächster Schritt)

The user opens the pull request for `claude/posthog-analytics` into main. After that comes OFF-007 (CONTRIBUTING.md).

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

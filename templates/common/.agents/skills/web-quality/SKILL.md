---
name: web-quality
description: Run or repair the declared quality gates, React Doctor findings, and dependency upgrades. Use for web validation and maintenance.
---

# Web Quality

Read package.json and the lockfile, then use that package manager. Run the declared check script, followed by doctor and build. The check script already includes lint, formatting, type generation, typecheck, and Knip; do not rerun those constituents without a new failure or change.

For Bun 1.5 projects, keep framework type generation before `bun check --no-script`. Preserve every project config and use the compiler when a package needs declarations or emitted JavaScript. Use `bun lint --no-script --type-aware --deny-warnings` and `bun fmt --no-script --check` with the project scopes. Preserve compatibility configs when removing standalone tools. The package-level `check` script can run more than the built-in checker.

For unit tests, check discovery, setup, isolation and coverage before switching runners. Bun can run Vitest imports with jsdom and `bun-types/vitest`. Keep real browser tests in their browser runner. Preserve npm and Node compatibility when the project supports them.

For React Doctor, use the local doctor script, inspect findings, fix causes, and rerun affected checks. Avoid broad ignore lists or changes made solely to inflate a score. Add tests for meaningful behavior or regressions; avoid tests mirroring implementation.

Use current package docs when upgrading dependencies. React DOM and React server protocol packages must match React. For vinext, run check:compat after upgrades. Run audit independently and distinguish existing advisories from introduced ones. Report exit codes and validation limits honestly.

Adapted from wf-web-check-quality and react-doctor in the personal fleet and quality gates in the work fleet.

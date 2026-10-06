---
mode: "agent"
description: "Scaffold a KCC Playwright test by category (sanity, integration, formulas, e2e) using the integrated suite's POM and environment rules"
---

Create or update a Playwright test for this repository.

## Inputs
- Category: `sanity`, `integration`, `formulas`, or `e2e`
- Test goal: one sentence
- Target page/workflow: page object name or flow name
- Environment sensitivity: `preprod-only` or `production-safe`

## Required behavior
1. Read [README.md](../../kcc-sanity/README.md), [requirements.md](../../kcc-sanity/requirements.md), and [design.md](../../kcc-sanity/design.md) before coding.
2. Place files in the documented structure under `kcc-sanity/e2e/`.
3. Keep selectors in page objects, not in spec files.
4. Keep test input data in `kcc-sanity/test-data/` files, maintained individually per workflow/environment.
5. Use explicit waits for API/network expectations.
6. Add assertions for outcome and failure clarity.
7. Respect production read-only rules.
8. Run the smallest relevant test command and report result.

## Output format
- Files changed
- Why each change was needed
- Test command executed
- Result summary
- Follow-up TODOs (if any)

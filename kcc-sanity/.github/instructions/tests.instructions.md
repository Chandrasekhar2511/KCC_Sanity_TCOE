---
applyTo: "e2e/**/*.ts"
---

# Test File Conventions

Use these rules when creating or editing Playwright test code under `e2e/**/*.ts`.

## Source Of Truth
- Follow requirements in [requirements.md](../../requirements.md).
- Follow architecture and file layout in [design.md](../../design.md).
- Use command names from [README.md](../../README.md).

## Structure Rules
- Keep selectors in page object files only.
- Keep spec files focused on business flow and assertions.
- Reuse fixtures/helpers instead of duplicating setup logic.
- Keep test input data in root-level `test-data/` files, not inline in specs.
- Maintain test data in individual files per workflow/environment (example: `test-data/env2/login.test-data.ts`).
- Prefer explicit waits for API/network behavior; avoid hardcoded sleeps.

## Environment And Safety
- Honor `TEST_ENV=preprod|production` behavior.
- In production mode, avoid any test that creates/modifies data.
- Keep credentials in environment variables only.

## Assertions And Reliability
- Add clear assertions for user-visible outcomes.
- For calculations, validate with tolerance where required.
- On flaky behavior, prefer stable locators and deterministic waits before retries.

## Change Hygiene
- Make minimal targeted edits.
- Preserve naming and folder conventions already used in the suite.
- If docs and code differ, document the mismatch in your PR/summary.

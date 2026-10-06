---
name: debug-playwright
description: "Use when integrated KCC Playwright tests fail, are flaky, timeout, or have selector/network issues; triage with traces, reports, and targeted reruns"
user-invocable: true
---

# Debug Playwright Failures

## Purpose
Use this workflow to quickly identify the root cause of failing or flaky Playwright tests.

## Read First
- [README.md](../../../kcc-sanity/README.md)
- [requirements.md](../../../kcc-sanity/requirements.md)
- [design.md](../../../kcc-sanity/design.md)
- [tasks.md](../../../kcc-sanity/tasks.md)

## Triage Workflow
1. Reproduce the failure with the smallest scope possible.
2. Re-run with trace enabled.
3. Inspect HTML report and artifacts.
4. Classify failure type: selector, timing/wait, API/network, test data, environment config.
5. Apply minimal fix in the correct layer (page object, fixture, helper, or spec).
6. Re-run focused test, then related category suite.

## Commands
```bash
# Run a single spec or grep target
npm run kcc:e2e -- e2e/specs/<category>/<file>.spec.ts
npm run kcc:e2e -- --grep "<test name>"

# Enable traces during reproduction
npm --prefix kcc-sanity exec playwright test --trace on e2e/specs/<category>/<file>.spec.ts

# Open reports and traces
npm run kcc:e2e:report
npm --prefix kcc-sanity exec playwright show-trace <path-to-trace.zip>
```

## Classification Hints
- Selector issue: element not found/visible; fix locator in page object.
- Timing issue: intermittent timeout; add deterministic wait condition.
- API issue: response mismatch/timeout; verify explicit response waits and mocks.
- Data issue: invalid assumptions in fixtures/test data.
- Env issue: incorrect `TEST_ENV`, credentials, or production restrictions.

## Guardrails
- Do not add hardcoded delays unless no deterministic signal exists.
- Do not move selectors into specs.
- Do not hardcode credentials or workflow inputs in specs; store them in `kcc-sanity/test-data/` files.
- Maintain test data in individual files by workflow/environment (example: `kcc-sanity/test-data/env2/login.test-data.ts`).
- Do not bypass production safety rules.
- Prefer focused reruns to keep feedback fast.

## Done Criteria
- Failing test reproduced.
- Root cause identified and fixed with minimal patch.
- Focused and related-suite reruns pass.
- Summary includes root cause, fix, and command evidence.

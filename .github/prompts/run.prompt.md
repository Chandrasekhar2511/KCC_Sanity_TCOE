---
mode: "agent"
description: "Run the integrated KCC ENV2 Salesforce-to-KCC workflow from one chat command"
---

Run the repository's ENV2 integration workflow now.

## Required behavior
1. Confirm `TEST_USERNAME`, `TEST_PASSWORD`, and `AUTH_SECRET` are available from `kcc-sanity/.env.test`, `kcc-sanity/.env`, or the process environment. Report only `SET` or `MISSING`; never print secret values.
2. If a required variable is missing, stop and tell the user which variable to configure.
3. Execute exactly one live run with `npm run kcc:e2e:integration` from the repository root.
4. Do not silently retry the complete command because each run creates a Salesforce opportunity.
5. Report:
   - the opportunity name created by `salesforce.spec.ts`, when available;
   - whether Salesforce creation passed;
   - whether KCC sync, search, and subsequent validations passed;
   - the exact failing step and artifact paths if the run failed.
6. Do not modify test code unless the user separately asks to diagnose or fix a failure.
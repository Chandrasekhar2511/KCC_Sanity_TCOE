# ENV2 Tests - Pre-production 2

**URL:** https://pre-konecarecontract2.kone.com/

## Overview

All tests in this directory are **ENV2-specific**. They are:
- ✅ Completely independent from ENV1 tests
- ✅ Using ENV2-specific page objects (`../../pages/env2/`)
- ✅ Testing ENV2 application behavior
- ✅ Not shared with ENV1

## Important Note

**ENV1 and ENV2 are ENTIRELY SEPARATE SYSTEMS.** They may share similar business logic, but:
- Different infrastructure
- Different data
- Different page structures
- No code sharing allowed

## Running ENV2 Tests

```bash
# Run all ENV2 tests
$env:TARGET_ENV='env2' ; npm run e2e

# Run ENV2 sanity tests only
$env:TARGET_ENV='env2' ; npm run e2e:sanity

# Create a Salesforce opportunity, then login to KCC and validate it
npm run e2e:integration

# Run ENV2 formula tests
$env:TARGET_ENV='env2' ; npm run e2e:formulas

# Run ENV2 E2E tests
$env:TARGET_ENV='env2' ; npm run e2e:e2e
```

The integration command fixes the target to ENV2, clears any stale runtime
opportunity handoff, and runs these stages in order:

1. `sanity/salesforce.spec.ts` creates the Elevator Salesforce opportunity.
2. The Elevator scenario in `sanity/kcc2.spec.ts` completes that contract flow.
3. `sanity/salesforce.spec.ts` creates a second Salesforce opportunity.
4. The Escalator scenario reuses the shared KCC preparation and completes its contract flow.

The KCC stages automatically share `test-results/.auth/env2.json` and refresh
it when it is missing, older than three hours, or rejected by KCC. Playwright
stops the workflow immediately if any stage fails.

## Directory Structure

```
env2/
├── sanity/              ← Basic smoke tests, navigation, UI rendering
├── integration/         ← Cross-system tests (SAP, CRM, Backend)
├── formulas/            ← Business logic & calculation tests
└── e2e/                 ← Full workflow tests
```

## Importing Page Objects

**Always import from `env2` pages:**
```typescript
import { HomePage } from '../../../pages/env2/home.page';
import { OrdersPage } from '../../../pages/env2/orders.page';
import { ContractsPage } from '../../../pages/env2/contracts.page';
```

## Key Files

- `sanity/smoke.spec.ts` - Page load verification
- `sanity/navigation.spec.ts` - Navigation flow tests
- `sanity/ui-rendering.spec.ts` - UI component rendering
- `sanity/form-validation.spec.ts` - Form field validation
- `sanity/loading-states.spec.ts` - Async operation handling
- `sanity/component-interactions.spec.ts` - User interaction tests
- `sanity/error-recovery.spec.ts` - Error handling and recovery

## Notes

⚠️ **DO NOT:**
- Import page objects from `../../pages/` (shared)
- Import page objects from `../../../pages/env1/` (ENV1)
- Share test data with ENV1
- Copy ENV1 tests and modify them

✅ **DO:**
- Import from `../../pages/env2/` (ENV2 specific)
- Create independent test cases
- Use TARGET_ENV='env2' when running
- Keep ENV1 and ENV2 completely separate

## Reporting

Test results are available in:
- `playwright-report/` - HTML interactive report
- `test-results/results.json` - Machine-readable results
- `test-results/videos/` - Failure video recordings
- `test-results/screenshots/` - Failure screenshots

View with: `npm run e2e:report`

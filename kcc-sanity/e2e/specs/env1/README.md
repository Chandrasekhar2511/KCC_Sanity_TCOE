# ENV1 Tests - Pre-production 1

**URL:** https://pre-konecarecontract.kone.com/

## Overview

All tests in this directory are **ENV1-specific**. They are:
- ✅ Independent from ENV2 tests
- ✅ Using ENV1-specific page objects (`../../pages/env1/`)
- ✅ Testing ENV1 application behavior
- ✅ Not shared with ENV2

## Running ENV1 Tests

```bash
# Run all ENV1 tests
$env:TARGET_ENV='env1' ; npm run e2e

# Run ENV1 sanity tests only
$env:TARGET_ENV='env1' ; npm run e2e:sanity

# Run ENV1 integration tests
$env:TARGET_ENV='env1' ; npm run e2e:integration

# Run ENV1 formula tests
$env:TARGET_ENV='env1' ; npm run e2e:formulas

# Run ENV1 E2E tests
$env:TARGET_ENV='env1' ; npm run e2e:e2e
```

## Directory Structure

```
env1/
├── sanity/              ← Basic smoke tests, navigation, UI rendering
├── integration/         ← Cross-system tests (SAP, CRM, Backend)
├── formulas/            ← Business logic & calculation tests
└── e2e/                 ← Full workflow tests
```

## Importing Page Objects

**Always import from `env1` pages:**
```typescript
import { HomePage } from '../../../pages/env1/home.page';
import { OrdersPage } from '../../../pages/env1/orders.page';
import { ContractsPage } from '../../../pages/env1/contracts.page';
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
- Import page objects from `../../../pages/env2/` (ENV2)
- Share test data with ENV2
- Copy ENV2 tests and modify them

✅ **DO:**
- Import from `../../pages/env1/` (ENV1 specific)
- Create independent test cases
- Use TARGET_ENV='env1' when running
- Keep ENV1 and ENV2 completely separate

## Reporting

Test results are available in:
- `playwright-report/` - HTML interactive report
- `test-results/results.json` - Machine-readable results
- `test-results/videos/` - Failure video recordings
- `test-results/screenshots/` - Failure screenshots

View with: `npm run e2e:report`

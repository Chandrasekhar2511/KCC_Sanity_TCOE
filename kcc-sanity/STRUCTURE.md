# Environment-Separated Test Structure

## Overview

ENV1 and ENV2 are **completely independent systems** with:
- Different URLs
- Different page structures
- Different business logic
- No shared code or dependencies

This directory structure reflects that independence.

---

## Directory Structure

```
e2e/
├── pages/
│   ├── base.page.ts           ← Shared base class only (minimal)
│   ├── env1/                  ← ENV1-specific page objects
│   │   ├── home.page.ts
│   │   ├── orders.page.ts
│   │   ├── contracts.page.ts
│   │   └── dashboard.page.ts
│   └── env2/                  ← ENV2-specific page objects
│       ├── home.page.ts
│       ├── orders.page.ts
│       ├── contracts.page.ts
│       └── dashboard.page.ts
│
├── specs/
│   ├── env1/                  ← ENV1-only tests
│   │   ├── sanity/
│   │   │   ├── smoke.spec.ts
│   │   │   ├── navigation.spec.ts
│   │   │   ├── ui-rendering.spec.ts
│   │   │   └── ... (all env1 tests)
│   │   ├── integration/       ← ENV1 integration tests
│   │   ├── formulas/          ← ENV1 formula tests
│   │   └── e2e/               ← ENV1 end-to-end tests
│   │
│   └── env2/                  ← ENV2-only tests (completely separate)
│       ├── sanity/
│       │   ├── smoke.spec.ts
│       │   ├── navigation.spec.ts
│       │   ├── ui-rendering.spec.ts
│       │   └── ... (all env2 tests)
│       ├── integration/       ← ENV2 integration tests
│       ├── formulas/          ← ENV2 formula tests
│       └── e2e/               ← ENV2 end-to-end tests
│
├── fixtures/
│   ├── auth.fixture.ts        ← Shared across both envs
│   ├── test-data.fixture.ts   ← Environment-aware (uses TARGET_ENV)
│   └── api-mocking.fixture.ts ← Shared across both envs
│
├── config/
│   ├── environments.ts
│   ├── environment-selector.ts
│   └── credentials.ts
│
└── utils/
    ├── test-data.ts
    ├── calculation-helpers.ts
    ├── assertion-helpers.ts
    └── api-helpers.ts
```

---

## Key Principles

### 1. **No Shared Test Code**
- ENV1 tests are in `e2e/specs/env1/`
- ENV2 tests are in `e2e/specs/env2/`
- **Never import from one env's tests into the other**

### 2. **Environment-Specific Page Objects**
```typescript
// ✅ CORRECT: Use environment-specific imports
import { HomePage as Env1HomePage } from '../../pages/env1/home.page';
import { HomePage as Env2HomePage } from '../../pages/env2/home.page';

// ❌ WRONG: Never share page objects between envs
// import { HomePage } from '../../pages/home.page';
```

### 3. **Environment Selection**
Tests automatically use the correct environment based on `TARGET_ENV`:
```bash
# Run ENV1 tests only
$env:TARGET_ENV='env1' ; npm run e2e:sanity

# Run ENV2 tests only
$env:TARGET_ENV='env2' ; npm run e2e:sanity
```

### 4. **Independent Page Structures**
Even if pages look similar, they're in separate files:
```
e2e/pages/env1/orders.page.ts   ← ENV1 orders page logic
e2e/pages/env2/orders.page.ts   ← ENV2 orders page logic (different selectors, methods)
```

---

## Running Tests by Environment

### ENV1 Only (Pre-production 1)
```bash
$env:TARGET_ENV='env1'
npm run e2e:sanity                    # Runs e2e/specs/env1/sanity/**/*.spec.ts
npm run e2e:integration               # Runs e2e/specs/env1/integration/**/*.spec.ts
npm run e2e:formulas                  # Runs e2e/specs/env1/formulas/**/*.spec.ts
npm run e2e:e2e                       # Runs e2e/specs/env1/e2e/**/*.spec.ts
```

### ENV2 Only (Pre-production 2)
```bash
$env:TARGET_ENV='env2'
npm run e2e:sanity                    # Runs e2e/specs/env2/sanity/**/*.spec.ts
npm run e2e:integration               # Runs e2e/specs/env2/integration/**/*.spec.ts
npm run e2e:formulas                  # Runs e2e/specs/env2/formulas/**/*.spec.ts
npm run e2e:e2e                       # Runs e2e/specs/env2/e2e/**/*.spec.ts
```

---

## Migration Notes

### From Shared Structure to Separated
If moving existing tests:

1. **Copy** test file from `e2e/specs/sanity/` to `e2e/specs/env1/sanity/`
2. **Create ENV2 equivalent** in `e2e/specs/env2/sanity/`
3. **Update imports** to use environment-specific page objects:
   ```typescript
   // Change from:
   import { HomePage } from '../../pages/home.page';
   
   // To:
   import { HomePage } from '../../pages/env1/home.page'; // for ENV1 tests
   import { HomePage } from '../../pages/env2/home.page'; // for ENV2 tests
   ```

4. **Create page objects** in both `e2e/pages/env1/` and `e2e/pages/env2/`
   - Copy base structure from original files
   - Adjust selectors/methods as needed for each environment

---

## Playwright Configuration

The config automatically routes tests to the correct environment:

```typescript
// playwright.config.ts
const baseURLs: Record<string, string> = {
  env1: 'https://pre-konecarecontract.kone.com/',
  env2: 'https://pre-konecarecontract2.kone.com/',
};

testDir: process.env.TARGET_ENV === 'env2' 
  ? path.join(__dirname, 'e2e/specs/env2')
  : path.join(__dirname, 'e2e/specs/env1'),
```

---

## Benefits

✅ **Clear separation** - No confusion about which env a test targets  
✅ **Independent evolution** - ENV1 and ENV2 can change without affecting each other  
✅ **No shared bugs** - Issues in one env don't cascade to the other  
✅ **Easier CI/CD** - Run ENV1 and ENV2 in parallel on different agents  
✅ **Clearer git history** - Commits are obviously for one environment or the other  
✅ **Team clarity** - Everyone knows ENV1 and ENV2 are separate  

---

## Examples

### ENV1 Test
```typescript
// e2e/specs/env1/sanity/smoke.spec.ts
import { test, expect } from '@playwright/test';
import { HomePage } from '../../../pages/env1/home.page';

test('@sanity ENV1: Homepage loads', async ({ page }) => {
  const homePage = new HomePage(page);
  await homePage.goto();
  expect(page.url()).toContain('pre-konecarecontract.kone.com');
});
```

### ENV2 Test
```typescript
// e2e/specs/env2/sanity/smoke.spec.ts
import { test, expect } from '@playwright/test';
import { HomePage } from '../../../pages/env2/home.page';

test('@sanity ENV2: Homepage loads', async ({ page }) => {
  const homePage = new HomePage(page);
  await homePage.goto();
  expect(page.url()).toContain('pre-konecarecontract2.kone.com');
});
```

Note: Same test name, but completely independent implementations!

---

## Next Steps

1. ✅ Directory structure created
2. ⏳ Copy existing tests to `e2e/specs/env1/sanity/`
3. ⏳ Create ENV2 equivalent tests in `e2e/specs/env2/sanity/`
4. ⏳ Create separate page objects in `e2e/pages/env1/` and `e2e/pages/env2/`
5. ⏳ Update Playwright config to auto-route based on `TARGET_ENV`
6. ⏳ Test with both environments

---

**Remember:** ENV1 and ENV2 are COMPLETELY DIFFERENT SYSTEMS. Treat them as separate projects!

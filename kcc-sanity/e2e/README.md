# KONE CareContract E2E Test Suite

Welcome to the KONE CareContract Frontend Sanity Test Suite! This guide will help you run tests, understand the structure, and get started.

## Quick Start

### 1. Installation

```bash
# Install dependencies
npm install

# Install Playwright browsers
npx playwright install
```

### 2. Set Up Environment

```bash
# Copy credentials template
cp .env.example .env.test

# Edit .env.test (optional - add credentials if needed)
# Most values can remain commented out; manual auth is the default
```

### 3. Run Tests

```bash
# Run all tests (will prompt you to select environment and authenticate manually)
npm run e2e

# Run only sanity tests
npm run e2e:sanity

# Run with specific environment (skip prompt)
TARGET_ENV=env1 npm run e2e

# Run with existing session (skip authentication)
SKIP_AUTH=true npm run e2e

# Run specific test file
npm run e2e -- e2e/specs/sanity/smoke.spec.ts

# Run in debug mode (interactive browser)
npm run test:debug
```

### 4. View Results

```bash
# Open HTML report
npm run e2e:report

# Reports are generated in:
# - HTML: playwright-report/
# - JSON: test-results/results.json
# - Videos: test-results/videos/ (on failure)
# - Screenshots: test-results/ (on failure)
```

---

## Test Suite Structure

```
e2e/
├── config/
│   ├── environments.ts          # ENV1/ENV2 configurations
│   ├── credentials.ts           # Credential loading
│   └── environment-selector.ts  # CLI environment prompt
│
├── fixtures/
│   └── auth.fixture.ts          # Manual authentication flow
│
├── pages/
│   ├── base.page.ts             # Base page object with common methods
│   ├── home.page.ts             # (to be created in Phase 4)
│   ├── order.page.ts            # (to be created in Phase 5)
│   └── ...other pages
│
├── utils/
│   ├── test-data.ts             # Centralized test data
│   ├── calculation-helpers.ts   # Price/discount/tax formulas
│   ├── assertion-helpers.ts     # Custom assertion functions
│   └── api-helpers.ts           # API mocking utilities
│
└── specs/
    ├── sanity/                  # Health check tests
    │   ├── smoke.spec.ts
    │   ├── navigation.spec.ts
    │   └── ui-rendering.spec.ts
    ├── integration/             # System integration tests
    ├── formulas/                # Business logic tests
    └── e2e/                     # Complete workflow tests
```

---

## Environment Selection

**Every test run starts with this prompt:**

```
Select target environment:
  1 → ENV1: https://pre-konecarecontract.kone.com/
  2 → ENV2: https://pre-konecarecontract2.kone.com/
Enter 1 or 2:
```

**Why?** ENV1 and ENV2 are **entirely separate systems** with independent data. Accidentally running against the wrong environment could affect unrelated work.

**To skip the prompt:**
```bash
TARGET_ENV=env1 npm run e2e
# or
TARGET_ENV=env2 npm run e2e
```

---

## Manual Authentication

After selecting an environment, the suite pauses and waits for **you** to log in:

```
📱 Please log in manually in the visible browser window:
   1. Enter your USERNAME
   2. Enter your PASSWORD
   3. Complete any authentication code / MFA / OTP if prompted

Once you have successfully logged in, press Enter here to continue.
```

**Why manual?** Your credentials (username, password, MFA codes) are never stored or committed. You control the authentication flow entirely.

**To skip authentication** (if session already exists):
```bash
SKIP_AUTH=true npm run e2e
```

---

## Running Test Categories

```bash
# Run all tests
npm run e2e

# Run sanity tests only (fast health checks, ~2 min)
npm run e2e:sanity

# Run integration tests only (system validation, ~3 min)
npm run e2e:integration

# Run formula tests only (calculation validation, ~4 min)
npm run e2e:formulas

# Run E2E workflow tests only (complete flows, ~5 min)
npm run e2e:e2e

# Combine: run sanity + formulas
npm run e2e -- --grep "@sanity|@formulas"
```

---

## Test Tags

Tests are tagged by category for filtering:

- `@sanity` — Quick health checks
- `@integration` — System-to-system communication
- `@formulas` — Business logic calculations
- `@e2e` — Complete user workflows

Example test file:
```typescript
test.describe('Sanity: Homepage @sanity', () => {
  test('should load homepage without errors', async ({ page }) => {
    // ...
  });
});
```

---

## Browser Compatibility

Tests run on three browsers by default:
- **Chromium** (Chrome/Edge)
- **Firefox**
- **WebKit** (Safari)

To run on a single browser:
```bash
npm run e2e -- --project=chromium
# or --project=firefox, --project=webkit
```

---

## Debugging Tests

### View test execution interactively:
```bash
npm run test:debug
```
This opens Playwright Inspector where you can step through tests.

### Run in headed mode (see browser):
```bash
HEADLESS=false npm run e2e
```

### Enable API logging:
```bash
DEBUG=pw:api npm run e2e
```

---

## Understanding Page Objects

Page Objects abstract away selectors from test logic. Every page inherits from `BasePage`:

### Example Page Object:

```typescript
// e2e/pages/home.page.ts
import { BasePage } from './base.page';
import { Page } from '@playwright/test';

export class HomePage extends BasePage {
  private selectors = {
    title: '[data-testid="home-title"]',
    createOrderButton: '[data-testid="btn-create-order"]',
  };

  async goto() {
    await super.goto('/');
  }

  async isLoaded(): Promise<boolean> {
    return await super.isElementVisible(this.selectors.title);
  }

  async clickCreateOrder() {
    await super.click(this.selectors.createOrderButton);
  }
}
```

### Using in Tests:

```typescript
import { test, expect } from '@playwright/test';
import { HomePage } from '../../pages/home.page';

test('should load homepage', async ({ page }) => {
  const home = new HomePage(page);
  await home.goto();
  expect(await home.isLoaded()).toBe(true);
});
```

**Benefits:**
- Selectors are in one place (easy to update)
- Tests are readable and self-documenting
- Non-automation testers can write tests without knowing Playwright

---

## Calculation Formula Reference

The test suite validates these business rules:

1. **Price Calculation**: `basePrice × quantity`
2. **Volume Discount**: 15% off when quantity ≥ 50 units
3. **Tax**: 15% applied to discounted subtotal
4. **Tolerance**: Results must be within ±$0.01

Example:
- Product: $1000
- Quantity: 50
- Subtotal: $50,000
- Discount (15%): -$7,500 → $42,500
- Tax (15%): +$6,375 → **Total: $48,875**

---

## API Mocking

Tests can mock API responses to test error handling:

```typescript
import { mockApiError } from '../../utils/api-helpers';

test('should handle API failure', async ({ page }) => {
  // Mock SAP API to return 500 error
  await mockApiError(page, '/api/sap/orders', 500, 'Server Error');

  // Test logic...
});
```

---

## Test Data

All test data is centralized in `utils/test-data.ts`:

```typescript
import { TEST_DATA } from '../../utils/test-data';

// Access predefined products
const product = TEST_DATA.products.standard; // $1000

// Access test customers
const customer = TEST_DATA.customers.testCustomer1;

// Get calculation scenarios
const scenario = TEST_DATA.calculations.volumeDiscount;
```

---

## Common Issues

### Issue: Tests timeout
**Solution:** Increase timeout in `playwright.config.ts` or add explicit waits in tests

### Issue: Tests are flaky (pass/fail randomly)
**Solution:** Check for hardcoded delays (`setTimeout`). Use `page.waitForSelector()` instead.

### Issue: Selectors don't work
**Solution:** Use `npm run test:debug` to inspect the page and verify selectors

### Issue: Authentication fails
**Solution:** Ensure you complete login (including MFA) before pressing Enter in terminal

---

## CI/CD Integration

For GitHub Actions or other CI:

```bash
# Run with pre-set environment and skip auth (uses stored session)
TARGET_ENV=env1 SKIP_AUTH=true npm run e2e

# Run with specific reporter for CI
npm run e2e -- --reporter=github
```

---

## Next Steps

1. ✅ Installation complete
2. ✓ Review test structure (you're here)
3. ⬜ Read the design document: `../design.md`
4. ⬜ Review requirements: `../requirements.md`
5. ⬜ Run your first test: `npm run e2e:sanity`

Need help? Check `TROUBLESHOOTING.md` or reach out to the QA team.

Happy testing! 🎯

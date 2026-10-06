# Design Document: Frontend Sanity Test Suite

## Overview

This design document describes a **beginner-friendly, Playwright-based test automation framework** for the Customer UI (Next.js/React frontend). The test suite validates core functionality across the Next.js frontend, Node.js backend, SAP integration (orders), and CRM integration (with contract tool support). The approach emphasizes **minimal test cases** (sanity checks + 2-3 end-to-end flows) with **easy team enablement** for non-automation testers.

### Key Goals

1. **Minimal Scope**: Focus on critical sanity checks and core E2E flows
2. **Team Enablement**: Enable non-automation testers to write and maintain tests
3. **Formula Validation**: Include complex formula calculations in test coverage
4. **Multi-Environment**: Support pre-production (test team) and production (support specialists)
5. **Clear Reporting**: Publish results to stakeholders with actionable insights

---

## Architecture

```mermaid
graph TD
    A["Test Execution Layer<br/>(Playwright Test Runner)"]
    B["Test Structure<br/>(Spec Files)"]
    C["Page Object Models<br/>(Abstraction)"]
    D["Utilities & Helpers<br/>(Reusable Logic)"]
    E["Configuration<br/>(Env, Browsers, Reporting)"]
    F["Test Data & Fixtures<br/>(Setup/Teardown)"]
    
    A --> B
    A --> C
    A --> D
    A --> E
    A --> F
    
    B --> G["Sanity Tests"]
    B --> H["Integration Tests"]
    B --> I["Formula Tests"]
    B --> J["E2E Tests"]
    
    C --> K["HomePage"]
    C --> L["OrderPage"]
    C --> M["ContractPage"]
    C --> N["CalculationPage"]
    
    D --> O["Auth Helper"]
    D --> P["API Mocking"]
    D --> Q["Data Validation"]
    D --> R["Calculation Helpers"]
```

---

## Key Components

### 1. Test Structure

**Directory Layout** (beginner-friendly organization):

```
e2e/
├── README.md                           # Quick start guide for testers
├── specs/                              # Test files (what to run)
│   ├── sanity/
│   │   ├── smoke.spec.ts              # Basic page load tests
│   │   ├── navigation.spec.ts         # Navigation flows
│   │   └── ui-rendering.spec.ts       # Component rendering
│   ├── integration/
│   │   ├── sap-orders.spec.ts         # SAP integration tests
│   │   ├── crm-contracts.spec.ts      # CRM contract tests
│   │   └── backend-api.spec.ts        # Backend API tests
│   ├── formulas/
│   │   ├── price-calculations.spec.ts # Formula validation
│   │   ├── discount-rules.spec.ts     # Business rule calculations
│   │   └── tax-calculations.spec.ts   # Tax formula tests
│   └── e2e/
│       ├── order-to-contract.spec.ts  # Create order → Contract
│       ├── user-flow-complete.spec.ts # Full user journey
│       └── contract-activation.spec.ts# Contract workflow
│
├── pages/                              # Page Object Models (reusable)
│   ├── base.page.ts                   # Base page class
│   ├── home.page.ts
│   ├── order.page.ts
│   ├── contract.page.ts
│   ├── calculation.page.ts
│   └── dashboard.page.ts
│
├── fixtures/                           # Setup/Teardown helpers
│   ├── auth.fixture.ts                # Authentication setup
│   ├── test-data.fixture.ts           # Test data setup
│   └── api-mocking.fixture.ts         # Mock API responses
│
├── utils/                              # Utility functions
│   ├── test-data.ts                   # Test data constants
│   ├── api-helpers.ts                 # API request/response helpers
│   ├── calculation-helpers.ts         # Formula calculation utilities
│   ├── assertion-helpers.ts           # Custom assertions
│   └── environment.ts                 # Environment configuration
│
└── config/                             # Configuration
    ├── environments.ts                # Pre-prod vs Prod configs
    ├── credentials.ts                 # Credential management (see Security)
    └── test-scenarios.ts              # Test scenario definitions
```

**Why This Structure?**

- **Specs folder**: Tests are organized by purpose (sanity, integration, formulas, e2e)
- **Pages folder**: Page Object Models hide implementation details from testers
- **Utils folder**: Reusable logic (calculations, API calls, data handling)
- **Clear naming**: File names tell you what's being tested

### 2. Page Object Models (POM)

Page Objects are **the key to beginner enablement**. They abstract away technical details.

**Example: Base Page** (all pages inherit from this):

```typescript
// e2e/pages/base.page.ts
import { Page, expect, Locator } from '@playwright/test';

export class BasePage {
  constructor(protected page: Page) {}

  // Navigation
  async goto(path: string = '/') {
    await this.page.goto(path, { waitUntil: 'networkidle' });
  }

  // Waiting (implicit, no hardcoded delays)
  async waitForElement(selector: string, timeout = 5000) {
    await this.page.waitForSelector(selector, { timeout });
  }

  // User actions (simple names)
  async click(selector: string) {
    await this.page.click(selector);
  }

  async fill(selector: string, text: string) {
    await this.page.fill(selector, text);
  }

  async getText(selector: string): Promise<string> {
    return (await this.page.textContent(selector)) || '';
  }

  // Custom waits for integration testing
  async waitForAPIResponse(pattern: string | RegExp) {
    return await this.page.waitForResponse((response) =>
      response.url().match(pattern)
    );
  }

  // Error tracking
  async getConsoleErrors(): Promise<string[]> {
    const errors: string[] = [];
    this.page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    return errors;
  }
}
```

**Example: Order Page** (inherits from BasePage):

```typescript
// e2e/pages/order.page.ts
import { BasePage } from './base.page';
import { Page } from '@playwright/test';

export class OrderPage extends BasePage {
  // Selectors (keep here, not in test files)
  private selectors = {
    createOrderBtn: '[data-testid="btn-create-order"]',
    productInput: '[data-testid="input-product-search"]',
    quantityInput: '[data-testid="input-quantity"]',
    priceDisplay: '[data-testid="display-price"]',
    totalDisplay: '[data-testid="display-total"]',
    submitBtn: '[data-testid="btn-submit-order"]',
    successMessage: '[data-testid="msg-success"]',
    errorMessage: '[data-testid="msg-error"]',
  };

  constructor(page: Page) {
    super(page);
  }

  // High-level actions (what the tester cares about)
  async createNewOrder() {
    await this.click(this.selectors.createOrderBtn);
    await this.waitForElement(this.selectors.productInput);
  }

  async selectProduct(productName: string) {
    await this.fill(this.selectors.productInput, productName);
    await this.click(`[role="option"]:has-text("${productName}")`);
  }

  async enterQuantity(quantity: number) {
    await this.fill(this.selectors.quantityInput, quantity.toString());
  }

  async submitOrder() {
    await this.click(this.selectors.submitBtn);
  }

  // Assertions (verify expected states)
  async expectOrderCreated() {
    await this.page.waitForSelector(this.selectors.successMessage);
    const message = await this.getText(this.selectors.successMessage);
    return message.includes('Order created successfully');
  }

  async expectPriceCalculated(expectedPrice: number) {
    const priceText = await this.getText(this.selectors.priceDisplay);
    const actualPrice = parseFloat(priceText.replace('$', ''));
    return actualPrice === expectedPrice;
  }

  async expectErrorShown(errorText: string) {
    const error = await this.getText(this.selectors.errorMessage);
    return error.includes(errorText);
  }

  // Integration helpers
  async submitOrderAndWaitForSAP() {
    await this.submitOrder();
    await this.waitForAPIResponse(/api\/sap\/orders/);
  }
}
```

### 3. Test Categories

#### A. Sanity Tests (Quick Health Checks)

**Purpose**: Ensure the application loads and basic navigation works. No complex logic.

```typescript
// e2e/specs/sanity/smoke.spec.ts
import { test, expect } from '@playwright/test';
import { HomePage } from '../../pages/home.page';

test.describe('Sanity: Page Loading', () => {
  test('homepage should load without errors', async ({ page }) => {
    const homePage = new HomePage(page);
    await homePage.goto();
    
    // Simple assertions
    const isVisible = await homePage.isPageLoaded();
    expect(isVisible).toBe(true);
  });

  test('navigation menu should be visible', async ({ page }) => {
    const homePage = new HomePage(page);
    await homePage.goto();
    
    const hasMenu = await homePage.hasNavMenu();
    expect(hasMenu).toBe(true);
  });

  test('should have no console errors on load', async ({ page }) => {
    const homePage = new HomePage(page);
    await homePage.goto();
    
    const errors = await homePage.getConsoleErrors();
    expect(errors.length).toBe(0);
  });
});
```

**Run**: `npm run e2e:sanity` (~2 minutes)

#### B. Integration Tests

**Purpose**: Verify communication between frontend and external systems (SAP, CRM, Backend API).

```typescript
// e2e/specs/integration/sap-orders.spec.ts
import { test, expect } from '@playwright/test';
import { OrderPage } from '../../pages/order.page';

test.describe('Integration: SAP Orders', () => {
  test('should successfully create order in SAP', async ({ page }) => {
    const orderPage = new OrderPage(page);
    await orderPage.goto('/orders');
    
    // Create order through UI
    await orderPage.createNewOrder();
    await orderPage.selectProduct('Elevator Model X');
    await orderPage.enterQuantity(2);
    await orderPage.submitOrderAndWaitForSAP();
    
    // Verify SAP received the order
    const created = await orderPage.expectOrderCreated();
    expect(created).toBe(true);
  });

  test('should handle SAP integration error gracefully', async ({ page }) => {
    // Mock SAP API failure
    await page.route('**/api/sap/**', (route) => route.abort());
    
    const orderPage = new OrderPage(page);
    await orderPage.submitOrder();
    
    // Verify error message to user
    const hasError = await orderPage.expectErrorShown('SAP service unavailable');
    expect(hasError).toBe(true);
  });
});
```

#### C. Formula Calculation Tests

**Purpose**: Validate complex business logic (prices, discounts, taxes).

```typescript
// e2e/specs/formulas/price-calculations.spec.ts
import { test, expect } from '@playwright/test';
import { OrderPage } from '../../pages/order.page';
import { calculateExpectedPrice } from '../../utils/calculation-helpers';

test.describe('Formula: Price Calculations', () => {
  test('should calculate price correctly for single unit', async ({ page }) => {
    const orderPage = new OrderPage(page);
    await orderPage.goto('/orders/new');
    
    // Test data
    const basePrice = 1000; // $1000 per unit
    const quantity = 2;
    const expectedTotal = calculateExpectedPrice(basePrice, quantity);
    
    // Perform actions
    await orderPage.selectProduct('Standard Elevator');
    await orderPage.enterQuantity(quantity);
    
    // Verify calculation
    const correct = await orderPage.expectPriceCalculated(expectedTotal);
    expect(correct).toBe(true);
  });

  test('should apply volume discount correctly', async ({ page }) => {
    const orderPage = new OrderPage(page);
    await orderPage.goto('/orders/new');
    
    // Large quantity triggers 10% discount
    const basePrice = 1000;
    const quantity = 100;
    const discount = 0.10;
    const expectedTotal = basePrice * quantity * (1 - discount);
    
    await orderPage.selectProduct('Standard Elevator');
    await orderPage.enterQuantity(quantity);
    
    const correct = await orderPage.expectPriceCalculated(expectedTotal);
    expect(correct).toBe(true);
  });

  test('should include tax in final calculation', async ({ page }) => {
    const orderPage = new OrderPage(page);
    await orderPage.goto('/orders/new');
    
    // With tax calculation
    const basePrice = 1000;
    const quantity = 1;
    const taxRate = 0.15; // 15% tax
    const expectedTotal = basePrice * quantity * (1 + taxRate);
    
    await orderPage.selectProduct('Standard Elevator');
    await orderPage.enterQuantity(quantity);
    
    const correct = await orderPage.expectPriceCalculated(expectedTotal);
    expect(correct).toBe(true);
  });
});
```

#### D. End-to-End (E2E) Tests

**Purpose**: Complete user workflows across multiple pages and systems (2-3 scenarios).

```typescript
// e2e/specs/e2e/order-to-contract.spec.ts
import { test, expect } from '@playwright/test';
import { HomePage } from '../../pages/home.page';
import { OrderPage } from '../../pages/order.page';
import { ContractPage } from '../../pages/contract.page';

test.describe('E2E: Order to Contract Workflow', () => {
  test('should create order and generate contract', async ({ page }) => {
    // Step 1: Navigate to orders
    const homePage = new HomePage(page);
    await homePage.goto('/');
    
    // Step 2: Create order
    const orderPage = new OrderPage(page);
    await orderPage.createNewOrder();
    await orderPage.selectProduct('Custom Elevator Solution');
    await orderPage.enterQuantity(5);
    await orderPage.submitOrderAndWaitForSAP();
    
    // Step 3: Navigate to contract creation
    const contractPage = new ContractPage(page);
    await contractPage.navigateFromOrder();
    
    // Step 4: Verify contract pre-filled with order data
    const hasOrderData = await contractPage.expectOrderDataPrefilled();
    expect(hasOrderData).toBe(true);
    
    // Step 5: Sign contract
    await contractPage.signContract('John Doe');
    
    // Step 6: Verify contract created in CRM
    const created = await contractPage.expectContractCreatedInCRM();
    expect(created).toBe(true);
  });
});
```

---

## Environment Setup

### Pre-Production vs Production Distinction

**Pre-Production Environment** (Test Team):
- Lower data risk
- Can use test credentials
- Reset/cleanup allowed
- Separate test data

**Production Environment** (Support Specialists):
- **Read-only tests** (no data creation)
- Must use existing data
- No cleanup
- Verification only

**Configuration Management**:

```typescript
// e2e/utils/environment.ts
export const getEnvironmentConfig = () => {
  const env = process.env.TEST_ENV || 'preprod';

  if (env === 'production') {
    return {
      baseURL: 'https://app.prod.example.com',
      readOnly: true,
      useExistingData: true,
      credentialsFile: process.env.PROD_CREDENTIALS,
      allowedTestTags: ['sanity', 'read-only'],
    };
  }

  return {
    baseURL: 'http://localhost:3000',
    readOnly: false,
    useExistingData: false,
    credentialsFile: process.env.PREPROD_CREDENTIALS,
    allowedTestTags: ['sanity', 'integration', 'formulas', 'e2e'],
  };
};
```

### Credential Management

**Security Best Practice**:

```typescript
// e2e/config/credentials.ts
// NEVER commit credentials to version control

export const getTestCredentials = () => {
  // Load from environment variables (CI/CD secrets)
  if (process.env.TEST_CREDENTIALS) {
    return JSON.parse(Buffer.from(process.env.TEST_CREDENTIALS, 'base64').toString());
  }

  // Local development (from .env.test)
  require('dotenv').config({ path: '.env.test' });

  return {
    testUser: {
      email: process.env.TEST_EMAIL,
      password: process.env.TEST_PASSWORD,
    },
    testCustomer: {
      id: process.env.TEST_CUSTOMER_ID,
      name: process.env.TEST_CUSTOMER_NAME,
    },
  };
};
```

**Secure Storage**:
- `.env.test` (gitignored, local use only)
- GitHub Secrets / CI/CD environment variables (for pipelines)
- Vault service (for enterprise)

---

## Test Reporting Strategy

### 1. HTML Report (Default)

Playwright generates an interactive HTML report automatically:

```bash
npm run e2e          # Runs tests
npm run e2e:report   # Opens HTML report
```

**Report includes**:
- ✅ Passed/Failed/Skipped tests
- 📸 Screenshots on failure
- 🎥 Video recordings
- 📊 Execution timeline
- 🔍 Error details

### 2. JSON Report (For Integration)

```typescript
// playwright.config.ts
reporter: [
  ['html', { outputFolder: 'playwright-report' }],
  ['json', { outputFile: 'test-results/results.json' }],
],
```

Can be parsed by dashboards or sent to Slack/Teams.

### 3. Summary Report (For Non-Technical Stakeholders)

```typescript
// e2e/utils/report-generator.ts
export async function generateTeamReport(resultsFile: string) {
  const results = JSON.parse(await fs.readFile(resultsFile));

  return {
    executionDate: new Date().toISOString(),
    environment: process.env.TEST_ENV,
    summary: {
      total: results.stats.expected,
      passed: results.stats.expected - results.stats.unexpected,
      failed: results.stats.unexpected,
      duration: `${(results.stats.duration / 1000).toFixed(2)}s`,
    },
    categories: {
      sanity: countByTag(results, 'sanity'),
      integration: countByTag(results, 'integration'),
      formulas: countByTag(results, 'formulas'),
      e2e: countByTag(results, 'e2e'),
    },
    actionItems: results.failures.map((f) => ({
      test: f.title,
      error: f.error.message,
      evidence: f.attachments,
    })),
  };
}
```

### 4. Publishing Results

```bash
# Example: Slack notification
npm run e2e && npm run report:slack

# Example: Email to stakeholders
npm run report:email --to support-team@company.com
```

---

## Team Enablement Strategy

### 1. Documentation Structure (Beginners First)

```
e2e/README.md
├── Quick Start (2 min read)
├── File Structure Explained (understand the layout)
├── How Tests Work (conceptual)
├── Writing Your First Test (step-by-step)
├── Common Tasks
│   ├── Adding a new sanity test
│   ├── Modifying a test
│   ├── Running tests locally
│   ├── Debugging a failure
│   └── Writing formula tests
└── Troubleshooting
```

### 2. Beginner Test Template

New testers start with this template:

```typescript
// e2e/specs/sanity/my-new-test.spec.ts
import { test, expect } from '@playwright/test';
import { MyPage } from '../../pages/my.page'; // Replace with actual page

test.describe('[Your Test Category]', () => {
  test('should [describe what you are testing]', async ({ page }) => {
    // STEP 1: Set up the page object
    const myPage = new MyPage(page);
    
    // STEP 2: Navigate to the page
    await myPage.goto('/path-to-test');
    
    // STEP 3: Perform actions (click, fill, etc.)
    // await myPage.clickButton();
    // await myPage.fillForm('data');
    
    // STEP 4: Verify the result (check what happened)
    // const result = await myPage.expectSomethingHappened();
    // expect(result).toBe(true);
  });
});
```

### 3. Page Object Creation Guide

For non-automation testers adding new features:

```
Steps to add a new page object:

1. Identify the page URL: /orders/new
2. Get data-testid attributes from frontend team
3. Create: e2e/pages/orders-new.page.ts
4. Add selectors:
   - List the UI elements you want to interact with
   - Get their data-testid from developer
5. Add actions (click, fill, select):
   - One method = one user action
   - Use simple names
6. Add assertions (verify):
   - One method = one thing to check
7. Test your page object with a simple spec
```

### 4. Running Tests Without Command Line

**For Support Specialists** (Pre-built scripts):

Create desktop shortcuts:

```batch
// run-sanity.bat (Windows)
cd c:\projects\customer-ui
npm run e2e:sanity
pause
```

Or use CI/CD UI:

```
GitHub → Actions → Frontend Sanity Tests → Run Workflow
Select: Environment (Pre-Prod/Prod)
Select: Test Category (Sanity/Integration/All)
```

### 5. Onboarding Checklist

```markdown
## New Tester Onboarding

- [ ] Clone repository locally
- [ ] Install Node.js 18+
- [ ] Run: npm install
- [ ] Run: npx playwright install
- [ ] Read: e2e/README.md
- [ ] Run: npm run e2e:sanity (verify setup works)
- [ ] Review: e2e/pages/home.page.ts (understand page objects)
- [ ] Review: e2e/specs/sanity/smoke.spec.ts (understand test structure)
- [ ] Modify smoke.spec.ts (add your own assertion)
- [ ] Run your modified test: npx playwright test smoke.spec.ts
- [ ] Ask: Questions on test structure or usage
```

---

## Components and Interfaces

### 1. Test Execution Components

- **Test Runner**: Playwright Test with configuration for Chromium, Firefox, WebKit
- **Page Objects**: Abstraction layer for page interactions (BasePage, HomePage, OrderPage, ContractPage, etc.)
- **Fixtures**: Reusable setup/teardown logic (authentication, test data, API mocking)
- **Utilities**: Helper functions for calculations, API calls, assertions, and data management
- **Configuration**: Environment setup, credentials management, browser selection

### 2. External System Interfaces

- **SAP Orders API**: REST endpoint for order creation and retrieval
- **CRM System**: Contract storage and retrieval interface
- **Backend API**: Application business logic and data persistence
- **HTML/JSON Reporting**: Output formats for test results
- **Slack Webhook**: Integration for result notifications

### 3. Key Data Structures

```typescript
// Test data structure
interface TestOrder {
  id: string;
  productId: string;
  quantity: number;
  basePrice: number;
  volumeDiscount?: number;
  taxRate: number;
  expectedTotal: number;
  customerName: string;
}

// Test result structure
interface TestResult {
  testId: string;
  category: 'sanity' | 'integration' | 'formula' | 'e2e';
  passed: boolean;
  duration: number;
  screenshot?: string;
  video?: string;
  errorMessage?: string;
  timestamp: ISO8601String;
}

// Environment configuration
interface EnvironmentConfig {
  baseURL: string;
  readOnly: boolean;
  useExistingData: boolean;
  credentialsFile: string;
  allowedTestTags: string[];
  testEnv: 'preprod' | 'production';
}
```

---

## Data Models

### 1. Test Data Models

**TestOrder Model**:
- Product information (ID, name, base price)
- Quantity
- Calculated values (discount, tax, total)
- Expected results for formula validation

**TestCustomer Model**:
- Customer ID
- Name
- Email
- Account type (for multi-tier pricing)

**TestContract Model**:
- Contract ID
- Associated order ID
- Status (draft, signed, active)
- Signature fields

**TestProduct Model**:
- Product ID
- Name
- Base price
- Price tier
- Category

### 2. Calculation Data Models

**PriceCalculation**:
- Base price: Currency value
- Quantity: Non-negative integer
- Volume discount: Percentage (0% or 15% based on quantity)
- Tax rate: Percentage (15%)
- Result: Currency value with ±$0.01 tolerance

**CalculationResult**:
- Input parameters
- Expected value
- Actual value
- Tolerance
- Precision (number of decimal places)
- Variance

### 3. Test Execution Data Models

**TestSuiteRun**:
- Execution date and time
- Environment (preprod/production)
- Category breakdown (sanity, integration, formulas, e2e)
- Total duration
- Pass/fail counts
- Test results (array of TestResult)

**TestFailureReport**:
- Test ID
- Category
- Failure reason
- Error message
- Screenshot URL
- Video URL
- Execution timestamp

---

## Configuration & Utilities

### Playwright Configuration

```typescript
// playwright.config.ts (simplified for readability)
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e/specs',
  
  // Timeouts
  timeout: 30000,           // 30s per test
  expect: { timeout: 5000 }, // 5s per assertion
  
  // Execution
  fullyParallel: true,
  workers: process.env.CI ? 1 : 4, // 1 in CI, 4 locally
  retries: process.env.CI ? 2 : 0,
  
  // Browser configuration
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },

  // Web server
  webServer: {
    command: 'npm run start',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
});
```

### Calculation Helpers

```typescript
// e2e/utils/calculation-helpers.ts
export const calculatePrice = (basePrice: number, quantity: number): number => {
  // Business rule: Volume discount for 50+ units
  const volumeDiscount = quantity >= 50 ? 0.15 : 0;
  const subtotal = basePrice * quantity * (1 - volumeDiscount);

  // Business rule: 15% tax
  const taxRate = 0.15;
  const total = subtotal * (1 + taxRate);

  return Math.round(total * 100) / 100; // Round to 2 decimals
};

export const calculateDiscount = (basePrice: number, quantity: number): number => {
  return quantity >= 50 ? basePrice * quantity * 0.15 : 0;
};

export const validateFormulaResult = (
  actual: number,
  expected: number,
  tolerance: number = 0.01 // $0.01 tolerance for rounding
): boolean => {
  return Math.abs(actual - expected) <= tolerance;
};
```

---

## Error Handling

### 1. Test Failure Scenarios

**API Timeout**:
- Error: API does not respond within 10 seconds
- Handling: Test fails with timeout error message including API endpoint
- Recovery: User can retry or investigate API availability

**External Service Unavailable**:
- Error: SAP, CRM, or backend API returns 500+ status code
- Handling: Application displays error message to user, test captures screenshot
- Recovery: Test fails but logs indicate specific service issue

**Calculation Error**:
- Error: Calculated value exceeds tolerance (±$0.01)
- Handling: Test fails with actual vs expected values shown
- Recovery: Formula validation logic or calculation helpers need review

**Test Data Conflict**:
- Error: Test attempts to create duplicate test data
- Handling: Test fails with "Data already exists" error
- Recovery: Cleanup logic should remove conflicting data

**Authentication Failure**:
- Error: Test credentials are invalid or expired
- Handling: Test fails at fixture setup stage
- Recovery: Credentials need refresh or re-validation

**Console Error Detection**:
- Error: JavaScript error detected during page load
- Handling: Test fails immediately with console error message
- Recovery: Frontend code needs debugging

**Environment Mismatch**:
- Error: Test attempts data modification in production environment
- Handling: Test fails with "Data modification not allowed in production" error
- Recovery: Ensure TEST_ENV variable is correctly set

### 2. Recovery Mechanisms

- **Automatic Retry**: Failed tests automatically retry 2 times in CI/CD (1 time locally)
- **Fixture Rollback**: If test fails, fixtures clean up test data even on failure
- **Screenshot Capture**: Failure screenshot helps debug state at failure point
- **Video Recording**: Complete test execution video available for investigation
- **Error Logging**: Detailed error messages logged to console and report

### 3. Graceful Degradation

- Application errors should not crash the entire test suite
- Individual test failures should not prevent other tests from running
- Parallel tests should be isolated so one failure doesn't affect others
- Report generation should work even if some tests fail

---

## Testing Strategy

### 1. Test Coverage Strategy

**Sanity Tests** (Quick feedback):
- Page loading validation
- Navigation functionality
- Console error detection
- Expected to catch basic deployment issues
- Run time: < 2 minutes

**Integration Tests** (External system verification):
- SAP order creation and retrieval
- CRM contract management
- Backend API communication
- Error handling for API failures
- Run time: < 3 minutes

**Formula Tests** (Business logic validation):
- Price calculations (base price, quantity combinations)
- Volume discount application
- Tax calculation
- Rounding precision
- Multiple price tiers and scenarios
- Run time: < 4 minutes

**E2E Tests** (Complete workflows):
- Order creation to contract generation
- User registration to profile completion
- End-to-end business processes
- Data persistence across systems
- Run time: < 5 minutes

### 2. Test Prioritization

1. **Critical Path**: Sanity tests run first (fastest feedback)
2. **Core Functionality**: Integration tests run in parallel with sanity
3. **Business Rules**: Formula tests run in parallel
4. **User Scenarios**: E2E tests run last (longer execution time)

### 3. Parallel Execution Strategy

- **Local Development**: 4 workers for developer productivity
- **CI/CD Pipeline**: 1 worker to avoid resource contention
- **Test Isolation**: Each test has own data; no shared state
- **Ordering**: Test order should not affect outcomes

### 4. Test Data Strategy

- **Centralized**: All test data in test-data.ts and test-scenarios.ts
- **Parameterized**: Support multiple scenarios (different product types, quantities)
- **Realistic**: Use production-like data shapes and sizes
- **Non-sensitive**: No real personal data, real credentials, or sensitive info
- **Environment-aware**: Different data for preprod vs production

### 5. Assertion Strategy

- **Page Object Assertions**: Methods like `expectOrderCreated()` encapsulate assertions
- **Custom Assertions**: Helpers for common checks (API response, element visibility, calculation)
- **Tolerance-based**: Allow acceptable variance for calculations (±$0.01)
- **Meaningful Messages**: Error messages should clearly indicate what failed and why

### 6. Timeout Strategy

- **Global Test Timeout**: 30 seconds per test
- **Element Action Timeout**: 10 seconds for clicks, fills, waits
- **Assertion Timeout**: 5 seconds for assertions
- **API Wait Timeout**: 10 seconds for external API responses
- **Override Capability**: Individual tests can customize timeouts as needed

### 7. Browser Coverage Strategy

- **Primary**: Chromium (default)
- **Secondary**: Firefox (detect browser-specific issues)
- **Tertiary**: WebKit (Safari compatibility)
- **Parallelization**: Run all three browsers in parallel for comprehensive coverage

---

## Error Scenarios & Recovery

```typescript
// e2e/utils/assertion-helpers.ts
export class TestAssertions {
  // API timeout handling
  static async assertAPIResponse(
    page: Page,
    pattern: string | RegExp,
    timeout = 10000
  ) {
    try {
      const response = await page.waitForResponse((r) => r.url().match(pattern), {
        timeout,
      });
      return response.ok();
    } catch {
      throw new Error(`API ${pattern} did not respond within ${timeout}ms`);
    }
  }

  // Element visibility with retry
  static async assertElementVisible(
    page: Page,
    selector: string,
    retry = 3
  ) {
    for (let i = 0; i < retry; i++) {
      try {
        await page.waitForSelector(selector, { timeout: 2000 });
        return true;
      } catch {
        if (i === retry - 1) throw new Error(`Element ${selector} not visible after ${retry} retries`);
        await page.reload();
      }
    }
  }

  // Formula calculation verification
  static assertCalculation(
    actual: number,
    expected: number,
    tolerance: number = 0.01
  ) {
    const passes = Math.abs(actual - expected) <= tolerance;
    if (!passes) {
      throw new Error(
        `Calculation mismatch: expected ${expected}, got ${actual} (tolerance: ±${tolerance})`
      );
    }
  }
}
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Formula Calculation Correctness

*For any* valid basePrice and quantity combination, the calculated total price SHALL equal basePrice × quantity × (1 - volumeDiscount) × (1 + taxRate), where volumeDiscount is 15% for quantity ≥ 50 and 0 otherwise, and taxRate is 15%.

**Validates: Requirements 4.1, 4.2, 4.3, 4.4, 9.1, 9.2, 28.1, 28.2, 28.4**

### Property 2: Calculation Precision and Rounding

*For any* formula calculation with decimal values, the result SHALL be rounded to exactly 2 decimal places and SHALL NOT deviate from the expected value by more than ±$0.01.

**Validates: Requirements 4.4, 28.1, 28.3, 28.4**

### Property 3: SAP Integration Consistency

*For any* order created through the UI, the order SHALL exist in the SAP system with matching order ID and status within 10 seconds of creation, and the order data SHALL be queryable from SAP.

**Validates: Requirements 3.1, 3.4, 3.5**

### Property 4: CRM Integration Consistency

*For any* contract created through the UI, the contract SHALL exist in the CRM system within 10 seconds of creation, and the contract data SHALL match the UI-submitted data.

**Validates: Requirements 3.2, 5.3**

### Property 5: Error Handling and Graceful Degradation

*For any* external API unavailable or timeout scenario, the application SHALL display a user-friendly error message and SHALL NOT crash or display blank screens. The error state SHALL be recoverable by retrying the action.

**Validates: Requirements 3.3, 3.5, 23.1, 23.3, 23.4, 26.3, 26.4**

### Property 6: Test Isolation and Data Independence

*For any* test execution, each test SHALL initialize its own test data and SHALL not depend on or conflict with other tests. When tests run in parallel, test data SHALL remain isolated with no cross-test interference.

**Validates: Requirements 1.5, 13.4, 27.1, 27.2, 27.3**

### Property 7: Console Error Detection and Failure

*For any* page load or user interaction, the test SHALL capture console errors and SHALL fail the test if any console.error() message is detected. The test failure SHALL include the error message in the report.

**Validates: Requirements 2.3, 2.5, 22.1, 22.2, 22.4**

### Property 8: Environment Configuration Enforcement

*For any* test execution with TEST_ENV="preprod", the test suite SHALL allow data creation, modification, and deletion. *For any* test execution with TEST_ENV="production", the test suite SHALL skip all data-modifying tests and SHALL fail with error if data modification is attempted.

**Validates: Requirements 11.1, 11.2, 11.4, 11.5, 25.1, 25.3, 25.4**

### Property 9: Test Fixture Setup and Teardown Consistency

*For any* test requiring authentication, the fixture SHALL verify that authentication completed successfully before test execution begins. *For any* test in pre-production creating test data, cleanup SHALL remove all test-created data after test completion, even if the test failed.

**Validates: Requirements 7.1, 7.2, 7.3, 7.5, 24.2, 24.3, 24.5**

### Property 10: Page Object Model Abstraction

*For any* test using a page object method, the page object SHALL automatically wait for elements to be visible before interaction, the method SHALL complete successfully or fail with a clear error message (no timeout without context), and the selector SHALL not be visible in the test file.

**Validates: Requirements 6.2, 6.3, 6.4, 6.5**

### Property 11: Calculation Helper Function Correctness

*For any* call to a Calculation_Helper function with valid inputs, the function SHALL return a result matching the manually calculated expected value within tolerance. Updates to calculation rules in Calculation_Helpers SHALL automatically propagate to all formula tests.

**Validates: Requirements 9.1, 9.2, 9.3, 9.4, 9.5**

### Property 12: API Mocking and Error Simulation

*For any* API mocking configuration, the test suite SHALL intercept requests matching the specified URL pattern and return the configured response. *For any* mocked error response (e.g., 500, 401, 503), the application SHALL handle it gracefully and display an appropriate error message.

**Validates: Requirements 26.2, 26.3, 26.4, 26.5**

### Property 13: Test Timeout Compliance

*For any* individual test execution, the test SHALL complete within 30 seconds or fail with a timeout error. *For any* element interaction, the page object SHALL wait up to 10 seconds for the element to be visible. *For any* API response wait, the test SHALL wait up to 10 seconds before timing out.

**Validates: Requirements 13.5, 30.1, 30.2, 30.3, 30.5**

### Property 14: Parallel Test Execution Isolation

*For any* parallel test execution with N workers (N ≥ 2), each test SHALL have its own isolated test data, and test results SHALL be identical regardless of execution order or parallelization. Test failures in one worker SHALL not affect tests in other workers.

**Validates: Requirements 13.1, 13.2, 13.3, 13.4, 27.4, 27.5**

### Property 15: Report Completeness on Failure

*For any* test failure, the test suite SHALL automatically capture a screenshot at the failure point and a video recording of the test execution. Screenshots and videos SHALL be stored in the test-results/ directory and SHALL be linked in the HTML failure report.

**Validates: Requirements 2.5, 5.4, 14.1, 14.2, 14.3, 14.4, 15.5**

### Property 16: Browser Compatibility

*For any* test executed on Chromium, Firefox, or WebKit browsers, the test SHALL produce identical results (pass or fail) across all browsers. Browser-specific failures SHALL be reported with the browser name in the error message.

**Validates: Requirements 29.1, 29.2, 29.3**

### Property 17: E2E Workflow Data Persistence

*For any* end-to-end workflow, data created in one step (e.g., order) SHALL be available for use in subsequent steps (e.g., contract pre-fill). The complete workflow SHALL result in transactions recorded in all relevant backend systems (SAP, CRM).

**Validates: Requirements 5.2, 5.3**

### Property 18: Credential Security

*For any* test execution, credentials SHALL be loaded from environment variables or base64-encoded environment variables, never from committed code files. The .env.test file containing local credentials SHALL remain in .gitignore and SHALL never appear in git history.

**Validates: Requirements 12.1, 12.2, 12.3, 12.4, 12.5**

### Property 19: Test Execution Time Bounds

*For any* sanity test execution, tests SHALL complete in less than 2 minutes. *For any* integration test execution, tests SHALL complete in less than 3 minutes. *For any* formula test execution, tests SHALL complete in less than 4 minutes. *For any* e2e test execution, tests SHALL complete in less than 5 minutes. *For any* complete test run (all categories), execution SHALL not exceed 15 minutes.

**Validates: Requirements 1.2, 13.5**

### Property 20: Test Data Parameter Coverage

*For any* scenario requiring parameterized test data, the test suite SHALL include multiple parameter combinations (different product types, quantities, customer segments). Formula tests SHALL test all price tiers, discount thresholds, and tax scenarios.

**Validates: Requirements 4.5, 8.4, 8.5**

---

## Dashboard & Metrics

Example metrics to track:

```json
{
  "executionMetrics": {
    "date": "2024-01-15T10:30:00Z",
    "environment": "preprod",
    "categories": {
      "sanity": { "total": 5, "passed": 5, "failed": 0, "duration": "1m 20s" },
      "integration": { "total": 3, "passed": 3, "failed": 0, "duration": "2m 45s" },
      "formulas": { "total": 8, "passed": 8, "failed": 0, "duration": "3m 10s" },
      "e2e": { "total": 2, "passed": 2, "failed": 0, "duration": "4m 30s" }
    },
    "summary": {
      "totalTests": 18,
      "totalPassed": 18,
      "totalFailed": 0,
      "successRate": "100%",
      "totalDuration": "11m 45s"
    }
  }
}
```

---

## Key Implementation Notes

1. **Minimal Scope by Design**: Only sanity + 2-3 E2E tests ensure fast execution
2. **Page Objects Reduce Fragility**: Changes to UI only require updates in page objects
3. **Calculation Helpers Centralize Logic**: Formula tests validate business rules once
4. **Environment Config Enables Multi-Env**: Same tests run in pre-prod and prod
5. **No Hardcoded Data**: All test data in separate files for easy updates
6. **Clear Reporting**: HTML + JSON reports for both technical and non-technical audiences

---

## Success Criteria

✅ All sanity tests pass (page loads, navigation, basic functionality)
✅ Integration tests verify SAP and CRM communication
✅ Formula tests validate pricing, discounts, and tax calculations  
✅ E2E tests demonstrate complete workflows (order → contract)
✅ Tests run in <15 minutes (all categories combined)
✅ Non-automation testers can modify existing tests
✅ Support specialists can run production tests without creating data

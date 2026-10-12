# KONE CareContract Frontend Sanity Test Suite

This directory contains the Playwright-based test automation framework for the KONE CareContract Customer UI. The suite validates core functionality across two **entirely independent** pre-production environments:

| Label | URL |
|-------|-----|
| ENV1  | `https://pre-konecarecontract.kone.com/` |
| ENV2  | `https://pre-konecarecontract2.kone.com/` |

> **You will always be asked which environment to target before tests run.**  
> Authentication is performed manually — Playwright pauses and you complete login (username, password, and authentication code/MFA) in the visible browser window.

## Quick Start

### 1. Prerequisites

- Node.js 18+ installed
- Repository cloned locally

### 2. Installation

```bash
# Install dependencies (including Playwright)
npm install

# Install Playwright browsers
npx playwright install
```

### 3. Set Up Local Credentials

```bash
# Copy the example credentials file
cp e2e/.env.example .env.test

# Edit .env.test — add your username, password, and (if needed) any static auth secrets
# DO NOT commit .env.test to version control
```

Required `.env.test` variables:

```
# Target environment (optional — overrides the interactive prompt)
# TARGET_ENV=env1   or   TARGET_ENV=env2

# Skip the manual authentication pause (use an existing browser session or stored state)
# SKIP_AUTH=true
```

### 4. Run Your First Test

By default the suite displays an interactive prompt before the run:

```
Select target environment:
  1 → ENV1: https://pre-konecarecontract.kone.com/
  2 → ENV2: https://pre-konecarecontract2.kone.com/
Enter 1 or 2:
```

Then Playwright opens the browser and pauses:

```
Please log in manually in the browser window.
Enter your username, password, and authentication code, then press Enter here to continue.
```

After you complete login and press Enter the tests proceed.

```bash
# Run all tests (interactive prompt + manual auth)
npm run e2e

# Run targeting ENV1 non-interactively, skipping auth (session already exists)
TARGET_ENV=env1 SKIP_AUTH=true npm run e2e

# Run the ordered pre-sanity workflow
npm run e2e:sanity

# Create an opportunity in Salesforce, then login to KCC and validate it
npm run e2e:integration

# Run tests in a specific browser
npm run e2e -- --project=chromium

# Run a specific test file
npm run e2e -- e2e/specs/env2/sanity/login.spec.ts
```

From GitHub Copilot Chat, enter `/run` to trigger the same ordered integration
workflow. The workspace prompt checks that credentials are configured, runs the
suite once, and reports the Salesforce and KCC stage results. Each integration
run clears previous Allure result artifacts so its report contains only that run.
After every completed `e2e:sanity` or `e2e:integration` run, whether passed or
failed, the stakeholder report is generated and opened automatically. Set
`PW_SKIP_REPORT=true` when a run must finish without opening the report. A
failed run still returns a nonzero exit code after the report opens.

### Reuse Auth With Storage State (ENV2)

The ENV2 integration workflow automatically saves and reuses KCC authentication
from `playwright/.auth/env2.json`. It refreshes state that is missing, older
than three hours, or rejected by KCC, so the Elevator and Escalator stages do
not repeat login while the session remains valid.

For standalone ENV2 tests, storage state can also be bootstrapped and enabled
manually:

```bash
# Step 1: Bootstrap and save authenticated state (manual MFA still happens here)
$env:TARGET_ENV="env2"; $env:PW_INCLUDE_SETUP="true"; npm run e2e:auth:bootstrap

# Step 2: Reuse saved state for normal test runs (no repeated login for valid sessions)
$env:TARGET_ENV="env2"; $env:PW_USE_STORAGE_STATE="true"; npm run e2e:auth:reuse
```

Saved state path:

`playwright/.auth/env2.json`

Standalone tests require Step 1 again when the session expires; integration
runs refresh expired state automatically.

### 5. View Test Report

```bash
# Regenerate and reopen the latest stakeholder report
npm run e2e:report

# Open the Playwright technical debugging report
npm run e2e:report:technical
```

Allure is the primary report for Product Owners, Product Directors, delivery
teams, and other stakeholders. The report groups the integration workflow as
`KCC 2.0 Pre Sanity Suite`, ordered under Elevator and Escalator, and includes
the target environment, readable test names, failure categories, and captured evidence. Before a logically
separate run, clear earlier Allure results so executions are not mixed:

```bash
npm run allure:clean
npm run e2e
npm run e2e:report
```

---

## Test Suite Structure

```
e2e/
├── specs/
│   ├── env1/setup/          # ENV1 authentication bootstrap
│   └── env2/
│       ├── setup/           # KCC and Salesforce auth bootstrap
│       └── sanity/          # Active pre-sanity scenarios
├── pages/                   # Shared and environment-specific page objects
├── fixtures/
│   └── kcc-auth.fixture.ts  # ENV2 authenticated-page fixture
├── utils/                   # TOTP and Salesforce handoff helpers
├── scripts/
│   └── run-env2-integration.mjs
└── config/                  # Environment and credential loading
```

---

## Test Categories

### Sanity Tests (Fast Feedback)
**Run time**: < 2 minutes  
**Purpose**: Quick health checks for deployment validation  
**Use when**: You need fast feedback on deployment success

```bash
npm run e2e:sanity
```

**What it tests**:
- Creates the required Salesforce opportunities in sequence
- Validates Elevator and Escalator pre-sanity flows in KCC
- Reuses valid KCC authentication state between ordered stages
- Stops dependent stages after a failure

### Integration Tests (External System Validation)
**Run time**: < 3 minutes  
**Purpose**: Verify the Salesforce-to-KCC opportunity workflow
**Use when**: You need to validate system integrations

```bash
npm run e2e:integration
```

**What it tests**:
- Creates a maintenance opportunity through the Salesforce UI
- Passes the generated opportunity name to the KCC stage
- Logs in to KCC, synchronizes and refreshes opportunities
- Finds the created opportunity and links its first contact and role

The stages are ordered Playwright projects. If Salesforce creation or the
runtime data handoff fails, the KCC stage does not run. Add future ordered
stages as dependent projects in `playwright.config.ts`.

## Common Tasks

### Writing Your First Test

1. Add the scenario under `e2e/specs/env2/sanity/`.
2. Reuse or extend an ENV2 page object under `e2e/pages/env2/`.
3. Keep selectors in page objects and assertions in the spec.
4. Add ordered dependencies in `playwright.config.ts` when a stage consumes data from another stage.

### Modifying an Existing Test

1. **Find the test file** in `e2e/specs/[category]/`
2. **Update the test** - keep page interactions in page objects only
3. **Update the page object** if you need new selectors or methods
4. **Run the test** to verify:

```bash
npx playwright test --grep "test name"
```

### Adding a New Page Object

1. **Create** `e2e/pages/[feature].page.ts`
2. **Inherit** from BasePage
3. **Add selectors** as private properties
4. **Add methods** for user actions (click, fill, submit, etc.)
5. **Add assertions** for verification (expectVisible, expectValue, etc.)

Example:
```typescript
import { BasePage } from './base.page';
import { Page } from '@playwright/test';

export class MyPage extends BasePage {
  private selectors = {
    button: '[data-testid="btn-action"]',
    input: '[data-testid="input-field"]',
  };

  async clickAction() {
    await this.click(this.selectors.button);
  }

  async expectVisible() {
    return await this.isVisible(this.selectors.button);
  }
}
```

### Debugging a Failed Test

1. **Run with trace**: 
```bash
npx playwright test --trace on
```

2. **View the trace**:
```bash
npx playwright show-trace trace.zip
```

3. **Check screenshots**: `playwright-report/` folder
4. **Check videos**: `test-results/` folder
5. **Review error in report**: `npm run e2e:report`

### Running Tests in Different Environments

**Pre-production** (default):
```bash
TEST_ENV=preprod npm run e2e
```

**Production** (read-only):
```bash
TEST_ENV=production npm run e2e:sanity
```

---

## Test Execution

### Local Development

```bash
# All tests, 4 parallel workers
npm run e2e

# Specific category
npm run e2e:sanity
npm run e2e:integration

# Single browser
npm run e2e -- --project=chromium

# With debugging
npm run e2e -- --debug
```

### CI/CD Pipeline

Tests automatically run with:
- 1 parallel worker (to avoid resource contention)
- Automatic retries for flaky tests
- Screenshots and videos on failure
- Slack notifications on completion

---

## Reports

### Allure Report (Stakeholder View)

```bash
npm run e2e:report
```

Use these report sections:

- **Overview** shows pass rate, duration, environment, and overall result.
- **Suites** explains which business scenarios passed or failed.
- **Categories** groups failures by likely cause: authentication, integration,
  unavailable UI, timeout, test data, or an unexpected business outcome.
- **Timeline** highlights slow scenarios and execution order.
- Failed tests include the error, screenshot, video, and Playwright trace so QA
  and engineering can investigate the evidence behind the summary.

To share a report, publish the complete `allure-report/` directory through the
CI system or static report hosting. The `index.html` file does not work alone.

Test authors should use outcome-focused titles and `test.step()` descriptions
written as user actions, such as `Search for the Salesforce opportunity` and
`Link the selected contact and role`. Never include passwords, tokens, TOTP
secrets, or personal data in report titles, steps, parameters, or attachments.

### Playwright Report (Technical View)

```bash
npm run e2e:report:technical
```

Use this report for locator, trace, network, and action-level debugging.

### JSON Report (For Integration)
Generated at: `test-results/results.json`
- Structured format for dashboard integration
- Includes metadata (date, environment, category)
- Statistics (total, passed, failed, skipped)

### Test Results Folder
- `allure-results/` - raw Allure run data
- `allure-report/` - generated stakeholder report
- `playwright-report/` - technical HTML report
- `test-results/` - JSON report + screenshots/videos

---

## Troubleshooting

### Tests Timeout (30 second timeout exceeded)

**Cause**: Test is slower than configured timeout
**Solution**: 
1. Check if waiting for slow element
2. Increase timeout for specific test: `test.setTimeout(60000)`
3. Check if API is responding slowly

### Element Not Found

**Cause**: Selector doesn't match any element
**Solution**:
1. Verify element is visible in browser
2. Check if data-testid attribute exists
3. Use Playwright Inspector: `npx playwright test --debug`
4. Update selector in page object

### Flaky Tests (Intermittent Failures)

**Cause**: Race condition or timing issue
**Solution**:
1. Use explicit waits (waitForElement, waitForAPIResponse)
2. Avoid hardcoded delays (sleep)
3. Ensure test data is isolated
4. Check for console errors

### API Timeouts

**Cause**: Backend API not responding within 10 seconds
**Solution**:
1. Check API server is running
2. Verify network connectivity
3. Check API logs for errors
4. Increase timeout if API is slow: `{ timeout: 15000 }`

### Credentials Not Found

**Cause**: .env.test file missing or incomplete
**Solution**:
1. Copy `.env.example` to `.env.test`
2. Fill in your test credentials
3. Verify .env.test is NOT in git
4. Reload shell environment: `source .env.test` (Linux/Mac) or restart PowerShell (Windows)

---

## Environment Configuration

### Pre-Production (TEST_ENV=preprod)

Default configuration for QA team testing.

**Features**:
- ✅ Create test data
- ✅ Modify test data
- ✅ Delete test data after tests
- ✅ All test categories (sanity, integration, formulas, e2e)
- ✅ API mocking for error scenarios

**Restriction**: None - full testing capabilities

### Production (TEST_ENV=production)

Read-only configuration for support team verification.

**Features**:
- ✅ Sanity tests only
- ✅ Read-only credentials
- ✅ Use existing data (no creation)
- ✅ No test data cleanup
- ❌ No data modification tests
- ❌ No integration/formula/e2e tests

**Restriction**: Data modification not allowed

---

## Best Practices

### 1. Test Isolation
- Each test should be independent
- No shared state between tests
- Tests must work in any order
- Tests can run in parallel

### 2. Page Objects
- Keep selectors in page objects
- Don't expose selectors in tests
- Use descriptive method names
- Add implicit waits to page object methods

### 3. Test Data
- Use test data constants, not hardcoded values
- Parameterize tests for multiple scenarios
- Clean up after tests in pre-production
- Use realistic data (but no real customer data)

### 4. Assertions
- One assertion = one thing to verify
- Use custom assertions for complex checks
- Include error context in assertions
- Fail fast on the first assertion

### 5. Documentation
- Add comments explaining why, not what
- Document non-obvious test logic
- Reference requirements in tests
- Keep README updated

---

## Support and Questions

For questions or issues:

1. **Check the troubleshooting section** above
2. **Review test examples** in `e2e/specs/`
3. **Read Playwright docs**: https://playwright.dev
4. **Contact QA team lead**: [email/contact]

---

## Additional Resources

- [Playwright Documentation](https://playwright.dev)
- [Page Object Model Pattern](TEMPLATE_PAGE_OBJECT.ts)
- [Beginner Test Template](TEMPLATE_TEST.ts)
- [Onboarding Checklist](ONBOARDING.md)
- [Formula Test Guide](FORMULA_TEST_GUIDE.md)

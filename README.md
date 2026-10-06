# KONE TCoE - Playwright Test Automation Framework

A Page Object Model (POM) based Playwright framework with Allure reporting, reusable utilities, and structured test organisation.

---

## Table of Contents

- [Integrated KCC Sanity Suite](#integrated-kcc-sanity-suite)
- [Project Structure](#project-structure)
- [Setup](#setup)
- [Configuration](#configuration)
- [Test Data](#test-data)
- [Running Tests](#running-tests)
- [Allure Reports](#allure-reports)
- [XRAY Integration](#xray-integration)
- [Framework Architecture](#framework-architecture)
  - [Pages](#pages)
  - [Flows](#flows)
  - [Fixtures](#fixtures)
  - [Utils](#utils)
- [Utils Method Reference](#utils-method-reference)
- [Step-by-Step: Adding a New Page](#step-by-step-adding-a-new-page)
- [Step-by-Step: Adding a New Flow](#step-by-step-adding-a-new-flow)
- [Step-by-Step: Writing a Test](#step-by-step-writing-a-test)
- [Password Encryption](#password-encryption)
- [Local MCP (Optional)](#local-mcp-optional)
- [AI Agent — Test Generation Pipeline](#ai-agent--test-generation-pipeline)
  - [Overview](#overview)
  - [Pipeline Utilities (utils/ai-agent/)](#pipeline-utilities-utilsai-agent)
  - [Configuration](#configuration-1)
  - [Step 1 — Generate a Spec File from Jira/XRAY](#step-1--generate-a-spec-file-from-jiraxray)
  - [Step 2 — Generate Test Scripts with TCoE-SMART ScriptGenerator Agent](#step-2--generate-test-scripts-with-tcoe-smart-scriptgenerator-agent)
  - [Step 3 — Validate Generated Files](#step-3--validate-generated-files)
  - [Step 4 — Run and Auto-Heal](#step-4--run-and-auto-heal)
  - [Batch Generation](#batch-generation)
  - [Quick Reference — Commands](#quick-reference--commands)

---

## Integrated KCC Sanity Suite

The KCC CareContract suite is integrated as an independent package under
`kcc-sanity/`. The existing TCoE tests, configuration, commands, agents, and
reporting remain unchanged.

```bash
# Install the KCC package and Playwright browsers
npm run kcc:install
npm run kcc:playwright:install

# Run the same KCC workflows exposed by the original framework
npm run kcc:e2e
npm run kcc:e2e:sanity
npm run kcc:e2e:integration
npm run kcc:e2e:formulas
npm run kcc:e2e:e2e
```

The `/run` Copilot prompt executes the ordered Salesforce-to-KCC integration
workflow once. Shared QA credentials are committed only in encrypted form at
`kcc-sanity/test-data/qa.credentials.json`. Set `ENCRYPTION_KEY` locally or as
a GitHub Actions secret to unlock them. Plaintext overrides may remain in
`kcc-sanity/.env` or `kcc-sanity/.env.test`; these files are excluded from Git.
Rotate the encrypted vault after changing a local credential with:

```bash
npm run kcc:credentials:encrypt
```

KCC results are written to the existing root Allure pipeline and can be
generated with:

```bash
npm run kcc:e2e:report
```

See [kcc-sanity/README.md](kcc-sanity/README.md) for the complete KCC workflow
and environment documentation.

---

## Project Structure

```
├── .github/                      # Repo workflows and agent configuration
├── .playwright-mcp/              # Local MCP runtime artifacts/config
├── .vscode/                      # Workspace settings (includes MCP config)
├── allure-report/                # Generated Allure HTML report
├── allure-results/               # Raw Allure result files
├── branding/                     # Report/theme branding assets
├── fixtures/                     # Playwright fixtures
│   └── test.fixture.ts
├── flows/                        # Reusable user journey flows
├── kcc-sanity/                   # Integrated KCC suite (isolated package)
├── pages/                        # Page Object Model classes
├── reports/                      # Additional report exports
├── specs/                        # Spec assets / legacy specs
├── TCoE-playwright-mcp/          # Optional local MCP source clone (ignored in parent repo)
├── test-data/                    # Environment and business test data
├── test-results/                 # Playwright run output
├── tests/                        # Executable test suites
├── utils/                        # Framework utilities and scripts
├── package.json                  # NPM scripts and dependencies
├── package-lock.json             # Locked dependency graph
├── playwright.config.ts          # Playwright configuration
└── README.md                     # Project documentation
```

---

## Setup

> **Recommended:** Use **Visual Studio Code** as your IDE for the best development experience with this framework.

**Install dependencies:**
```bash
npm install
```

**Install Playwright browsers:**
```bash
npx playwright install
```

## Configuration

All configuration is in `playwright.config.ts`. Key settings:

| Setting | Value | Description |
|---|---|---|
| `testDir` | `./tests` | Playwright auto-discovers all `*.spec.ts` files here |
| `fullyParallel` | `true` | Tests run in parallel by default |
| `retries` | `2` on CI / `0` locally | Failed tests are retried on CI |
| `workers` | `1` on CI / auto locally | Number of parallel workers |
| `baseURL` | from `env.json` | Base URL for all `page.goto()` calls |
| `trace` | `on-first-retry` | Trace recorded when a test is retried |
| `screenshot` | `only-on-failure` | Screenshot captured on test failure |
| `video` | `retain-on-failure` | Video kept only when a test fails |

**To change the base URL**, update `test-data/env.json`:
```json
{
  "config": {
    "baseURL": "https://your-app.com"
  }
}
```

**To enable Firefox or WebKit**, uncomment the relevant project in `playwright.config.ts`:
```typescript
projects: [
  { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  { name: 'firefox',  use: { ...devices['Desktop Firefox'] } },
  { name: 'webkit',   use: { ...devices['Desktop Safari'] } },
]
```

---

## Test Data

Test data lives in `test-data/` and is imported via the centralised `dataReader.ts`.

**`test-data/env.json`** — environment config and user credentials (passwords are encrypted — see [Password Encryption](#password-encryption)):
```json
{
  "config": {
    "baseURL": "https://test.salesforce.com"
  },
  "users": {
    "User1": {
      "username": "user@example.com",
      "password": "ENC:<iv>:<authTag>:<ciphertext>"
    },
    "invalidUser": {
      "username": "wrong",
      "password": "wrong123"
    }
  }
}
```

> Passwords prefixed with `ENC:` are automatically decrypted at runtime by `dataReader.ts`. Plain-text values (e.g. `invalidUser`) are passed through unchanged.

**Accessing test data in tests or flows:**
```typescript
import { testData } from '../utils/dataReader';

const user = testData.env.users.User1;   // password is already decrypted
const baseURL = testData.env.config.baseURL;
```

**Adding new test data:**
1. Add values to `test-data/env.json` or `test-data/products.json`
2. Access via `testData.env.<your-key>` or `testData.products.<your-key>`
3. For any new `password` field, encrypt it first (see [Password Encryption](#password-encryption))

---

## Running Tests

### Run all tests (recommended)
Runs all tests, generates the Allure report, and opens it automatically:
```bash
npm test
```

### Run a single test file
Runs the specified file, generates the Allure report, and opens it automatically:
```bash
npm run test:single tests/smoke/login.spec.ts
```

### Run tests without report generation
```bash
npx playwright test
```

### Run a specific test file directly
```bash
npx playwright test tests/smoke/login.spec.ts
```

### Run tests matching a title
```bash
npx playwright test --grep "should login successfully"
```

### Run tests in headed mode (see the browser)
```bash
npx playwright test --headed
```

### Run tests in a specific browser
```bash
npx playwright test --project=firefox
npx playwright test --project=webkit
npx playwright test --project=chromium
```

### Run tests in debug mode
```bash
npx playwright test --debug
```

### Run tests in UI mode (interactive)
```bash
npx playwright test --ui
```

---

## Allure Reports

### Generate and open report
```bash
npm run allure:report
npm run allure:open
```

### Only generate (no browser open)
```bash
npm run allure:generate
```

### Reports include
- **Pass/fail status** for each test
- **Step-by-step logs** for every action and assertion
- **Screenshots** attached on failure
- **Duration trends** across runs
- **History trends** — pass/fail rate over time
- **Retry trends** — flakiness tracking

> Reports accumulate history across runs automatically. Run tests multiple times to see trends build up.

---

## XRAY Integration

This framework integrates with **XRAY Cloud** using a custom Playwright reporter.

- Reporter file: `utils/xray-cloud-reporter.js`
- Registered in: `playwright.config.ts`
- Test-to-XRAY mapping: Playwright test tags (e.g. `@COTC-2886`)

### XRAY config in `test-data/env.json`

```json
{
  "xray": {
    "enabled": true,
    "cloudApiBase": "https://xray.cloud.getxray.app/api/v2",
    "projectKey": "COTC",
    "testExecutionKey": "COTC-2887",
    "updateCondition": "always",
    "executionName": "Regression Tests",
    "failIfMissingTestKey": true
  }
}
```

Field behavior:
- `enabled`: Turn XRAY export on/off
- `cloudApiBase`: XRAY Cloud API base URL
- `projectKey`: Jira/XRAY project key
- `testExecutionKey`: Existing XRAY Test Execution issue key to update (optional)
- `updateCondition`: Controls when results are exported (`always`, `onFailure`, `onSuccess`, `never`)
- `executionName`: Custom execution summary name sent to XRAY (falls back to timestamped default if empty/missing)
- `failIfMissingTestKey`: If `true`, run fails when a test has no XRAY tag

### Tag tests with XRAY Test issue keys

Use tags on every test case. The reporter supports single IDs and multiple IDs (including comma-separated values).

```typescript
test('should display the login page', { tag: ['@COTC-2886'] }, async ({ loginPage }) => {
  await expect(loginPage.usernameInput).toBeVisible();
});
```

Multiple IDs as separate tags:

```typescript
test('should display the login page', { tag: ['@COTC-2886', '@COTC-2887'] }, async ({ loginPage }) => {
  await expect(loginPage.usernameInput).toBeVisible();
});
```

Multiple IDs in a single comma-separated tag:

```typescript
test('should display the login page', { tag: ['@COTC-2886,@COTC-2887'] }, async ({ loginPage }) => {
  await expect(loginPage.usernameInput).toBeVisible();
});
```

When multiple XRAY IDs are provided, one result entry is exported per XRAY test ID for that Playwright test.

### Required environment variables

Set these before execution:

```powershell
$env:ENCRYPTION_KEY="your-encryption-key"
$env:XRAY_CLIENT_ID="your-xray-client-id"
$env:XRAY_CLIENT_SECRET="your-xray-client-secret"
```

### Run examples

Run all tests (and export to XRAY based on `updateCondition`):

```bash
npm test
```

Run only one test in a spec:

```bash
npx playwright test tests/smoke/login.spec.ts --grep "^should display the login page$"
```

### GitHub Actions behavior

Workflow file: `.github/workflows/playwright.yml`

- Test step runs `npm test`
- Uses secrets: `ENCRYPTION_KEY`, `XRAY_CLIENT_ID`, `XRAY_CLIENT_SECRET`
- Uploads artifacts on every run (`if: always()`):
  - `allure-report/`
  - `allure-results/`
  - `playwright-report/`

This is CI-friendly and works on GitHub-hosted runners.

---

## Framework Architecture

### Pages

Pages represent individual UI screens. They hold **locators** and **page-level actions**.

- Extend `BasePage` (`pages/base.page.ts`)
- All actions delegate to `Utils` methods
- Never put assertions or multi-page logic here

**Available pages:**

| File | Description |
|---|---|
| `pages/base.page.ts` | Shared navigation and load helpers inherited by all pages |
| `pages/login.page.ts` | Salesforce login page — username/password inputs, login button, error message, forgot password |
| `pages/home.page.ts` | Salesforce Home page — home marker visibility, global search input |

**Example — `pages/login.page.ts`:**
```typescript
import { Page, Locator } from '@playwright/test';
import { BasePage } from './base.page';
import { Utils } from '../utils/Util';

export class LoginPage extends BasePage {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;

  constructor(page: Page) {
    super(page);
    this.usernameInput = page.locator('#username');
    this.passwordInput = page.locator('#password');
    this.loginButton   = page.locator('#Login');
  }

  async fillUsername(username: string) {
    await Utils.fill(this.usernameInput, username, 'Username input');
  }

  async fillPassword(password: string) {
    await Utils.fill(this.passwordInput, password, 'Password input');
  }

  async clickLogin() {
    await Utils.click(this.loginButton, 'Login button');
  }
}
```

---

### Flows

Flows combine actions across one or more pages to represent a **complete user journey**. They keep tests clean and readable.

- Stored in `flows/`
- Import page objects and `testData`
- Called from tests

**Available flows:**

| File | Function | Description |
|---|---|---|
| `flows/login.flow.ts` | `loginAsUser1(page)` | Full login with User1 credentials and home page assertion |
| `flows/login.flow.ts` | `attemptLogin(page, username, password)` | Login without asserting success — use for error state tests |
| `flows/login.flow.ts` | `loginWithInvalidCredentialsAndAssertError(page)` | Login with invalid credentials and assert error message |
| `flows/home.flow.ts` | `verifyHomeLanding(page)` | Assert the Salesforce Home page has loaded after login |
| `flows/home.flow.ts` | `runHomeSearch(page, keyword)` | Verify global search is visible and trigger a search |

**Example — `flows/login.flow.ts`:**
```typescript
import { Page } from '@playwright/test';
import { LoginPage } from '../pages/login.page';
import { testData } from '../utils/dataReader';

export async function loginAsUser1(page: Page) {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(
    testData.env.users.User1.username,
    testData.env.users.User1.password  // auto-decrypted by dataReader
  );
  await loginPage.assertLoggedIn();
}
```

---

### Fixtures

Fixtures extend Playwright's `test` with pre-built page objects so tests can use them directly via destructuring.

**`fixtures/test.fixture.ts`:**
```typescript
import { test as base } from '@playwright/test';
import { LoginPage } from '../pages/login.page';

type Pages = {
  loginPage: LoginPage;
};

export const test = base.extend<Pages>({
  loginPage: async ({ page }, use) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await use(loginPage);
  },
});
```

**In tests, import `test` from the fixture — not from Playwright directly:**
```typescript
import { test, expect } from '../../fixtures/test.fixture';

test('should display the login page', async ({ loginPage }) => {
  await Utils.assertVisible(loginPage.usernameInput, 'Username input');
});
```

---

### Utils

`utils/Util.ts` provides all reusable Playwright interactions. Every method:
- Logs an **Allure step** on success
- Attaches a **full-page screenshot** to the Allure report on failure
- Throws a **descriptive error** with the root cause

**Import Utils:**
```typescript
import { Utils } from '../utils/Util';
```

---

## Utils Method Reference

### Actions

| Method | Signature | Description |
|---|---|---|
| `navigateTo` | `(page, url)` | Navigate to a URL |
| `click` | `(locator, elementName)` | Click an element |
| `doubleClick` | `(locator, elementName)` | Double-click an element |
| `fill` | `(locator, value, elementName)` | Clear and fill an input field |
| `selectOption` | `(locator, value, elementName)` | Select a dropdown option by value |
| `check` | `(locator, elementName)` | Check a checkbox |
| `uncheck` | `(locator, elementName)` | Uncheck a checkbox |
| `hover` | `(locator, elementName)` | Hover over an element |
| `pressKey` | `(locator, key, elementName)` | Press a keyboard key (e.g. `'Enter'`, `'Tab'`) |
| `scrollIntoView` | `(locator, elementName)` | Scroll an element into the viewport |
| `uploadFile` | `(locator, filePath, elementName)` | Upload a file via an input |

### Getters

| Method | Signature | Returns | Description |
|---|---|---|---|
| `getText` | `(locator, elementName)` | `Promise<string>` | Get visible text content |
| `getInputValue` | `(locator, elementName)` | `Promise<string>` | Get value of an input field |
| `getAttribute` | `(locator, attributeName, elementName)` | `Promise<string>` | Get an HTML attribute value |
| `isVisible` | `(locator)` | `Promise<boolean>` | Check if element is visible |
| `isEnabled` | `(locator)` | `Promise<boolean>` | Check if element is enabled |
| `isChecked` | `(locator)` | `Promise<boolean>` | Check if checkbox is checked |

### Waits

| Method | Signature | Description |
|---|---|---|
| `waitForVisible` | `(locator, elementName, timeout?)` | Wait until element is visible (default 30s) |
| `waitForHidden` | `(locator, elementName, timeout?)` | Wait until element is hidden or detached from DOM (default 30s) |
| `waitForInvisible` | `(locator, elementName, timeout?)` | Wait until element is not visible in the viewport (default 30s) |
| `waitForURL` | `(page, urlPattern, timeout?)` | Wait until URL matches string or regex (default 30s) |

### Assertions

| Method | Signature | Description |
|---|---|---|
| `assertVisible` | `(locator, elementName)` | Assert element is visible |
| `assertNotVisible` | `(locator, elementName)` | Assert element is hidden |
| `assertContainsText` | `(locator, expectedText, elementName)` | Assert element contains text |
| `assertEqualText` | `(locator, expectedText, elementName)` | Assert element text exactly matches |
| `assertInputValue` | `(locator, expectedValue, elementName)` | Assert input field value |
| `assertEnabled` | `(locator, elementName)` | Assert element is enabled |
| `assertDisabled` | `(locator, elementName)` | Assert element is disabled |
| `assertChecked` | `(locator, elementName)` | Assert checkbox is checked |
| `assertCount` | `(locator, count, elementName)` | Assert number of matching elements |
| `assertAttribute` | `(locator, attributeName, expectedValue, elementName)` | Assert an HTML attribute value |
| `assertURL` | `(page, expectedURL)` | Assert current page URL |
| `assertTitle` | `(page, expectedTitle)` | Assert current page title |

---

## Step-by-Step: Adding a New Page

1. **Create the page file** in `pages/`:

```typescript
// pages/checkout.page.ts
import { Page, Locator } from '@playwright/test';
import { BasePage } from './base.page';
import { Utils } from '../utils/Util';

export class CheckoutPage extends BasePage {
  readonly placeOrderButton: Locator;
  readonly orderConfirmation: Locator;

  constructor(page: Page) {
    super(page);
    this.placeOrderButton  = page.locator('#place-order');
    this.orderConfirmation = page.locator('.order-confirmation');
  }

  async placeOrder() {
    await Utils.click(this.placeOrderButton, 'Place Order button');
  }

  async assertOrderConfirmed() {
    await Utils.assertVisible(this.orderConfirmation, 'Order confirmation message');
  }
}
```

2. **Register it in the fixture** (`fixtures/test.fixture.ts`) if needed in multiple tests:

```typescript
import { CheckoutPage } from '../pages/checkout.page';

type Pages = {
  loginPage: LoginPage;
  checkoutPage: CheckoutPage;
};

export const test = base.extend<Pages>({
  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },
});
```

---

## Step-by-Step: Adding a New Flow

Create a function in `flows/` that chains page actions:

```typescript
// flows/checkout.flow.ts
import { Page } from '@playwright/test';
import { CheckoutPage } from '../pages/checkout.page';

export async function completeCheckout(page: Page) {
  const checkoutPage = new CheckoutPage(page);
  await checkoutPage.placeOrder();
  await checkoutPage.assertOrderConfirmed();
}
```

---

## Step-by-Step: Writing a Test

1. **Create the spec file** under `tests/<feature>/`:

```typescript
// tests/smoke/checkout.spec.ts
import { test } from '../../fixtures/test.fixture';
import { loginAsUser1 } from '../../flows/login.flow';
import { completeCheckout } from '../../flows/checkout.flow';
import { Utils } from '../../utils/Util';

test.describe('Checkout', () => {

  test('should complete checkout successfully', async ({ page, checkoutPage }) => {
    // Step 1: Login via flow
    await loginAsUser1(page);

    // Step 2: Navigate to checkout
    await Utils.navigateTo(page, '/checkout');

    // Step 3: Assert page is ready
    await Utils.assertVisible(checkoutPage.placeOrderButton, 'Place Order button');

    // Step 4: Complete checkout via flow
    await completeCheckout(page);
  });

  test('should show order confirmation text', async ({ page, checkoutPage }) => {
    await loginAsUser1(page);
    await Utils.navigateTo(page, '/checkout');
    await checkoutPage.placeOrder();
    await Utils.assertContainsText(
      checkoutPage.orderConfirmation,
      'Your order has been placed',
      'Order confirmation message'
    );
  });

});
```

2. **Run the new test:**
```bash
npm run test:single tests/smoke/checkout.spec.ts
```

3. **View the Allure report** — it opens automatically after the run.

---

## Password Encryption

Passwords in `test-data/env.json` are encrypted using **AES-256-GCM** (authenticated encryption). The encryption key is never stored in the repository — it is read from the `ENCRYPTION_KEY` environment variable at runtime.

### How it works

1. `utils/crypto.ts` provides `encrypt()` and `decrypt()` using Node's built-in `crypto` module — no extra dependencies.
2. `utils/dataReader.ts` auto-decrypts all `password` fields when test data is loaded. Tests and flows always receive plain-text passwords transparently.
3. `utils/encrypt-password.js` is a one-time CLI script used by developers to generate the encrypted value for any plain-text password.

### Setup: set the encryption key

Choose one of the following approaches:

**Option A — Windows User Variable (recommended for local dev, persists across sessions):**
1. Press `Win + R` → type `sysdm.cpl` → OK
2. Go to **Advanced** → **Environment Variables**
3. Under **User variables** → click **New**
4. Name: `ENCRYPTION_KEY`, Value: your secret passphrase
5. Click OK → restart VS Code / terminal

**Option B — PowerShell session only:**
```powershell
$env:ENCRYPTION_KEY = "your-secret-passphrase"
```

**Option C — CI/CD secret (GitHub Actions, Azure DevOps, etc.):**
Store `ENCRYPTION_KEY` as a repository/pipeline secret — injected automatically during test runs.

### Encrypting a password

```bash
npm run encrypt:password -- "MyActualPassword"
```

Output example:
```
Encrypted value — paste this into env.json as the password value:
ENC:3f2a1b...:9c8d7e...:4a5b6c...
```

Paste the `ENC:...` value into `test-data/env.json`:
```json
"User1": {
  "username": "user@salesforce.com",
  "password": "ENC:3f2a1b...:9c8d7e...:4a5b6c..."
}
```

### Security notes

- Never commit `ENCRYPTION_KEY` to the repository.
- Plain-text passwords (no `ENC:` prefix) are still supported as a pass-through — useful for non-sensitive test accounts like `invalidUser`.
- Each encryption call produces a unique output (random IV) even for the same input password.
- AES-256-GCM provides both confidentiality and integrity — tampered ciphertext will be rejected.

---

## Local MCP (Optional)

This section is optional and only needed for users who want MCP features.

This project is configured to launch MCP from the local repository copy, not from `npx`.
The MCP source must come from the KONE repository `https://github.com/konecorp/TCoE-playwright-mcp.git`.

### Current MCP config

The local MCP server is configured in `.vscode/mcp.json`:

```json
{
  "servers": {
    "playwright": {
      "type": "stdio",
      "command": "node",
      "args": ["./TCoE-playwright-mcp/cli.js"]
    }
  }
}
```

### Setup

1. Clone the MCP source into the workspace root:

```bash
git clone https://github.com/konecorp/TCoE-playwright-mcp.git
```

2. Install MCP dependencies only for the local MCP folder:

```bash
npm run mcp:install:deps
```

3. Run the local check:

```bash
npm run mcp:check:local
```

4. Optional local MCP smoke check:

```bash
npm run mcp:help:local
```

MCP starts automatically in VS Code from `.vscode/mcp.json` when MCP tools are used — no manual startup required.

---

## AI Agent — Test Generation Pipeline

This framework includes an end-to-end AI-powered pipeline that fetches test cases from **Jira/XRAY**, generates spec files, and then uses the **TCoE-SMART ScriptGenerator** VS Code Copilot agent to produce fully working Playwright tests — page objects, flows, and test specs — by interacting with the real application via an MCP browser.

### Overview

The pipeline follows four stages:

```
┌──────────────────┐     ┌──────────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  1. generate:spec │ ──▶ │ 2. TCoE-SMART Agent  │ ──▶ │ 3. generate:      │ ──▶ │ 4. generate:run │
│  (Jira → spec)    │     │ (spec → code)        │     │    validate       │     │ (run & heal)    │
└──────────────────┘     └──────────────────────┘     └──────────────────┘     └─────────────────┘
```

1. **`npm run generate:spec`** — Fetches a test case from Jira/XRAY and writes a structured spec file into `specs/`.
2. **TCoE-SMART ScriptGenerator agent** — Reads the spec, launches the MCP browser, discovers real selectors, and writes page objects, flows, and test files to disk.
3. **`npm run generate:validate`** — Validates the generated files against framework conventions.
4. **`npm run generate:run`** — Runs the generated test; if it fails, produces a healing prompt for the `playwright-test-healer` agent.

---

### Pipeline Utilities (utils/ai-agent/)

All pipeline scripts live in `utils/ai-agent/`:

| File | Purpose |
|---|---|
| `config.ts` | Loads configuration from `test-generation-config.json` with environment variable fallback. Validates that all required Jira and XRAY credentials are present. |
| `types.ts` | Shared TypeScript interfaces: `TestStep`, `TestCaseContext`, `StoryContext`, `AgentConfig`, `BatchInput`, etc. |
| `jira-client.ts` | Jira REST API (v2/v3) + XRAY Cloud GraphQL client. Fetches issue details, structured test steps, preconditions, and linked story acceptance criteria. |
| `generate-spec.ts` | Main entry point. Fetches test case data from Jira/XRAY, builds a structured Markdown spec file (with XML tags the agent parses), and writes it to `specs/`. Also prepares `.mcp-auth.json`. |
| `prepare-auth.ts` | Standalone credential preparation. Decrypts `User1` password from `test-data/env.json` and writes `.mcp-auth.json` (gitignored) for the agent's MCP browser login. |
| `validate-test.ts` | Post-generation validator. Checks XRAY tag, fixture imports, Utils usage, page object imports, semantic selectors, test structure, and TypeScript compilation. |
| `run-and-heal.ts` | Runs generated tests via Playwright. On failure, captures errors and generates a `.heal.md` file in `specs/heal/` for the `playwright-test-healer` agent. |

---

### Configuration

The pipeline requires Jira and XRAY credentials. Create `test-generation-config.json` in the workspace root (see `test-generation-config.example.json`):

```json
{
  "jira": {
    "baseUrl": "https://your-org.atlassian.net",
    "email": "your-email@example.com",
    "apiToken": "YOUR_JIRA_API_TOKEN"
  },
  "xray": {
    "clientId": "YOUR_XRAY_CLIENT_ID",
    "clientSecret": "YOUR_XRAY_CLIENT_SECRET",
    "cloudApiBase": "https://xray.cloud.getxray.app/api/v2"
  },
  "defaults": {
    "category": "smoke",
    "seedFile": "tests/smoke/login.spec.ts",
    "baseURL": "https://test.salesforce.com"
  }
}
```

> **Security**: Do not commit real API tokens to the repository. Use environment variables (`JIRA_BASE_URL`, `JIRA_EMAIL`, `JIRA_API_TOKEN`, `XRAY_CLIENT_ID`, `XRAY_CLIENT_SECRET`) on CI/CD. The config file values take precedence over environment variables.

You also need the `ENCRYPTION_KEY` environment variable set (see [Password Encryption](#password-encryption)) so that `.mcp-auth.json` can be generated with decrypted credentials.

---

### Step 1 — Generate a Spec File from Jira/XRAY

Run the generator with a Jira/XRAY test case key:

```bash
npm run generate:spec COTC-3109
```

This will:
1. Authenticate with Jira and XRAY Cloud APIs.
2. Fetch the test case summary, description, structured steps, preconditions, linked story, and acceptance criteria.
3. Generate a structured Markdown spec file at `specs/COTC-3109.md`.
4. Prepare `.mcp-auth.json` with decrypted User1 credentials for the agent.

The generated spec file contains XML tags (`<test-suite>`, `<test-name>`, `<test-file>`, `<seed-file>`) that the TCoE-SMART ScriptGenerator agent parses.

**Example output:**
```
🔑 MCP auth credentials prepared: .mcp-auth.json
📋 Fetching test case COTC-3109 from Jira...
   → Trying: https://your-org.atlassian.net/rest/api/3/issue/COTC-3109
📝 Spec file generated: specs/COTC-3109.md
```

**Idempotency**: If a test already exists for the given XRAY key (scanned in `tests/`), the command skips generation and warns you.

---

### Step 2 — Generate Test Scripts with TCoE-SMART ScriptGenerator Agent

Once the spec file is ready, invoke the **TCoE-SMART ScriptGenerator** Copilot agent to generate the Playwright test code:

1. Open **GitHub Copilot Chat** in VS Code (`Ctrl+Shift+I` or `Cmd+Shift+I`).
2. Select the **TCoE-SMART - ScriptGenerator** agent from the agent dropdown.
3. Prompt the agent with:

```
Generate tests from specs/COTC-3109.md
```

The agent will:

| Step | What it does |
|---|---|
| **Parse the spec** | Reads `specs/COTC-3109.md` and extracts the XRAY key, test name, steps, and acceptance criteria. |
| **Read credentials** | Reads `.mcp-auth.json` for login credentials (auto-generated by `generate:spec`). |
| **Launch MCP browser** | Calls `browser_navigate` to open the application URL and logs in using the credentials. |
| **Execute test steps** | Performs each step from the spec using MCP browser tools (`browser_click`, `browser_type`, `browser_select_option`, etc.) and takes `browser_snapshot` after each action. |
| **Discover selectors** | Maps every element from the accessibility tree snapshots to Playwright locators (`getByRole`, `getByLabel`, `getByText`). |
| **Generate page object** | Writes (or updates) a page object file in `pages/` with all discovered selectors and action methods. |
| **Generate flow** | Writes (or updates) a flow file in `flows/` composing page object methods into a user journey. |
| **Generate test spec** | Writes the test file to the path specified in `<test-file>` with XRAY tag, step comments, and assertions. |

**What the agent produces:**
```
✅ Page Object: pages/opportunity.page.ts (created)
✅ Flow:        flows/opportunity.flow.ts (created)
✅ Test Spec:   tests/smoke/cotc-3109-validate-all-mandatory-fields.spec.ts (created)
```

**Key conventions the agent follows:**
- All selectors come from real `browser_snapshot` accessibility trees — never guessed.
- Uses `Utils` class for all interactions (`Utils.click`, `Utils.fill`, `Utils.assertVisible`).
- Imports from `fixtures/test.fixture` — never from `@playwright/test` directly.
- Page objects extend `BasePage` and use semantic selectors (`getByRole`, `getByLabel`).
- Test metadata includes the XRAY tag: `{ tag: ['@COTC-3109'] }`.
- Reuses existing page objects and flows (checks `pages/` and `flows/` before creating).
- Files are named after the Salesforce object (e.g., `opportunity.page.ts`), not the test case key.

**Prerequisites:**
- `.mcp-auth.json` must exist (auto-created by `npm run generate:spec` or run `npm run generate:auth` manually).
- Local MCP must be set up (see [Local MCP](#local-mcp-optional)).
- The `ENCRYPTION_KEY` environment variable must be set.

---

### Step 3 — Validate Generated Files

After the agent finishes, validate the generated test against framework conventions:

```bash
npm run generate:validate tests/smoke/cotc-3109-validate-all-mandatory-fields.spec.ts
```

Or validate all files changed since the last commit:

```bash
npm run generate:validate
```

The validator checks:
- XRAY tag present (e.g., `@COTC-3109`)
- Proper fixture imports
- Uses `Utils` class for interactions
- Imports and uses page objects from `pages/`
- Semantic selectors (`getByRole`, `getByLabel` — no brittle `#id` or `.class`)
- Correct `test.describe` / `test()` structure
- File is under `tests/` directory
- TypeScript compiles without errors

**Example output:**
```
═══════════════════════════════════════════════════════════════
🔍 Validation Results

✅ tests/smoke/cotc-3109-validate-all-mandatory-fields.spec.ts
   ✓ XRAY tag present
   ✓ Proper imports
   ✓ Uses Utils class
   ✓ Uses page object
   ✓ Semantic selectors
   ✓ Test structure
   ✓ Correct directory
   ✓ TypeScript compiles

   1/1 file(s) passed all checks
═══════════════════════════════════════════════════════════════
```

---

### Step 4 — Run and Auto-Heal

Run the generated test:

```bash
npm run generate:run tests/smoke/cotc-3109-validate-all-mandatory-fields.spec.ts
```

Or run all test files modified today:

```bash
npm run generate:run
```

**If the test passes** — done.

**If the test fails**, the runner:
1. Captures error output and failing selectors.
2. Generates a healing prompt file at `specs/heal/<test-name>.heal.md`.
3. Prints instructions to invoke the `playwright-test-healer` agent:

```
🩺 Healing Required

   ❌ tests/smoke/cotc-3109-validate-all-mandatory-fields.spec.ts
      Heal file: specs/heal/cotc-3109-validate-all-mandatory-fields.heal.md

   ─── Next Steps ───
   1. Open Copilot Chat (Ctrl+Shift+I)
   2. Select agent: playwright-test-healer
   3. Prompt: "Debug and fix the failing test: tests/smoke/cotc-3109-validate-all-mandatory-fields.spec.ts"
```

The healer agent will re-run the test in debug mode, open the MCP browser, compare snapshots with selectors, fix the page object, and re-run until it passes.

---

### Batch Generation

To generate specs for multiple test cases at once, create `test-generation-input.json` (see `test-generation-input.example.json`):

```json
{
  "testCases": [
    { "key": "QA-301", "category": "smoke" },
    { "key": "QA-302", "category": "regression" },
    { "key": "QA-303" }
  ],
  "defaults": {
    "category": "smoke",
    "seedFile": "tests/smoke/login.spec.ts"
  }
}
```

Then run:

```bash
npm run generate:spec:batch
```

This processes each entry, skipping any that already have existing tests. Each generated spec file can then be fed to the TCoE-SMART ScriptGenerator agent individually.

---

### Quick Reference — Commands

| Command | Description |
|---|---|
| `npm run generate:spec <KEY>` | Fetch test case from Jira/XRAY and generate `specs/<KEY>.md` |
| `npm run generate:spec:batch` | Batch-generate specs from `test-generation-input.json` |
| `npm run generate:auth` | Prepare `.mcp-auth.json` with decrypted credentials (also done by `generate:spec`) |
| `npm run generate:validate [file]` | Validate generated test file(s) against framework conventions |
| `npm run generate:run [file]` | Run generated test; on failure, produce a healing prompt for the healer agent |

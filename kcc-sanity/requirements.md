# Requirements Document

## Title

KONE CareContract Frontend Sanity Test Suite

## Introduction

The KONE CareContract Frontend Sanity Test Suite is a Playwright-based test automation framework designed to validate core functionality of the Customer UI (React/Next.js frontend) across two independent pre-production environments. The suite targets `https://pre-konecarecontract.kone.com/` (Environment 1) and `https://pre-konecarecontract2.kone.com/` (Environment 2). These two environments are entirely separate systems and must always be selected explicitly before any test run. Authentication is performed manually by the operator — who enters user credentials and an authentication code (e.g., MFA/OTP) interactively at runtime — with an option to skip authentication when the session is already established or when authentication is not required. Requirements encompass business drivers, technical implementation constraints, test scope boundaries, team enablement capabilities, environment-specific behaviors, and reporting mechanisms.

## Glossary

- **Sanity Tests**: Minimal health checks verifying basic page load, navigation, and absence of console errors
- **Integration Tests**: Tests validating communication between the frontend, backend API, SAP system, and CRM system
- **Formula Tests**: Tests validating complex business logic including price calculations, discount rules, and tax calculations
- **E2E Tests**: End-to-end tests demonstrating complete user workflows across multiple pages and systems (2-3 scenarios only)
- **Page Object Model (POM)**: Abstraction layer encapsulating UI selectors and element interactions to reduce test fragility
- **Test Fixture**: Reusable setup/teardown logic for authentication, test data initialization, and API mocking
- **Environment 1 (ENV1)**: `https://pre-konecarecontract.kone.com/` — first independent pre-production environment
- **Environment 2 (ENV2)**: `https://pre-konecarecontract2.kone.com/` — second independent pre-production environment, entirely separate from ENV1
- **Environment Selection Prompt**: Mandatory interactive prompt presented before every test run asking the operator which environment (ENV1 or ENV2) to target
- **Manual Authentication**: Authentication flow where the operator manually types user credentials (username, password) and an authentication code (MFA/OTP) into the browser during test execution; Playwright pauses and waits for the operator to complete the login
- **Authentication Code**: A time-based or system-generated one-time code (e.g., MFA/OTP) required in addition to username and password to complete login
- **Skip Authentication**: A run-time flag or prompt option that causes the test suite to bypass the authentication pause and proceed directly to test steps, used when a valid authenticated session already exists in the browser or when authentication is not required
- **Property**: Formal specification statement that a system behavior should hold true across all valid inputs
- **Test Data**: Inputs used during test execution, including customer information, product details, and calculation parameters
- **Calculation Tolerance**: Maximum acceptable variance in numerical results due to rounding (±$0.01 for currency)
- **Test Category**: Classification of test type (sanity, integration, formula, or e2e) determining execution scope
- **Non-Automation Tester**: QA team member without automation expertise who can modify existing tests using provided templates

## Requirements

### Requirement 1: Test Suite Scope and Structure

**User Story:** As a QA team lead, I want a clearly organized test suite with distinct categories, so that tests are maintainable, scalable, and easy to locate.

#### Acceptance Criteria

1. THE Test Suite SHALL contain four distinct test categories organized in separate directories: sanity, integration, formulas, and e2e
2. WHEN test categories are executed, sanity tests SHALL complete in less than 2 minutes, integration tests in less than 3 minutes, formula tests in less than 4 minutes, and e2e tests in less than 5 minutes
3. THE Test Suite SHALL follow a Page Object Model pattern with page objects in a dedicated pages/ directory separate from spec files
4. THE Test Suite SHALL include a utilities/ directory containing reusable helpers for calculations, API interactions, test data, and custom assertions
5. WHILE a test is executing, THE Test Suite SHALL not create or modify production data outside the test dataset scope

### Requirement 2: Sanity Test Coverage

**User Story:** As a test technician, I want rapid health checks to validate that critical pages load and basic functionality works, so that I can quickly detect broken deployments.

#### Acceptance Criteria

1. WHEN a sanity test suite executes, THE Test Suite SHALL verify that the homepage loads without errors
2. WHEN a sanity test suite executes, THE Test Suite SHALL verify that navigation menus are visible and functional
3. WHEN the application loads, THE Test Suite SHALL capture any console errors and fail the test IF console error count exceeds zero
4. THE Sanity_Test_Suite SHALL include smoke tests for page loading across all major pages (home, orders, contracts, dashboard)
5. WHERE a sanity test fails, THE Test Suite failure report SHALL include screenshot and error details for triage

### Requirement 3: Integration Test Coverage

**User Story:** As a QA automation engineer, I want integration tests validating system-to-system communication, so that I can detect failures in SAP, CRM, and backend API interactions before they impact customers.

#### Acceptance Criteria

1. WHEN an order is created through the UI, THE Integration_Tests SHALL verify that the order is successfully transmitted to the SAP system
2. WHEN a contract is created through the UI, THE Integration_Tests SHALL verify that the contract is successfully stored in the CRM system
3. WHEN the backend API is unavailable, THE Integration_Tests SHALL verify that the application displays a user-friendly error message and gracefully handles the failure
4. WHEN integration with external systems occurs, THE Integration_Tests SHALL wait for API responses using explicit waits (not hardcoded delays) with a maximum timeout of 10 seconds
5. IF an external API responds with an error status code, THEN THE Integration_Tests SHALL validate that the error is properly logged and reported to the user

### Requirement 4: Formula Calculation Tests

**User Story:** As a business analyst, I want automated validation of pricing formulas, discount rules, and tax calculations, so that billing errors are caught before reaching customers.

#### Acceptance Criteria

1. WHEN a product with basePrice=1000 and quantity=2 is ordered, THE Calculation_Engine SHALL calculate the price as $2000 and THE Formula_Tests SHALL verify this result
2. WHEN order quantity is 50 or greater, THE Calculation_Engine SHALL apply a 15% volume discount to the subtotal before tax calculation
3. WHEN any order total is calculated, THE Calculation_Engine SHALL apply a 15% tax rate to the discounted subtotal
4. THE Formula_Tests SHALL verify that calculated results match expected values within a tolerance of ±$0.01 to account for rounding
5. WHEN formula tests execute, THE Test Suite SHALL test all price tiers, discount thresholds, and tax scenarios comprehensively

### Requirement 5: End-to-End (E2E) Test Coverage

**User Story:** As a product owner, I want complete workflow tests demonstrating real user scenarios, so that critical business processes are validated before release.

#### Acceptance Criteria

1. WHEN an e2e test executes, THE Test Suite SHALL demonstrate at least 2 complete workflows (order creation and contract generation, user registration and profile completion)
2. THE E2E_Tests SHALL verify that data created in one step (order) is correctly pre-filled in subsequent steps (contract)
3. WHEN an e2e workflow completes successfully, THE Test Suite SHALL verify that all backend systems (SAP, CRM) have recorded the transaction correctly
4. IF an e2e test fails at any step, THE Test Suite failure report SHALL include screenshots from each step and the exact failure point

### Requirement 6: Page Object Model Implementation

**User Story:** As a non-automation tester, I want page objects that abstract away technical details, so that I can modify tests using simple method names without understanding selectors or Playwright internals.

#### Acceptance Criteria

1. THE BasePage_Class SHALL provide common methods (click, fill, getText, waitForElement) with simple, self-explanatory names
2. WHEN a page object method is called, THE Page Object SHALL automatically handle waiting for elements to be visible before interaction
3. THE Page Object SHALL encapsulate all CSS selectors and XPath expressions; selectors SHALL NOT appear in test files
4. WHEN a UI element changes location or naming, THE Page Object updates SHALL be isolated to the page object file only (no test file changes required)
5. EACH Page_Object_File SHALL include high-level action methods (e.g., createNewOrder) in addition to low-level Playwright calls

### Requirement 7: Test Fixtures and Setup/Teardown

**User Story:** As a test technician, I want reusable fixtures handling authentication and test data setup, so that each test starts in a clean state without duplicate setup code.

#### Acceptance Criteria

1. THE Test_Fixtures SHALL provide an authentication fixture that actively logs in a test user (verifying authentication completed) before test execution begins
2. WHEN a test begins, THE Test_Fixtures SHALL ensure test data is initialized (test products, test customers, test orders exist)
3. WHEN a test completes in pre-production, THE Test_Fixtures SHALL clean up test-created data (delete test orders, contracts, customers)
4. WHERE a test runs in production, THE Test_Fixtures cleanup logic SHALL be disabled; test cleanup SHALL NOT execute
5. THE Test_Fixtures SHALL provide an API mocking fixture for scenarios testing error handling without hitting real external systems

### Requirement 8: Test Data Management

**User Story:** As a test automation engineer, I want centralized, configurable test data, so that tests can be updated quickly when business rules change without modifying test logic.

#### Acceptance Criteria

1. ALL test data SHALL be stored in dedicated data files (test-data.ts, test-scenarios.ts) separate from test logic
2. THE Test_Data SHALL NOT contain sensitive information (passwords, personal data); sensitive data SHALL be stored in environment variables
3. WHEN test data is updated, THE change SHALL automatically propagate to all tests using that data
4. THE Test_Data SHALL support parameterized scenarios (different product types, quantities, customer segments) for comprehensive coverage
5. WHERE a test requires calculation inputs, THE Test_Data SHALL include expected calculation results paired with inputs

### Requirement 9: Calculation Helper Utilities

**User Story:** As a business logic validator, I want centralized calculation functions, so that formula test assertions reference a single source of truth.

#### Acceptance Criteria

1. THE Calculation_Helpers SHALL provide functions for price calculation (basePrice × quantity × (1 - discount) × (1 + tax))
2. WHEN volume discount rules change (currently 15% for 50+ units), THE Calculation_Helpers SHALL be updated in one location
3. THE Calculation_Helpers SHALL provide functions for discount calculation and tax calculation that can be tested independently
4. WHERE formula tests execute, THE Formula_Tests SHALL call Calculation_Helpers functions to generate expected values (not hardcoded)
5. THE Calculation_Helpers SHALL include a validation function that checks if actual results match expected results within tolerance

### Requirement 10: Custom Assertions and Helpers

**User Story:** As a test automation engineer, I want reusable assertion functions, so that test readability is improved and common verifications are standardized across the suite.

#### Acceptance Criteria

1. THE Assertion_Helpers SHALL provide custom assertions for API response validation, element visibility verification, and calculation accuracy checking
2. WHEN a test needs to verify an API response, THE Assertion_Helpers SHALL provide a function that waits for the response, checks status codes, and validates response structure
3. THE Assertion_Helpers SHALL provide a function to assert element visibility with automatic retry logic
4. WHERE calculation results are verified, THE Assertion_Helpers validation function SHALL check both the result value and precision (no more than 2 decimal places for currency)

### Requirement 11: Environment Selection and Configuration

**User Story:** As a test operator, I want to be explicitly asked which environment to test before every run, so that I never accidentally target the wrong environment because ENV1 and ENV2 are entirely separate systems with independent data and configurations.

#### Acceptance Criteria

1. BEFORE any test begins, THE Test_Suite SHALL display an interactive environment selection prompt listing the two available targets:
   - `1` → ENV1: `https://pre-konecarecontract.kone.com/`
   - `2` → ENV2: `https://pre-konecarecontract2.kone.com/`
2. IF the operator does not make a selection (e.g., no input within 60 seconds or prompt is dismissed), THEN THE Test_Suite SHALL abort with error message: "Environment not selected — test run aborted"
3. THE Environment_Config SHALL accept the selection via environment variable `TARGET_ENV=env1|env2` to enable non-interactive CI/CD execution; when `TARGET_ENV` is pre-set the prompt SHALL be skipped
4. WHEN an environment is selected, THE Test_Suite SHALL set the Playwright `baseURL` to the corresponding URL for the entire test run
5. THE test run output and generated reports SHALL clearly label results with the selected environment name and full URL so results from ENV1 and ENV2 are never confused

### Requirement 12: Manual Authentication Flow

**User Story:** As a test operator, I want to manually enter my username, password, and authentication code each time I run the suite, so that I control when and how authentication occurs and can handle MFA without automation attempting to bypass it.

#### Acceptance Criteria

1. BEFORE the first test in each run, THE Authentication_Flow SHALL pause Playwright and display a clear console message instructing the operator to complete the login manually in the visible browser window: "Please log in manually in the browser window. Enter your username, password, and authentication code, then press Enter here to continue."
2. WHEN the operator presses Enter in the terminal, THE Test_Suite SHALL resume and proceed with the authenticated browser session
3. THE Authentication_Flow SHALL verify that authentication was successful by checking for the presence of a known post-login element (e.g., dashboard or home-page header) before proceeding; IF the element is not found THEN the run SHALL halt with message: "Authentication not detected — please ensure login was completed before pressing Enter"
4. THE Test_Suite SHALL expose a `SKIP_AUTH=true` environment variable flag; WHEN `SKIP_AUTH=true` is set, THE Authentication_Flow SHALL be bypassed entirely and tests SHALL proceed directly using the existing browser session or stored browser state
5. THE Credential_Manager SHALL NOT store credentials in any .ts or .js files committed to Git; the .env.test file SHALL be listed in .gitignore
6. WHERE credentials are stored for reference (e.g., in .env.example), they SHALL contain only placeholder values (e.g., `USERNAME=your-username-here`) and SHALL NOT contain real credentials
7. IF a real credential is found in a committed file, THEN the deployment pipeline SHALL fail and alert the security team
8. FOR ENV2 login automation, THE execution order SHALL be: open target URL, enter username, click Login, enter password, click Login, wait for authentication page to appear, enter verification code, click Verify
9. THE Authentication_Code prompt in terminal SHALL NOT be requested before username and password submission; it SHALL be requested only after the UI reaches the verification-code step
10. AFTER clicking Login on the password step, THE Test_Suite SHALL allow up to 15 seconds for operator code retrieval before entering the authentication code and clicking Verify

### Requirement 13: Parallel Execution and Performance

**User Story:** As a CI/CD engineer, I want tests to run in parallel for speed, so that feedback loops are fast and developer productivity is high.

#### Acceptance Criteria

1. THE Test_Suite SHALL support parallel execution with a configurable number of worker threads
2. WHEN tests run locally, THE Test_Suite SHALL use 4 parallel workers by default
3. WHEN tests run in CI/CD pipelines, THE Test_Suite SHALL use 1 parallel worker to avoid resource contention
4. THE Test_Suite SHALL isolate test data so that parallel tests do not conflict or share state
5. WHEN all test categories execute (sanity, integration, formulas, e2e), THE total execution time SHALL not exceed 15 minutes

### Requirement 14: Screenshot and Video Capture

**User Story:** As a QA lead, I want visual evidence of test failures, so that debugging is faster and developers understand what went wrong.

#### Acceptance Criteria

1. WHEN a test fails, THE Test_Suite SHALL automatically capture a screenshot at the failure point
2. WHEN a test fails, THE Test_Suite SHALL record a video of the test execution for visual analysis
3. WHERE screenshots and videos are captured, they SHALL be stored in a dedicated test-results/ directory organized by test category
4. WHEN a test passes, THE Test_Suite SHALL NOT capture screenshots or videos to save storage space
5. THE Test_Suite failure report SHALL include links to screenshots and video recordings for each failed test

### Requirement 15: HTML Report Generation

**User Story:** As a test technician, I want an interactive report showing all test results, so that I can quickly identify failures and drill into details.

#### Acceptance Criteria

1. WHEN tests complete, THE Test_Suite SHALL generate an HTML report in the playwright-report/ directory
2. THE HTML_Report SHALL display pass/fail status for each test with summary statistics (total, passed, failed, duration)
3. THE HTML_Report SHALL organize results by test category (sanity, integration, formulas, e2e) for easy navigation
4. WHEN a test failure is clicked in the HTML report, THE Report SHALL display the failure reason, screenshot, and video recording
5. WHEN the HTML report is generated, THE Test_Suite SHALL provide a command (npm run e2e:report) to open it in the default browser

### Requirement 16: JSON Report for Integration

**User Story:** As a dashboard developer, I want test results in structured JSON format, so that I can parse results and display them on a dashboard.

#### Acceptance Criteria

1. WHEN tests complete, THE Test_Suite SHALL generate a JSON report in the test-results/results.json file
2. THE JSON_Report SHALL include test metadata (execution date, environment, category, duration) and detailed results for each test
3. THE JSON_Report structure SHALL be parseable and documented for integration with external dashboards
4. WHERE JSON results are generated, the file SHALL include statistics (total tests, passed, failed, skipped) at the root level

### Requirement 17: Summary Report for Non-Technical Stakeholders

**User Story:** As a support manager, I want a simple summary of test results without technical details, so that I can understand system health at a glance.

#### Acceptance Criteria

1. WHEN integration tests complete, THE Test_Suite SHALL generate a summary report showing execution date, environment, and pass/fail statistics
2. THE Summary_Report SHALL be formatted in plain language suitable for non-technical stakeholders (support team, management)
3. WHERE tests fail, THE Summary_Report SHALL list the failed tests with brief descriptions and severity levels
4. THE Summary_Report SHALL include action items for failed tests (e.g., "Contact SAP team - order sync failed")

### Requirement 18: Publishing Results to Slack

**User Story:** As a DevOps engineer, I want test results published to Slack automatically, so that the team is immediately notified of failures.

#### Acceptance Criteria

1. WHEN tests complete in CI/CD pipeline, THE Test_Suite SHALL publish results to a designated Slack channel
2. THE Slack_Message SHALL include test summary (total, passed, failed), execution duration, and a link to the HTML report
3. IF any test fails, THE Slack_Message SHALL include failure details and @mention appropriate team members for investigation
4. WHERE Slack publishing is enabled, THE configuration SHALL use environment variables for Slack webhook URL and channel name

### Requirement 19: Beginner-Friendly Documentation

**User Story:** As a new QA team member, I want clear documentation explaining how to write and modify tests, so that I can contribute without requiring extensive training.

#### Acceptance Criteria

1. THE Test_Suite SHALL include an e2e/README.md file with quick-start instructions (setup, first test run, modifying a test)
2. THE Documentation SHALL explain test structure and file organization using diagrams or visual guides
3. WHERE test templates are provided, THE Documentation SHALL include working examples of sanity, integration, formula, and e2e tests
4. THE Documentation SHALL include troubleshooting section addressing common issues (timeouts, flaky tests, selector problems)
5. THE Documentation SHALL provide step-by-step guides for common tasks (adding a new test, modifying existing tests, debugging failures)

### Requirement 20: Test Writing Guidelines for Non-Automation Testers

**User Story:** As a QA technician, I want templates and examples I can copy, so that I can create new tests without understanding Playwright internals.

#### Acceptance Criteria

1. THE Test_Suite SHALL provide a beginner test template showing the basic structure with comments explaining each section
2. WHERE a new test is being created, THE Template SHALL include example setup, actions, and assertions using page object methods
3. THE Template SHALL demonstrate using simple method names (createNewOrder, submitForm, expectSuccessMessage) without exposing selectors
4. WHERE formula tests are needed, THE Template SHALL show how to use Calculation_Helpers to generate expected values
5. WHEN page objects are modified, THE Guide SHALL explain which files to update and how to keep selectors maintainable

### Requirement 21: Team Onboarding Checklist

**User Story:** As a QA lead, I want a structured onboarding process, so that new team members can start contributing tests quickly.

#### Acceptance Criteria

1. THE Test_Suite SHALL include an onboarding checklist documenting setup steps (Node.js, Playwright installation, repo cloning)
2. WHERE a new tester completes onboarding, THE Checklist SHALL include running sanity tests locally to verify setup
3. THE Checklist SHALL include review of documentation, example tests, and page objects before writing first test
4. WHERE a tester modifies an existing test, THE Checklist SHALL include a step to run the modified test locally and verify results
5. THE Checklist SHALL be documented in e2e/ONBOARDING.md with checkboxes for each step

### Requirement 22: Console Error Detection

**User Story:** As a QA engineer, I want tests to fail if any console errors occur, so that JavaScript errors are caught early before impacting users.

#### Acceptance Criteria

1. WHEN a test loads any page, THE Test_Suite SHALL listen for console errors (console.error)
2. IF a console error is detected during test execution, THEN THE Test SHALL fail and include the error message in the report
3. WHERE legitimate console warnings are expected, THE Test_Suite SHALL allow filtering to ignore specific console messages
4. WHEN test results are reported, THE Console_Errors section SHALL list all errors encountered during the test

### Requirement 23: Network Error Handling

**User Story:** As a QA engineer, I want tests that handle network failures gracefully, so that resilience to API timeouts and errors is validated.

#### Acceptance Criteria

1. WHEN an external API is unavailable, THE Test_Suite SHALL verify that the application displays an error message instead of crashing
2. WHERE network errors are simulated using page.route(), THE Integration_Tests SHALL verify appropriate error handling
3. THE Test_Suite SHALL use explicit waits for API responses with configurable timeouts (default 10 seconds)
4. IF an API response exceeds the timeout, THEN THE Test SHALL fail with a timeout error message indicating which API did not respond

### Requirement 24: ENV1 Testing Capabilities

**User Story:** As a test team lead, I want full testing capabilities in ENV1 (`https://pre-konecarecontract.kone.com/`), so that comprehensive validation can occur independently of ENV2.

#### Acceptance Criteria

1. WHEN tests execute targeting ENV1, THE Test_Suite SHALL allow all test categories (sanity, integration, formulas, e2e) and data modification
2. WHERE cleanup is enabled in ENV1, THE Test_Suite SHALL remove all test-created data after test completion
3. WHEN cleanup occurs in ENV1, THE Test_Suite cleanup logic SHALL use test data identifiers to ensure only test data is deleted
4. THE ENV1_Config SHALL include the correct base URL `https://pre-konecarecontract.kone.com/` and credentials appropriate for ENV1
5. IF a test fails in ENV1, THEN test data cleanup SHALL still execute to avoid leaving test artifacts

### Requirement 25: ENV2 Testing Capabilities

**User Story:** As a test team lead, I want full testing capabilities in ENV2 (`https://pre-konecarecontract2.kone.com/`), so that comprehensive validation can occur independently of ENV1.

#### Acceptance Criteria

1. WHEN tests execute targeting ENV2, THE Test_Suite SHALL allow all test categories (sanity, integration, formulas, e2e) and data modification
2. WHERE cleanup is enabled in ENV2, THE Test_Suite SHALL remove all test-created data after test completion
3. WHEN cleanup occurs in ENV2, THE Test_Suite cleanup logic SHALL use test data identifiers to ensure only test data is deleted
4. THE ENV2_Config SHALL include the correct base URL `https://pre-konecarecontract2.kone.com/` and credentials appropriate for ENV2
5. IF a test fails in ENV2, THEN test data cleanup SHALL still execute to avoid leaving test artifacts
6. THE Test_Suite SHALL treat ENV1 and ENV2 as entirely independent systems; configuration, credentials, and test data for one environment SHALL NOT be shared with the other

### Requirement 26: API Mocking for Error Testing

**User Story:** As a QA engineer, I want to mock API responses to test error scenarios, so that error handling can be tested without accessing real external systems.

#### Acceptance Criteria

1. THE Test_Suite SHALL provide API mocking utilities using Playwright's page.route() functionality
2. WHEN an API mock is configured, THE Test_Suite SHALL intercept requests matching a URL pattern and return a configured response
3. WHERE an error scenario is tested, THE API_Mock SHALL return an error status code (e.g., 500, 401, 503)
4. WHEN API mocking is used, THE Test_Suite SHALL verify that the application handles errors appropriately (shows error message, retries, or gracefully fails)
5. THE API_Mock_Utilities SHALL be reusable across tests and documented with examples

### Requirement 27: Test Isolation and Data Independence

**User Story:** As a QA engineer, I want each test to be completely independent, so that test order does not matter and tests can run in parallel safely.

#### Acceptance Criteria

1. WHEN a test executes, THE Test_Suite SHALL initialize its own test data (no dependency on other tests)
2. EACH Test_Execution SHALL not share state with other tests (global variables, shared data structures are NOT allowed)
3. WHERE tests run in parallel, THE Test_Suite isolation mechanisms SHALL prevent data conflicts or race conditions
4. IF a test fails, THEN remaining tests SHALL continue execution (test failures do not cascade)
5. WHEN parallel execution completes, THE Results SHALL be aggregated into a single report showing all test outcomes

### Requirement 28: Calculation Precision and Rounding

**User Story:** As a business analyst, I want formula tests to verify calculation accuracy including rounding, so that billing discrepancies are prevented.

#### Acceptance Criteria

1. WHEN a price calculation includes decimal values, THE Calculation_Engine SHALL round to 2 decimal places (standard currency)
2. WHERE intermediate calculations occur, THE Calculation_Engine SHALL maintain full precision internally and round only the final result
3. THE Formula_Tests SHALL verify both the calculated result and precision (e.g., result must have exactly 2 decimal places)
4. IF rounding causes a variance > $0.01, THEN THE Formula_Tests SHALL fail with message showing actual vs expected and rounding error
5. WHERE calculation tolerance is defined, THE Test_Suite configuration SHALL allow adjusting tolerance (default ±$0.01) for different scenarios

### Requirement 29: Browser Coverage

**User Story:** As a QA lead, I want tests to run on multiple browsers, so that cross-browser compatibility is validated.

#### Acceptance Criteria

1. THE Test_Suite Playwright configuration SHALL support three browsers: Chromium, Firefox, and WebKit
2. WHERE a test is executed, THE Test_Suite SHALL run the test against all configured browsers unless specifically targeted
3. WHEN browser-specific issues are found, THE Test_Suite SHALL report which browser failed (e.g., "Firefox: button click timeout")
4. WHERE browser selection is needed, THE Test_Suite command-line SHALL support --project flag to run specific browser (e.g., --project=chromium)

### Requirement 30: Timeout Management

**User Story:** As a test automation engineer, I want configurable timeouts for different scenarios, so that tests are reliable without false failures due to timing.

#### Acceptance Criteria

1. THE Test_Suite SHALL define a global test timeout of 30 seconds per test
2. WHERE element interactions occur, THE Test_Suite SHALL use a default element action timeout of 10 seconds
3. WHERE assertions are made, THE Test_Suite SHALL use a default assertion timeout of 5 seconds
4. WHEN a specific test requires different timeout, THE Test code SHALL be able to override default timeouts
5. WHERE API calls are involved, THE Test_Suite SHALL wait for responses with explicit waits (not hardcoded delays) up to 10 seconds


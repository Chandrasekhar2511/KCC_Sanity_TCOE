# Implementation Plan

## Frontend Sanity Test Suite - Implementation Tasks

This document outlines the implementation tasks for building the Frontend Sanity Test Suite, a Playwright-based test automation framework. Tasks are organized with dependencies to enable parallel execution where possible.

## Tasks

- [x] 1. Set Up Playwright Infrastructure

Initialize Playwright test runner, configure browsers, establish project structure, and set up environment-based configuration. Playwright must be installed and configured with playwright.config.ts. All three browsers (Chromium, Firefox, WebKit) must be configured. Directory structure created: e2e/specs, e2e/pages, e2e/fixtures, e2e/utils, e2e/config. Environment configuration distinguishes pre-production from production (TEST_ENV env var). Credential management reads from environment variables. .env.test created and added to .gitignore. npm run e2e command executes all tests with parallel workers (4 local, 1 in CI). Test timeout set to 30s per test, element timeout to 10s, assertion timeout to 5s.

**Sub-tasks**:
- Initialize playwright package and config
- Create directory structure (specs/, pages/, fixtures/, utils/, config/)
- Configure environment detection (preprod vs production)
- Set up credential management from environment variables
- Configure parallel execution (workers)
- Configure screenshot/video capture on failure
- Configure test timeout values
- Update package.json with npm scripts (e2e, e2e:sanity, e2e:integration, e2e:formulas, e2e:e2e, e2e:report)

---

- [x] 2. Create Base Page Object and Core Utilities

Implement BasePage class with common methods, create core utility helpers for calculations, assertions, data management, and test fixtures. BasePage class must provide common methods: click, fill, getText, waitForElement, waitForAPIResponse, getConsoleErrors with automatic element waiting. Calculation helpers implement price calculation, discount rules, tax calculation with ±$0.01 tolerance. Test data centralized in test-data.ts and test-scenarios.ts with no sensitive data. API mocking utilities using page.route() for error scenario testing. Authentication fixture provides test user login with verification. Test data fixture initializes/cleans up test products, customers, orders. Environment-aware fixtures with production cleanup disabled.

**Sub-tasks**:
- Implement BasePage class with core methods and error handling
- Create test-data.ts with test products, customers, scenarios
- Create calculation-helpers.ts with price/discount/tax functions
- Create assertion-helpers.ts with custom verifications
- Create api-helpers.ts with request/response utilities
- Create auth.fixture.ts for test user login
- Create test-data.fixture.ts for setup/teardown
- Create api-mocking.fixture.ts for error scenarios
- Create environment.ts for environment configuration
- Create credentials.ts with secure credential loading

**Depends on**: Task 1

---

- [-] 3. Implement Sanity Test Suite

Create basic health check tests for page loading, navigation, UI rendering, and console error detection across all major pages. Smoke tests verify homepage loads without errors. Navigation menu tests verify menus are visible and functional. Console error tests detect and fail on JavaScript errors. Page load tests cover: homepage, orders page, contracts page, dashboard. Tests capture screenshots on failure. All sanity tests complete in less than 2 minutes. Tests organized in e2e/specs/sanity/ directory with template: setup → actions → assertions. Page selectors use data-testid attributes.

**Sub-tasks**:
- Create HomePage page object with selectors and actions
- Create smoke.spec.ts with homepage load test
- Create navigation.spec.ts with menu visibility tests
- Create ui-rendering.spec.ts with component rendering tests
- Create OrdersPage, ContractsPage, DashboardPage page objects
- Add console error detection to all tests
- Verify execution time < 2 minutes

**Depends on**: Task 2

---

- [ ] 4. Implement Integration Test Suite

Create tests validating communication between frontend, backend API, SAP system, and CRM system. SAP order creation tests verify orders reach SAP system with explicit waits. CRM contract tests verify contracts reach CRM system. Backend API tests verify application-to-backend communication. API timeout tests handle failures gracefully with user-friendly error messages. Network error simulation tests verify error handling without real API calls. API mocking tests simulate error scenarios (500, 401, 503). Explicit waits for API responses with max 10-second timeout using page.waitForResponse(). Integration tests complete in less than 3 minutes.

**Sub-tasks**:
- Create OrderPage page object with order creation and submission methods
- Create sap-orders.spec.ts with order sync tests
- Create ContractPage page object with contract management methods
- Create crm-contracts.spec.ts with contract sync tests
- Create backend-api.spec.ts with API communication tests
- Add API error simulation using page.route()
- Add network timeout handling tests
- Add error message verification assertions
- Verify execution time < 3 minutes

**Depends on**: Task 2, Task 3

---

- [ ] 5. Implement Formula Calculation Tests

Create tests validating price calculations, volume discounts, tax calculations, and rounding precision with comprehensive scenario coverage. Base price calculation test: basePrice × quantity. Volume discount test: 15% discount applied when quantity ≥ 50. Tax calculation test: 15% tax applied to subtotal. Combined test: price with discount and tax. Tolerance tests: verify ±$0.01 tolerance for rounding. Precision tests: verify results have exactly 2 decimal places. All calculation inputs and expected results stored in test-data.ts. Formula tests use Calculation_Helpers. Formula tests complete in less than 4 minutes.

**Sub-tasks**:
- Create CalculationPage page object with price display methods
- Create price-calculations.spec.ts with single unit pricing test
- Create volume-discount.spec.ts with discount threshold tests
- Create tax-calculations.spec.ts with tax application tests
- Create combined-calculations.spec.ts with full formula tests
- Add precision validation (2 decimal places)
- Add tolerance validation (±$0.01)
- Add rounding error detection
- Create test scenarios for multiple price tiers
- Verify execution time < 4 minutes

**Depends on**: Task 2

---

- [ ] 6. Implement E2E Test Workflows

Create complete user workflow tests demonstrating critical business processes (order to contract, user registration to profile). E2E test 1: Order creation → contract generation with data pre-filled verification. E2E test 2: User registration → profile completion. Data from step 1 correctly appears in step 2. Backend systems (SAP, CRM) have recorded transactions correctly. Tests include screenshots at each step for debugging. Failure reports identify exact failure point. E2E tests complete in less than 5 minutes using page objects without test implementation details in specs.

**Sub-tasks**:
- Create order-to-contract.spec.ts with order creation and contract workflow
- Create user-flow-complete.spec.ts with registration to profile workflow
- Verify data pre-fill between steps
- Add backend verification (SAP, CRM response checks)
- Add step-by-step screenshot capture
- Add error handling for workflow failures
- Verify execution time < 5 minutes
- Add test comments explaining business workflow

**Depends on**: Task 2, Task 4

---

- [ ] 7. Configure Test Reporting

Set up HTML, JSON, and summary report generation. Configure Slack integration for CI/CD result publishing. HTML report generated automatically after test run in playwright-report/ with pass/fail summary organized by category. HTML report includes screenshots and video links for failed tests. JSON report generated in test-results/results.json with metadata (date, environment, category, duration). Summary report generator creates non-technical stakeholder-friendly report listing failed tests with brief descriptions. Slack integration publishes results to designated channel with summary stats and HTML report link.

**Sub-tasks**:
- Configure Playwright HTML reporter in playwright.config.ts
- Configure JSON reporter in playwright.config.ts
- Create report-generator.ts for summary report creation
- Create slack-notifier.ts for Slack integration
- Add npm scripts: e2e:report, report:slack, report:email
- Update playwright.config.ts with reporter configuration
- Test HTML report generation and display
- Test JSON report generation and structure
- Test summary report formatting
- Configure Slack webhook integration

**Depends on**: Task 1, Task 3, Task 4, Task 5, Task 6

---

- [ ] 8. Create Documentation and Team Enablement

Create comprehensive documentation, onboarding checklist, test templates, and team enablement materials for non-automation testers. e2e/README.md with quick-start (setup, first run, modification) including visual diagrams and working examples for all test categories. Troubleshooting section addresses timeouts, flaky tests, selectors. Step-by-step guides for: adding new test, modifying existing, debugging. Beginner test template with comments explaining each section demonstrating page object method usage without exposing selectors. e2e/ONBOARDING.md with structured checklist for new team members. Page object modification guide explains which files to update.

**Sub-tasks**:
- Create e2e/README.md with quick-start and structure explanation
- Create e2e/ONBOARDING.md with step-by-step checklist
- Create e2e/TEMPLATE_TEST.ts for beginner reference
- Create e2e/TEMPLATE_PAGE_OBJECT.ts for page object reference
- Create e2e/TROUBLESHOOTING.md with common issues
- Create e2e/PAGE_OBJECT_GUIDE.md explaining POM pattern
- Create e2e/FORMULA_TEST_GUIDE.md with calculation examples
- Add code comments to all utilities and page objects
- Create e2e/MODIFICATION_GUIDE.md for updating existing tests
- Verify all documentation is clear for non-automation testers

**Depends on**: Task 1, Task 2, Task 3, Task 4, Task 5, Task 6, Task 7

---

## Task Dependency Graph

```
Task 1 (Playwright Setup)
├── Task 2 (Base Utilities) ──┬── Task 3 (Sanity Tests) ──┬── Task 4 (Integration Tests)
│                             │                           │
│                             ├── Task 5 (Formula Tests) ─┤
│                             │                           │
│                             └── Task 6 (E2E Tests) ─────┤
│
└── Task 7 (Reporting) ◄──────────────────────────────────┘
    │
    └── Task 8 (Documentation)
```

## Notes

**Total Estimated Effort**: 18 hours

**Execution Order**:
1. Task 1 (Playwright setup) - 2 hours
2. Task 2 (Base utilities) - 3 hours (sequential after Task 1)
3. Tasks 3, 5 (Sanity tests, Formula tests) - 2.5 + 3 hours (parallel)
4. Task 4 (Integration tests) - 3 hours (depends on Task 2, Task 3)
5. Task 6 (E2E tests) - 2.5 hours (depends on Task 2, Task 4)
6. Task 7 (Reporting) - 2 hours (depends on Tasks 3-6)
7. Task 8 (Documentation) - 2.5 hours (depends on all tasks)

**Success Criteria**:
- ✓ All test categories (sanity, integration, formulas, E2E) are implemented
- ✓ Test execution times: sanity < 2m, integration < 3m, formulas < 4m, E2E < 5m
- ✓ All tests pass on pre-production environment
- ✓ HTML, JSON, and summary reports are generated
- ✓ Slack integration notifies team of results
- ✓ Documentation enables non-automation testers to modify tests
- ✓ Onboarding checklist allows new team members to contribute
- ✓ All data is isolated per test; tests can run in parallel safely
- ✓ Credentials are managed securely via environment variables
- ✓ Production environment restrictions are enforced (read-only tests only)

/**
 * Sanity Test: Smoke Tests - Basic Page Load
 * Validates that critical pages load without JavaScript errors
 * Tags: @sanity
 */

import { test, expect, Page } from '@playwright/test';
import { BasePage } from '../../pages/base.page';
import { manualAuthentication } from '../../fixtures/auth.fixture';

test.describe('Sanity: Homepage Smoke Tests @sanity', () => {
  let page: Page;
  let basePage: BasePage;

  test.beforeEach(async ({ browser }) => {
    // Create new page context for each test
    page = await browser.newPage();
    basePage = new BasePage(page);

    // Set up console error listener
    basePage.setupConsoleErrorListener();

    // Navigate to application
    await basePage.goto('/');

    // Perform manual authentication
    await manualAuthentication(page);
  });

  test.afterEach(async () => {
    // Verify no console errors occurred
    await basePage.assertNoConsoleErrors();

    // Close page
    await page.close();
  });

  test('should load homepage without errors', async () => {
    // Verify page loaded
    const url = await basePage.getCurrentUrl();
    expect(url).toContain('pre-konecarecontract');

    // Verify title
    const title = await basePage.getPageTitle();
    expect(title).toBeTruthy();

    // Take screenshot for reference
    await basePage.takeScreenshot('homepage-loaded.png');
  });

  test('should display main navigation', async () => {
    // Check for common navigation elements
    const navSelectors = [
      'nav',
      '[role="navigation"]',
      '[data-testid="main-nav"]',
      'header',
    ];

    let navFound = false;
    for (const selector of navSelectors) {
      if (await basePage.isElementVisible(selector)) {
        navFound = true;
        break;
      }
    }

    expect(navFound).toBe(true);
  });

  test('should have no console errors after page load', async () => {
    // Wait for page to stabilize
    await page.waitForLoadState('networkidle');

    // Assertions are handled in afterEach via assertNoConsoleErrors
    expect(true).toBe(true); // Placeholder - actual verification in afterEach
  });
});

test.describe('Sanity: User Menu Visibility @sanity', () => {
  let page: Page;
  let basePage: BasePage;

  test.beforeEach(async ({ browser }) => {
    page = await browser.newPage();
    basePage = new BasePage(page);
    basePage.setupConsoleErrorListener();

    await basePage.goto('/');
    await manualAuthentication(page);
  });

  test.afterEach(async () => {
    await basePage.assertNoConsoleErrors();
    await page.close();
  });

  test('should display user profile menu when authenticated', async () => {
    // Look for common user menu selectors after successful auth
    const userMenuSelectors = [
      '[data-testid="user-menu"]',
      '[data-testid="user-profile"]',
      'button:has-text("Profile")',
      '[aria-label="User menu"]',
    ];

    let menuFound = false;
    for (const selector of userMenuSelectors) {
      if (await basePage.isElementVisible(selector)) {
        menuFound = true;
        break;
      }
    }

    expect(menuFound).toBe(true);
  });
});

/**
 * Sanity Test: UI Rendering Tests
 * Validates that UI components render correctly without errors
 * Tags: @sanity
 */

import { test, expect } from '@playwright/test';
import { HomePage } from '../../pages/home.page';
import { OrdersPage } from '../../pages/orders.page';
import { ContractsPage } from '../../pages/contracts.page';
import { manualAuthentication } from '../../fixtures/auth.fixture';

test.describe('Sanity: UI Rendering @sanity', () => {
  test.beforeEach(async ({ page, browser }) => {
    // Set up console error and page error listeners
    const errors: string[] = [];
    
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`[Console] ${msg.text()}`);
      }
    });

    page.on('pageerror', (error) => {
      errors.push(`[Page Error] ${error.message}`);
    });

    (page as any).__consoleErrors = errors;

    // Navigate to home and authenticate
    const homePage = new HomePage(page);
    await homePage.goto();
    await manualAuthentication(page);
  });

  test.afterEach(async ({ page }) => {
    // Verify no JavaScript errors occurred
    const errors = (page as any).__consoleErrors || [];
    expect(errors).toEqual([]);
  });

  test('should render home page without errors', async ({ page }) => {
    const homePage = new HomePage(page);

    // Wait for full page load
    await page.waitForLoadState('networkidle');

    // Verify main elements are visible
    expect(await homePage.isLoaded()).toBe(true);
    expect(await homePage.isNavVisible()).toBe(true);
    expect(await homePage.isUserLoggedIn()).toBe(true);
  });

  test('should render orders page correctly', async ({ page }) => {
    const homePage = new HomePage(page);
    const ordersPage = new OrdersPage(page);

    // Navigate to orders page
    await homePage.clickViewOrders();

    // Wait for full page load
    await page.waitForLoadState('networkidle');

    // Verify page rendered
    expect(await ordersPage.isLoaded()).toBe(true);

    // Verify table is visible and has structure
    const orderCount = await ordersPage.getOrderCount();
    expect(typeof orderCount).toBe('number');
  });

  test('should render contracts page correctly', async ({ page }) => {
    const homePage = new HomePage(page);
    const contractsPage = new ContractsPage(page);

    // Navigate to contracts page
    await homePage.clickViewContracts();

    // Wait for full page load
    await page.waitForLoadState('networkidle');

    // Verify page rendered
    expect(await contractsPage.isLoaded()).toBe(true);

    // Verify table is visible
    const contractCount = await contractsPage.getContractCount();
    expect(typeof contractCount).toBe('number');
  });

  test('should handle dynamic content loading', async ({ page }) => {
    const homePage = new HomePage(page);
    const ordersPage = new OrdersPage(page);

    // Navigate to orders
    await homePage.clickViewOrders();
    await page.waitForLoadState('networkidle');

    // Search should trigger dynamic reload
    await ordersPage.searchOrder('TEST-ORDER');
    await page.waitForLoadState('networkidle');

    // Page should still be functional
    expect(await ordersPage.isLoaded()).toBe(true);
  });

  test('should maintain visual consistency across pages', async ({ page }) => {
    const homePage = new HomePage(page);
    const ordersPage = new OrdersPage(page);
    const contractsPage = new ContractsPage(page);

    // Navigate through pages and verify nav is always visible
    expect(await homePage.isNavVisible()).toBe(true);

    await homePage.clickViewOrders();
    expect(await ordersPage.isNavVisible()).toBe(true);

    await ordersPage.page.goBack();
    await homePage.clickViewContracts();
    expect(await contractsPage.isNavVisible()).toBe(true);
  });

  test('should have responsive layout', async ({ page }) => {
    const homePage = new HomePage(page);

    // Verify page loaded at default viewport
    expect(await homePage.isLoaded()).toBe(true);

    // Take screenshot for visual regression comparison (if using visual testing tools)
    await page.screenshot({ path: 'test-results/home-page-layout.png', fullPage: true });
  });
});

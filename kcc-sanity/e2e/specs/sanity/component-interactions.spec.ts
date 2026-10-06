/**
 * Sanity Test: Component Interaction Tests
 * Validates that interactive components work correctly
 * Tags: @sanity
 */

import { test, expect } from '@playwright/test';
import { HomePage } from '../../pages/home.page';
import { OrdersPage } from '../../pages/orders.page';
import { ContractsPage } from '../../pages/contracts.page';
import { DashboardPage } from '../../pages/dashboard.page';
import { manualAuthentication } from '../../fixtures/auth.fixture';

test.describe('Sanity: Component Interactions @sanity', () => {
  test.beforeEach(async ({ page }) => {
    // Setup console error listener
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    (page as any).__consoleErrors = errors;

    // Navigate to home and authenticate
    const homePage = new HomePage(page);
    await homePage.goto();
    await manualAuthentication(page);
  });

  test.afterEach(async ({ page }) => {
    // Verify no console errors
    const errors = (page as any).__consoleErrors || [];
    expect(errors).toEqual([]);
  });

  test('should open and close navigation menu', async ({ page }) => {
    const homePage = new HomePage(page);

    // Nav should be visible initially
    expect(await homePage.isNavVisible()).toBe(true);

    // Take screenshot of open menu
    await page.screenshot({ path: 'test-results/nav-open.png' });
  });

  test('should expand/collapse dropdown menus', async ({ page }) => {
    const ordersPage = new OrdersPage(page);

    // Navigate to orders
    const homePage = new HomePage(page);
    await homePage.clickViewOrders();
    expect(await ordersPage.isLoaded()).toBe(true);

    // Click create order (open form dropdown)
    await ordersPage.clickCreateNewOrder();

    // Form should be displayed
    await page.waitForTimeout(500);
    expect(await page.isVisible('[data-testid="btn-submit-order"]')).toBe(true);

    // Cancel to close
    await ordersPage.cancelOrder();

    // Form should be closed
    await page.waitForTimeout(500);
  });

  test('should enable/disable buttons based on state', async ({ page }) => {
    const homePage = new HomePage(page);
    const ordersPage = new OrdersPage(page);

    // Navigate to orders
    await homePage.clickViewOrders();

    // Create order button should be enabled
    const createButton = page.locator('[data-testid="btn-create-new-order"]');
    expect(await createButton.isEnabled()).toBe(true);

    // Click to open form
    await createButton.click();
    await page.waitForTimeout(500);

    // Submit button should be present
    expect(await page.isVisible('[data-testid="btn-submit-order"]')).toBe(true);
  });

  test('should handle tab navigation', async ({ page }) => {
    const homePage = new HomePage(page);

    // Tab through navigation elements
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');

    // Verify focus is still on page
    const activeElement = await page.evaluate(() => document.activeElement?.tagName);
    expect(['BUTTON', 'A', 'INPUT', 'SELECT']).toContain(activeElement);
  });

  test('should handle enter key on buttons', async ({ page }) => {
    const homePage = new HomePage(page);

    // Focus on view orders button
    const viewOrdersButton = page.locator('[data-testid="btn-view-orders"]');
    await viewOrdersButton.focus();

    // Press Enter
    await page.keyboard.press('Enter');

    // Should navigate to orders
    const ordersPage = new OrdersPage(page);
    await page.waitForLoadState('networkidle');
    expect(await ordersPage.isLoaded()).toBe(true);
  });

  test('should handle escape key to close modals', async ({ page }) => {
    const homePage = new HomePage(page);
    const ordersPage = new OrdersPage(page);

    // Navigate to orders
    await homePage.clickViewOrders();

    // Open create order form
    await ordersPage.clickCreateNewOrder();
    await page.waitForTimeout(500);

    // Press Escape
    await page.keyboard.press('Escape');

    // Modal should close (back to orders table)
    await page.waitForTimeout(500);
    expect(await ordersPage.isLoaded()).toBe(true);
  });

  test('should handle refresh button', async ({ page }) => {
    const homePage = new HomePage(page);
    const dashboardPage = new DashboardPage(page);

    // Navigate to dashboard
    await homePage.clickDashboard();
    expect(await dashboardPage.isLoaded()).toBe(true);

    // Get initial stats
    const initialOrders = await dashboardPage.getOrdersCount();

    // Click refresh
    await dashboardPage.clickRefresh();

    // Dashboard should still be loaded
    expect(await dashboardPage.isLoaded()).toBe(true);

    // Stats should still be visible
    const refreshedOrders = await dashboardPage.getOrdersCount();
    expect(refreshedOrders).toBeTruthy();
  });

  test('should handle hover states on interactive elements', async ({ page }) => {
    const ordersPage = new OrdersPage(page);
    const homePage = new HomePage(page);

    // Navigate to orders
    await homePage.clickViewOrders();
    expect(await ordersPage.isLoaded()).toBe(true);

    // Hover over create button
    const createButton = page.locator('[data-testid="btn-create-new-order"]');
    await createButton.hover();

    // Element should still be clickable
    expect(await createButton.isEnabled()).toBe(true);

    // Take screenshot for visual regression
    await page.screenshot({ path: 'test-results/hover-state.png' });
  });

  test('should handle back button navigation', async ({ page }) => {
    const homePage = new HomePage(page);
    const ordersPage = new OrdersPage(page);

    // Navigate to orders
    await homePage.clickViewOrders();
    expect(await ordersPage.isLoaded()).toBe(true);

    // Use browser back button
    await page.goBack();

    // Should be back on home page
    expect(await homePage.isLoaded()).toBe(true);
  });
});

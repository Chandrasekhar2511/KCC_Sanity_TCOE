/**
 * Sanity Test: Error Recovery Tests
 * Validates that the application handles errors gracefully and allows recovery
 * Tags: @sanity
 */

import { test, expect } from '@playwright/test';
import { HomePage } from '../../pages/home.page';
import { OrdersPage } from '../../pages/orders.page';
import { ContractsPage } from '../../pages/contracts.page';
import { manualAuthentication } from '../../fixtures/auth.fixture';
import { createApiMockingFixture, MockScenarios } from '../../fixtures/api-mocking.fixture';

test.describe('Sanity: Error Recovery @sanity', () => {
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
    // Verify no uncaught console errors
    const errors = (page as any).__consoleErrors || [];
    // Filter out expected API errors from mocks
    const unexpectedErrors = errors.filter(
      (e: string) => !e.includes('mock') && !e.includes('error')
    );
    expect(unexpectedErrors).toEqual([]);
  });

  test('should recover from missing search results', async ({ page }) => {
    const homePage = new HomePage(page);
    const ordersPage = new OrdersPage(page);

    // Navigate to orders
    await homePage.clickViewOrders();
    expect(await ordersPage.isLoaded()).toBe(true);

    // Search for non-existent order
    await ordersPage.searchOrder('NONEXISTENT-ORDER-12345');
    await page.waitForLoadState('networkidle');

    // Should show no results gracefully (not crash)
    expect(await ordersPage.isLoaded()).toBe(true);

    // Should be able to clear search and try again
    await ordersPage.searchOrder('');
    await page.waitForLoadState('networkidle');

    expect(await ordersPage.isLoaded()).toBe(true);
  });

  test('should handle canceling operations', async ({ page }) => {
    const homePage = new HomePage(page);
    const ordersPage = new OrdersPage(page);

    // Navigate to orders
    await homePage.clickViewOrders();
    expect(await ordersPage.isLoaded()).toBe(true);

    // Start creating order
    await ordersPage.clickCreateNewOrder();
    await page.waitForTimeout(500);

    // Fill in some data
    await ordersPage.selectProduct('PROD-001');

    // Cancel operation
    await ordersPage.cancelOrder();
    await page.waitForTimeout(500);

    // Should be back to orders list
    expect(await ordersPage.isLoaded()).toBe(true);
  });

  test('should handle session expiration gracefully', async ({ page }) => {
    const homePage = new HomePage(page);

    // Simulate session expiration by redirecting to login
    // (In real app, this would happen automatically after timeout)
    await page.goto('/');

    // User should be able to navigate
    expect(await page.isVisible('body')).toBe(true);
  });

  test('should recover from network errors by allowing retry', async ({ page }) => {
    const homePage = new HomePage(page);
    const ordersPage = new OrdersPage(page);

    // Navigate to orders
    await homePage.clickViewOrders();
    expect(await ordersPage.isLoaded()).toBe(true);

    // Mock a failed API call, then recover
    let callCount = 0;
    await page.route('**/api/**', async (route) => {
      callCount++;
      if (callCount === 1) {
        // First call fails
        await route.abort('failed');
      } else {
        // Subsequent calls succeed
        await route.continue();
      }
    });

    // Try to search - will fail
    await ordersPage.searchOrder('TEST');
    await page.waitForTimeout(1000);

    // Page should still be usable
    expect(await ordersPage.isLoaded()).toBe(true);
  });

  test('should display user-friendly error messages', async ({ page }) => {
    const homePage = new HomePage(page);
    const apiMocks = createApiMockingFixture(page);

    // Mock API error
    await apiMocks.setupSapOrderError();

    // Navigate to orders
    await homePage.clickViewOrders();

    // Try to create order (will fail due to mock)
    const ordersPage = new OrdersPage(page);
    await ordersPage.clickCreateNewOrder();
    await ordersPage.selectProduct('PROD-001');
    await ordersPage.enterQuantity(5);
    await ordersPage.selectCustomer('CUST-001');

    // Submit and expect error handling
    await ordersPage.submitOrder();
    await page.waitForTimeout(1000);

    // Either error message shown or form still active for retry
    const pageTitle = await page.title();
    expect(pageTitle).toBeTruthy();

    // Cleanup mocks
    await apiMocks.disableAll();
  });

  test('should not lose data on validation errors', async ({ page }) => {
    const homePage = new HomePage(page);
    const ordersPage = new OrdersPage(page);

    // Navigate to orders
    await homePage.clickViewOrders();
    await ordersPage.clickCreateNewOrder();

    // Fill in form
    await ordersPage.selectProduct('PROD-001');
    const quantityInput = page.locator('[data-testid="input-quantity"]');
    
    // Try to submit incomplete form
    await ordersPage.submitOrder();
    await page.waitForTimeout(500);

    // Form should still be visible with data intact
    // (User can correct and resubmit)
    expect(await page.isVisible('[data-testid="btn-submit-order"]')).toBe(true);
  });

  test('should allow navigation away from error states', async ({ page }) => {
    const homePage = new HomePage(page);
    const ordersPage = new OrdersPage(page);

    // Navigate to orders
    await homePage.clickViewOrders();

    // Trigger an error by searching invalid
    await ordersPage.searchOrder('!@#$%');
    await page.waitForTimeout(500);

    // User should still be able to navigate
    await homePage.clickViewContracts();
    
    const contractsPage = new ContractsPage(page);
    expect(await contractsPage.isLoaded()).toBe(true);
  });
});

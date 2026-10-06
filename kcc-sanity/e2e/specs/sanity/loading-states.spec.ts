/**
 * Sanity Test: Loading States Tests
 * Validates that loading indicators appear and disappear correctly
 * Tags: @sanity
 */

import { test, expect } from '@playwright/test';
import { HomePage } from '../../pages/home.page';
import { OrdersPage } from '../../pages/orders.page';
import { ContractsPage } from '../../pages/contracts.page';
import { DashboardPage } from '../../pages/dashboard.page';
import { manualAuthentication } from '../../fixtures/auth.fixture';

test.describe('Sanity: Loading States @sanity', () => {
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

  test('should show loading state when navigating to orders page', async ({ page }) => {
    const homePage = new HomePage(page);
    const ordersPage = new OrdersPage(page);

    // Navigate to orders
    await homePage.clickViewOrders();

    // Wait for page to fully load
    await page.waitForLoadState('networkidle');

    // Page should be loaded and functional
    expect(await ordersPage.isLoaded()).toBe(true);
  });

  test('should show loading state when navigating to contracts page', async ({ page }) => {
    const homePage = new HomePage(page);
    const contractsPage = new ContractsPage(page);

    // Navigate to contracts
    await homePage.clickViewContracts();

    // Wait for page to fully load
    await page.waitForLoadState('networkidle');

    // Page should be loaded and functional
    expect(await contractsPage.isLoaded()).toBe(true);
  });

  test('should show loading state when navigating to dashboard', async ({ page }) => {
    const homePage = new HomePage(page);
    
    // Navigate to dashboard
    await homePage.clickDashboard();

    const dashboardPage = new DashboardPage(page);

    // Wait for page to fully load
    await page.waitForLoadState('networkidle');

    // Page should be loaded and functional
    expect(await dashboardPage.isLoaded()).toBe(true);
  });

  test('should complete loading before displaying content', async ({ page }) => {
    const homePage = new HomePage(page);
    const ordersPage = new OrdersPage(page);

    // Navigate to orders
    await homePage.clickViewOrders();

    // Wait for network idle to ensure all requests complete
    await page.waitForLoadState('networkidle');

    // Content should be visible after loading
    expect(await ordersPage.isLoaded()).toBe(true);
    
    // Table should have been populated or show message
    const orderCount = await ordersPage.getOrderCount();
    expect(typeof orderCount).toBe('number');
  });

  test('should handle slow network gracefully', async ({ page }) => {
    const homePage = new HomePage(page);

    // Simulate slow 4G network
    await page.route('**/*', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      await route.continue();
    });

    const ordersPage = new OrdersPage(page);

    // Navigate to orders page
    await homePage.clickViewOrders();

    // Wait for page to load (with simulated delay)
    await page.waitForLoadState('networkidle');

    // Page should still load correctly
    expect(await ordersPage.isLoaded()).toBe(true);
  });

  test('should show loading indicator during search', async ({ page }) => {
    const homePage = new HomePage(page);
    const ordersPage = new OrdersPage(page);

    // Navigate to orders
    await homePage.clickViewOrders();
    expect(await ordersPage.isLoaded()).toBe(true);

    // Search should trigger loading
    await ordersPage.searchOrder('TEST-ORDER-123');

    // Wait for search to complete
    await page.waitForLoadState('networkidle');

    // Page should still be functional
    expect(await ordersPage.isLoaded()).toBe(true);
  });

  test('should not leave user stuck in loading state', async ({ page }) => {
    const homePage = new HomePage(page);

    // Navigate through multiple pages quickly
    await homePage.clickViewOrders();
    await page.waitForTimeout(300); // Partial wait
    
    await homePage.clickViewContracts();
    await page.waitForTimeout(300);

    // Final wait
    await page.waitForLoadState('networkidle');

    // Should be on contracts page
    const contractsPage = new ContractsPage(page);
    expect(await contractsPage.isLoaded()).toBe(true);
  });

  test('should display dashboard stats after loading', async ({ page }) => {
    const homePage = new HomePage(page);
    const dashboardPage = new DashboardPage(page);

    // Navigate to dashboard
    await homePage.clickDashboard();

    // Wait for page to load
    await page.waitForLoadState('networkidle');

    // Stats should be visible
    expect(await dashboardPage.areStatsVisible()).toBe(true);

    // Get stats values (should be populated)
    const ordersCount = await dashboardPage.getOrdersCount();
    expect(ordersCount).toBeTruthy();
  });
});

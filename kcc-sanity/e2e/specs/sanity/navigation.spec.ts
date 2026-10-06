/**
 * Sanity Test: Navigation Tests
 * Validates that navigation menus and links work correctly
 * Tags: @sanity
 */

import { test, expect } from '@playwright/test';
import { HomePage } from '../../pages/home.page';
import { OrdersPage } from '../../pages/orders.page';
import { ContractsPage } from '../../pages/contracts.page';
import { manualAuthentication } from '../../fixtures/auth.fixture';

test.describe('Sanity: Navigation @sanity', () => {
  test.beforeEach(async ({ page, browser }) => {
    // Set up console error listener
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

  test('should navigate from home to orders page', async ({ page }) => {
    const homePage = new HomePage(page);
    
    // Verify home page is loaded
    expect(await homePage.isLoaded()).toBe(true);

    // Click view orders
    await homePage.clickViewOrders();

    // Verify orders page loaded
    const ordersPage = new OrdersPage(page);
    expect(await ordersPage.isLoaded()).toBe(true);

    // Verify URL changed
    const url = await homePage.getCurrentUrl();
    expect(url).toContain('/orders');
  });

  test('should navigate from home to contracts page', async ({ page }) => {
    const homePage = new HomePage(page);
    
    // Verify home page is loaded
    expect(await homePage.isLoaded()).toBe(true);

    // Click view contracts
    await homePage.clickViewContracts();

    // Verify contracts page loaded
    const contractsPage = new ContractsPage(page);
    expect(await contractsPage.isLoaded()).toBe(true);

    // Verify URL changed
    const url = await homePage.getCurrentUrl();
    expect(url).toContain('/contracts');
  });

  test('should navigate from orders back to home', async ({ page }) => {
    const homePage = new HomePage(page);
    const ordersPage = new OrdersPage(page);

    // Navigate to orders
    await homePage.clickViewOrders();
    expect(await ordersPage.isLoaded()).toBe(true);

    // Go back to home
    await page.goBack();

    // Verify home page loaded
    expect(await homePage.isLoaded()).toBe(true);
  });

  test('should have visible navigation menu on all pages', async ({ page }) => {
    const homePage = new HomePage(page);

    // Check nav on home page
    expect(await homePage.isNavVisible()).toBe(true);

    // Navigate to orders and check nav
    await homePage.clickViewOrders();
    const ordersPage = new OrdersPage(page);
    expect(await ordersPage.isNavVisible()).toBe(true);

    // Navigate to contracts and check nav
    await homePage.clickViewContracts();
    const contractsPage = new ContractsPage(page);
    expect(await contractsPage.isNavVisible()).toBe(true);
  });

  test('should display user profile when logged in', async ({ page }) => {
    const homePage = new HomePage(page);

    // Verify user is logged in (profile visible)
    expect(await homePage.isUserLoggedIn()).toBe(true);
  });
});

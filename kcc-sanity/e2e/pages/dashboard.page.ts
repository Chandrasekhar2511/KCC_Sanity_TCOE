/**
 * Dashboard Page Object
 * Encapsulates selectors and methods for the dashboard page
 */

import { Page } from '@playwright/test';
import { BasePage } from './base.page';

export class DashboardPage extends BasePage {
  // Selectors
  private selectors = {
    pageTitle: '[data-testid="dashboard-page-title"]',
    ordersCountCard: '[data-testid="card-orders-count"]',
    contractsCountCard: '[data-testid="card-contracts-count"]',
    totalRevenueCard: '[data-testid="card-total-revenue"]',
    recentOrdersSection: '[data-testid="section-recent-orders"]',
    recentOrdersTable: '[data-testid="table-recent-orders"]',
    recentOrderRows: '[data-testid="recent-order-row"]',
    contractsExpiringSection: '[data-testid="section-contracts-expiring"]',
    contractsExpiringTable: '[data-testid="table-contracts-expiring"]',
    statsRefreshButton: '[data-testid="btn-refresh-stats"]',
    loadingSpinner: '[data-testid="loading-spinner"]',
    errorMessage: '[data-testid="error-message"]',
    emptyState: '[data-testid="empty-state"]',
    dashboardGrid: '[data-testid="dashboard-grid"]',
  };

  constructor(page: Page) {
    super(page);
  }

  /**
   * Navigate to dashboard page
   */
  async goto(): Promise<void> {
    await super.goto('/dashboard');
    await this.waitForPageLoad();
  }

  /**
   * Wait for page to load
   */
  async waitForPageLoad(): Promise<void> {
    await super.waitForElement(this.selectors.pageTitle, 10000);
  }

  /**
   * Check if dashboard page is loaded
   */
  async isLoaded(): Promise<boolean> {
    return await super.isElementVisible(this.selectors.pageTitle);
  }

  /**
   * Get total orders count
   */
  async getOrdersCount(): Promise<string> {
    return await super.getText(this.selectors.ordersCountCard);
  }

  /**
   * Get total contracts count
   */
  async getContractsCount(): Promise<string> {
    return await super.getText(this.selectors.contractsCountCard);
  }

  /**
   * Get total revenue value
   */
  async getTotalRevenue(): Promise<string> {
    return await super.getText(this.selectors.totalRevenueCard);
  }

  /**
   * Check if stats cards are visible
   */
  async areStatsVisible(): Promise<boolean> {
    return (
      (await super.isElementVisible(this.selectors.ordersCountCard)) &&
      (await super.isElementVisible(this.selectors.contractsCountCard)) &&
      (await super.isElementVisible(this.selectors.totalRevenueCard))
    );
  }

  /**
   * Check if recent orders section is visible
   */
  async isRecentOrdersSectionVisible(): Promise<boolean> {
    return await super.isElementVisible(this.selectors.recentOrdersSection);
  }

  /**
   * Check if contracts expiring section is visible
   */
  async isContractsExpiringSectionVisible(): Promise<boolean> {
    return await super.isElementVisible(this.selectors.contractsExpiringSection);
  }

  /**
   * Get number of recent orders displayed
   */
  async getRecentOrdersCount(): Promise<number> {
    return await this.page.locator(this.selectors.recentOrderRows).count();
  }

  /**
   * Click refresh stats button
   */
  async clickRefresh(): Promise<void> {
    await super.click(this.selectors.statsRefreshButton);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Check if loading spinner is visible
   */
  async isLoadingVisible(): Promise<boolean> {
    return await super.isElementVisible(this.selectors.loadingSpinner);
  }

  /**
   * Wait for loading to complete
   */
  async waitForLoadingComplete(): Promise<void> {
    await this.page.waitForSelector(this.selectors.loadingSpinner, {
      state: 'hidden',
      timeout: 10000,
    });
  }

  /**
   * Check if error message is displayed
   */
  async isErrorDisplayed(): Promise<boolean> {
    return await super.isElementVisible(this.selectors.errorMessage);
  }

  /**
   * Check if empty state is displayed
   */
  async isEmptyStateDisplayed(): Promise<boolean> {
    return await super.isElementVisible(this.selectors.emptyState);
  }

  /**
   * Get dashboard grid
   */
  async isDashboardGridVisible(): Promise<boolean> {
    return await super.isElementVisible(this.selectors.dashboardGrid);
  }
}

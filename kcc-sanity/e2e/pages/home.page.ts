/**
 * Home Page Object
 * Encapsulates selectors and methods for the homepage
 */

import { Page } from '@playwright/test';
import { BasePage } from './base.page';

export class HomePage extends BasePage {
  // Selectors
  private selectors = {
    pageTitle: '[data-testid="home-page-title"]',
    welcomeMessage: '[data-testid="welcome-message"]',
    createOrderButton: '[data-testid="btn-create-order"]',
    viewOrdersButton: '[data-testid="btn-view-orders"]',
    viewContractsButton: '[data-testid="btn-view-contracts"]',
    dashboardButton: '[data-testid="btn-dashboard"]',
    mainNav: '[data-testid="main-nav"]',
    userProfile: '[data-testid="user-profile"]',
    logoutButton: '[data-testid="btn-logout"]',
  };

  constructor(page: Page) {
    super(page);
  }

  /**
   * Navigate to home page
   */
  async goto(): Promise<void> {
    await super.goto('/');
    await this.waitForPageLoad();
  }

  /**
   * Wait for page to load
   */
  async waitForPageLoad(): Promise<void> {
    await super.waitForElement(this.selectors.pageTitle, 10000);
  }

  /**
   * Check if home page is loaded
   */
  async isLoaded(): Promise<boolean> {
    return await super.isElementVisible(this.selectors.pageTitle);
  }

  /**
   * Get welcome message text
   */
  async getWelcomeMessage(): Promise<string> {
    return await super.getText(this.selectors.welcomeMessage);
  }

  /**
   * Click "Create Order" button
   */
  async clickCreateOrder(): Promise<void> {
    await super.click(this.selectors.createOrderButton);
  }

  /**
   * Click "View Orders" button
   */
  async clickViewOrders(): Promise<void> {
    await super.click(this.selectors.viewOrdersButton);
  }

  /**
   * Click "View Contracts" button
   */
  async clickViewContracts(): Promise<void> {
    await super.click(this.selectors.viewContractsButton);
  }

  /**
   * Click "Dashboard" button
   */
  async clickDashboard(): Promise<void> {
    await super.click(this.selectors.dashboardButton);
  }

  /**
   * Check if main navigation is visible
   */
  async isNavVisible(): Promise<boolean> {
    return await super.isElementVisible(this.selectors.mainNav);
  }

  /**
   * Check if user profile is visible (indicates logged in)
   */
  async isUserLoggedIn(): Promise<boolean> {
    return await super.isElementVisible(this.selectors.userProfile);
  }

  /**
   * Logout from application
   */
  async logout(): Promise<void> {
    await super.click(this.selectors.userProfile);
    await super.click(this.selectors.logoutButton);
  }
}

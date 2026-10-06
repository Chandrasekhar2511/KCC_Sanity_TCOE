/**
 * Orders Page Object
 * Encapsulates selectors and methods for the orders page
 */

import { Page } from '@playwright/test';
import { BasePage } from './base.page';

export class OrdersPage extends BasePage {
  // Selectors
  private selectors = {
    pageTitle: '[data-testid="orders-page-title"]',
    createOrderButton: '[data-testid="btn-create-new-order"]',
    orderTable: '[data-testid="orders-table"]',
    orderRows: '[data-testid="order-row"]',
    orderIdCell: (orderId: string) => `[data-testid="order-${orderId}"]`,
    productInput: '[data-testid="input-product-select"]',
    quantityInput: '[data-testid="input-quantity"]',
    customerSelect: '[data-testid="select-customer"]',
    submitButton: '[data-testid="btn-submit-order"]',
    cancelButton: '[data-testid="btn-cancel"]',
    orderStatus: '[data-testid="order-status"]',
    orderTotal: '[data-testid="order-total"]',
    searchInput: '[data-testid="input-search-order"]',
    filterButton: '[data-testid="btn-filter"]',
  };

  constructor(page: Page) {
    super(page);
  }

  /**
   * Navigate to orders page
   */
  async goto(): Promise<void> {
    await super.goto('/orders');
    await this.waitForPageLoad();
  }

  /**
   * Wait for page to load
   */
  async waitForPageLoad(): Promise<void> {
    await super.waitForElement(this.selectors.pageTitle, 10000);
  }

  /**
   * Check if orders page is loaded
   */
  async isLoaded(): Promise<boolean> {
    return await super.isElementVisible(this.selectors.pageTitle);
  }

  /**
   * Click "Create New Order" button
   */
  async clickCreateNewOrder(): Promise<void> {
    await super.click(this.selectors.createOrderButton);
  }

  /**
   * Fill in product selection
   */
  async selectProduct(productId: string): Promise<void> {
    await super.click(this.selectors.productInput);
    await super.selectOption(this.selectors.productInput, productId);
  }

  /**
   * Fill in quantity
   */
  async enterQuantity(quantity: number): Promise<void> {
    await super.fill(this.selectors.quantityInput, quantity.toString());
  }

  /**
   * Select customer
   */
  async selectCustomer(customerId: string): Promise<void> {
    await super.click(this.selectors.customerSelect);
    await super.selectOption(this.selectors.customerSelect, customerId);
  }

  /**
   * Submit order creation form
   */
  async submitOrder(): Promise<void> {
    await super.click(this.selectors.submitButton);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Cancel order creation
   */
  async cancelOrder(): Promise<void> {
    await super.click(this.selectors.cancelButton);
  }

  /**
   * Get order status
   */
  async getOrderStatus(orderId: string): Promise<string> {
    const cellSelector = `${this.selectors.orderIdCell(orderId)} ${this.selectors.orderStatus}`;
    return await super.getText(cellSelector);
  }

  /**
   * Get order total
   */
  async getOrderTotal(orderId: string): Promise<string> {
    const cellSelector = `${this.selectors.orderIdCell(orderId)} ${this.selectors.orderTotal}`;
    return await super.getText(cellSelector);
  }

  /**
   * Search for order
   */
  async searchOrder(orderId: string): Promise<void> {
    await super.fill(this.selectors.searchInput, orderId);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Get number of orders displayed
   */
  async getOrderCount(): Promise<number> {
    return await this.page.locator(this.selectors.orderRows).count();
  }
}

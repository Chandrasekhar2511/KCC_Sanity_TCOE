/**
 * Contracts Page Object
 * Encapsulates selectors and methods for the contracts page
 */

import { Page } from '@playwright/test';
import { BasePage } from './base.page';

export class ContractsPage extends BasePage {
  // Selectors
  private selectors = {
    pageTitle: '[data-testid="contracts-page-title"]',
    createContractButton: '[data-testid="btn-create-new-contract"]',
    contractTable: '[data-testid="contracts-table"]',
    contractRows: '[data-testid="contract-row"]',
    contractIdCell: (contractId: string) => `[data-testid="contract-${contractId}"]`,
    customerSelect: '[data-testid="select-customer"]',
    contractTypeSelect: '[data-testid="select-contract-type"]',
    startDateInput: '[data-testid="input-start-date"]',
    endDateInput: '[data-testid="input-end-date"]',
    activateButton: '[data-testid="btn-activate-contract"]',
    renewButton: '[data-testid="btn-renew-contract"]',
    contractStatus: '[data-testid="contract-status"]',
    submitButton: '[data-testid="btn-submit-contract"]',
    cancelButton: '[data-testid="btn-cancel"]',
    searchInput: '[data-testid="input-search-contract"]',
  };

  constructor(page: Page) {
    super(page);
  }

  /**
   * Navigate to contracts page
   */
  async goto(): Promise<void> {
    await super.goto('/contracts');
    await this.waitForPageLoad();
  }

  /**
   * Wait for page to load
   */
  async waitForPageLoad(): Promise<void> {
    await super.waitForElement(this.selectors.pageTitle, 10000);
  }

  /**
   * Check if contracts page is loaded
   */
  async isLoaded(): Promise<boolean> {
    return await super.isElementVisible(this.selectors.pageTitle);
  }

  /**
   * Click "Create New Contract" button
   */
  async clickCreateNewContract(): Promise<void> {
    await super.click(this.selectors.createContractButton);
  }

  /**
   * Select customer
   */
  async selectCustomer(customerId: string): Promise<void> {
    await super.click(this.selectors.customerSelect);
    await super.selectOption(this.selectors.customerSelect, customerId);
  }

  /**
   * Select contract type
   */
  async selectContractType(contractType: string): Promise<void> {
    await super.selectOption(this.selectors.contractTypeSelect, contractType);
  }

  /**
   * Enter start date
   */
  async enterStartDate(date: string): Promise<void> {
    await super.fill(this.selectors.startDateInput, date);
  }

  /**
   * Enter end date
   */
  async enterEndDate(date: string): Promise<void> {
    await super.fill(this.selectors.endDateInput, date);
  }

  /**
   * Activate contract
   */
  async activateContract(): Promise<void> {
    await super.click(this.selectors.activateButton);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Renew contract
   */
  async renewContract(): Promise<void> {
    await super.click(this.selectors.renewButton);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Get contract status
   */
  async getContractStatus(contractId: string): Promise<string> {
    const cellSelector = `${this.selectors.contractIdCell(contractId)} ${this.selectors.contractStatus}`;
    return await super.getText(cellSelector);
  }

  /**
   * Submit contract creation form
   */
  async submitContract(): Promise<void> {
    await super.click(this.selectors.submitButton);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Cancel contract creation
   */
  async cancelContract(): Promise<void> {
    await super.click(this.selectors.cancelButton);
  }

  /**
   * Search for contract
   */
  async searchContract(contractId: string): Promise<void> {
    await super.fill(this.selectors.searchInput, contractId);
    await this.page.waitForLoadState('networkidle');
  }
}

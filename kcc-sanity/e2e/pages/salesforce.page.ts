/**
 * Salesforce Page Object
 * Encapsulates all Salesforce-specific page interactions and locators
 * Follows Page Object Model pattern for maintainability
 */

import { Page, expect } from '@playwright/test';
import { BasePage } from './base.page.ts';

export interface OpportunityFormData {
  businessType: string;
  quantity: number;
  amount: number;
  opportunityCategory: string;
  opportunityName: string;
  accountName: string;
  siteCountry: string;
  closeDateUi: string;
  serviceStartDateUi: string;
}

export class SalesforcePage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  /**
   * Navigate to Salesforce home
   * @param homeUrl Salesforce home URL
   */
  async gotoHome(homeUrl: string): Promise<void> {
    await this.page.goto(homeUrl, { waitUntil: 'domcontentloaded' });
  }

  /**
   * Check if currently on login page
   * @returns true if on login page
   */
  async isOnLoginPage(): Promise<boolean> {
    const url = this.page.url();
    return /login|\/secur\/|salesforce\.com\/\?ec=/i.test(url);
  }

  /**
   * Navigate to Opportunities and start creating new opportunity
   */
  async startOpportunityCreation(): Promise<void> {
    await this.page.getByRole('link', { name: 'Opportunities' }).click();
    await this.page.getByRole('button', { name: 'New' }).click();
  }

  /**
   * Select maintenance opportunity record type and proceed to form
   */
  async proceedToOpportunityForm(): Promise<void> {
    await this.page.getByLabel('Record Type', { exact: true }).selectOption('0121r000000ie9yAAA');
    await this.page.getByRole('button', { name: 'Continue' }).click();

    await expect(
      this.page.getByRole('textbox', { name: 'Opportunity Name' }),
      'Opportunity form did not open after selecting record type and clicking Continue.'
    ).toBeVisible({ timeout: 30000 });

    await this.waitForFormReady();
  }

  /**
   * Wait for form loading spinners to disappear
   */
  async waitForFormReady(): Promise<void> {
    const spinner = this.page.locator('.slds-spinner, [role="progressbar"], lightning-spinner').first();
    const isVisible = await spinner.isVisible({ timeout: 500 }).catch(() => false);
    if (isVisible) {
      await spinner.waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
    }
  }

  /**
   * Fill Business Type field
   */
  async selectBusinessType(businessType: string): Promise<void> {
    await this.page.getByRole('combobox', { name: 'Business Type' }).click();
    await this.page.getByRole('option', { name: businessType }).click();
  }

  /**
   * Fill Quantity field
   */
  async setQuantity(quantity: number): Promise<void> {
    const quantityField = this.page.getByRole('spinbutton', { name: 'Quantity', exact: true });
    await quantityField.click();
    await quantityField.fill(String(quantity));
  }

  /**
   * Fill Amount field
   */
  async setAmount(amount: number): Promise<void> {
    const amountField = this.page.getByRole('spinbutton', { name: 'Amount' });
    await amountField.click();
    await amountField.fill(String(amount));
  }

  /**
   * Fill Opportunity Category field
   */
  async selectOpportunityCategory(category: string): Promise<void> {
    await this.page.getByRole('combobox', { name: 'Opportunity Category' }).click();
    await this.page.getByRole('option', { name: category }).click();
  }

  /**
   * Fill Opportunity Name field
   */
  async setOpportunityName(name: string): Promise<void> {
    const nameField = this.page.getByRole('textbox', { name: 'Opportunity Name' });
    await nameField.click();
    await nameField.fill(name);
  }

  /**
   * Fill Account Name field with search capability
   */
  async selectAccountByName(accountName: string, displayName: string): Promise<void> {
    const accountField = this.page.getByRole('combobox', { name: 'Account Name' });
    const escapedDisplayName = displayName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matchingAccount = this.page
      .locator('lightning-base-combobox-formatted-text:visible')
      .filter({ hasText: new RegExp(`^${escapedDisplayName}$`) })
      .first();

    await accountField.click();

    for (const character of accountName) {
      await accountField.pressSequentially(character, { delay: 100 });
      if (await matchingAccount.isVisible().catch(() => false)) {
        await matchingAccount.click();
        return;
      }
    }

    await expect(matchingAccount, `Account option "${displayName}" was not found.`).toBeVisible({ timeout: 10000 });
    await matchingAccount.click();
  }

  /**
   * Fill Close Date field (format: DD/MM/YYYY)
   */
  async setCloseDate(closeDateUi: string): Promise<void> {
    const dateField = this.page.getByRole('textbox', { name: 'Close Date' });
    await dateField.fill(closeDateUi);
    // Tab away to defocus — do NOT press Escape as it closes the entire Lightning modal
    await dateField.press('Tab');
    // Brief settle time for Lightning to re-render dependent fields
    await this.page.waitForTimeout(2000);
  }

  /**
   * Select Lead Source (first available option)
   */
  async selectLeadSource(): Promise<void> {
    await this.selectFirstOption('Lead Source');
  }

  /**
   * Select Stage (first available option)
   */
  async selectStage(): Promise<void> {
    await this.selectFirstOption('Stage');
  }

  /**
   * Select Funding Sector (first available option)
   */
  async selectFundingSector(): Promise<void> {
    await this.selectFirstOption('Funding Sector');
  }

  /**
   * Select Market Segment (first available option)
   */
  async selectMarketSegment(): Promise<void> {
    await this.selectFirstOption('Market Segment');
  }

  /**
   * Select Site Country
   */
  async selectSiteCountry(siteCountry: string): Promise<void> {
    const countryField = this.page.getByRole('combobox', { name: 'Site Country', exact: true });

    await countryField.waitFor({ state: 'visible', timeout: 15000 });
    await countryField.click({ timeout: 15000 });
    await expect(countryField).toHaveAttribute('aria-expanded', 'true', { timeout: 5000 });
    await this.page.getByRole('option', { name: siteCountry, exact: true }).click();
  }

  /**
   * Select Branch Office (first available option)
   */
  async selectBranchOffice(): Promise<void> {
    await this.selectFirstOption('Branch Office');
    // Additional wait to ensure the field is properly set before validation
    await this.page.waitForTimeout(500);
  }

  /**
   * Fill Start On-Site Date field (format: DD/MM/YYYY)
   */
  async setStartOnSiteDate(serviceStartDateUi: string): Promise<void> {
    await this.page.getByRole('textbox', { name: 'Start On-Site Date/Service' }).fill(serviceStartDateUi);
  }

  /**
   * Generic method to select first available option from a combobox
   * Handles both native <select> and Lightning combobox components
   * @param fieldName Name of the field to select from
   */
  private async selectFirstOption(fieldName: string): Promise<void> {
    const element = this.page.getByRole('combobox', { name: fieldName });

    // Wait for element to be attached and visible (Lightning may re-render form sections)
    await element.waitFor({ state: 'visible', timeout: 15000 });

    const tagName = await element.evaluate(el => el.tagName.toLowerCase());

    if (tagName === 'select') {
      // Native <select> - use selectOption with index 1 (skip --None--)
      await element.selectOption({ index: 1 });
    } else {
      // Lightning combobox button - click to open (click() auto-waits for attached + stable)
      await element.click({ timeout: 15000 });

      // Retry click if dropdown didn't open (Lightning sometimes consumes first click for focus)
      let expanded = await element.getAttribute('aria-expanded');
      if (expanded !== 'true') {
        await this.page.waitForTimeout(500);
        await element.click({ timeout: 10000 });
        expanded = await element.getAttribute('aria-expanded');
      }

      // Wait for dropdown to fully open
      await expect(element).toHaveAttribute('aria-expanded', 'true', { timeout: 5000 });

      // Wait for options to render (especially important for dependent fields like Site State/Province)
      const listbox = this.page.locator(`[aria-owns="${await element.getAttribute('aria-controls')}"]`);
      await listbox.locator('[role="option"]').first().waitFor({ state: 'visible', timeout: 5000 }).catch(() => {
        // Options may not be detectable via role, but field still works — proceed
      });

      // Brief settle delay before keyboard navigation
      await this.page.waitForTimeout(300);

      // Select first non-None option via keyboard
      await element.press('ArrowDown');
      await element.press('Enter');
    }
  }

  /**
   * Validate that all required fields have been filled (not showing --None--)
   * @param fieldNames Array of field names to validate
   */
  async validateFieldsFilled(fieldNames: string[]): Promise<void> {
    for (const fieldName of fieldNames) {
      const value = await this.page.getByRole('combobox', { name: fieldName }).getAttribute('data-value');
      if (value === '--None--' || !value) {
        throw new Error(`Required field "${fieldName}" was not filled (still shows --None--)`);
      }
    }
  }

  /**
   * Save the opportunity form
   */
  async saveOpportunity(): Promise<void> {
    await this.page.getByRole('button', { name: 'Save', exact: true }).click();
  }

  /**
   * Validate success message (Salesforce Lightning toast notification)
   */
  async validateSuccessMessage(): Promise<void> {
    await expect(this.page.getByRole('status').filter({ hasText: /created|success|saved/i })).toBeVisible({ timeout: 30000 });
  }

  /**
   * Validate redirect to opportunity view page
   */
  async validateOpportunityViewRedirect(): Promise<void> {
    await expect(this.page).toHaveURL(/\/lightning\/r\/Opportunity\/.*\/view/, { timeout: 30000 });
  }

  /**
   * Complete opportunity creation flow with full form filling and validation
   */
  async createOpportunity(data: OpportunityFormData): Promise<void> {
    await this.startOpportunityCreation();
    await this.proceedToOpportunityForm();

    await this.selectBusinessType(data.businessType);
    await this.setQuantity(data.quantity);
    await this.setAmount(data.amount);
    await this.selectOpportunityCategory(data.opportunityCategory);
    await this.setOpportunityName(data.opportunityName);
    await this.selectAccountByName(data.accountName, data.accountName);
    await this.setCloseDate(data.closeDateUi);
    await this.selectLeadSource();
    await this.selectStage();
    await this.selectFundingSector();
    await this.selectMarketSegment();
    await this.selectSiteCountry(data.siteCountry);
    await this.selectBranchOffice();
    await this.setStartOnSiteDate(data.serviceStartDateUi);

    // Validate that all required comboboxes have been filled (not --None--)
    await this.validateFieldsFilled(['Lead Source', 'Stage', 'Site Country', 'Branch Office']);

    await this.saveOpportunity();
    await this.validateSuccessMessage();
    await this.validateOpportunityViewRedirect();
  }
}

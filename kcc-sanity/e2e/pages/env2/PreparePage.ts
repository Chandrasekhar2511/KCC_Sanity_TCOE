import { Locator, Page, Response } from '@playwright/test';

export class PreparePage {
  readonly refreshButton: Locator;
  readonly syncButton: Locator;
  readonly searchBox: Locator;
  readonly addContactButton: Locator;
  readonly linkContactsRolesButton: Locator;
  readonly addNewRoleButton: Locator;
  readonly contactCombobox: Locator;
  readonly roleCombobox: Locator;
  readonly firstDropdownOption: Locator;
  readonly saveButton: Locator;
  readonly backToPrepareButton: Locator;
  readonly selectedContactRadio: Locator;
  readonly addLocationButton: Locator;
  readonly elevatorSectionButton: Locator;
  readonly escalatorSectionButton: Locator;

  constructor(private readonly page: Page) {
    this.refreshButton = page.getByRole('button', { name: 'Refresh' });
    this.syncButton = page.getByRole('button', { name: 'Sync' });
    this.searchBox = page.getByRole('textbox', { name: 'Search' });
    this.addContactButton = page.getByRole('button', { name: 'Add contact' });
    this.linkContactsRolesButton = page.getByRole('button', { name: 'Link contacts/roles' });
    this.addNewRoleButton = page.getByRole('button', { name: /Add new role/ });
    this.contactCombobox = page.locator('#contact-combobox-0');
    this.roleCombobox = page.getByRole('textbox', { name: 'Select role' });
    this.firstDropdownOption = page.getByRole('option').first();
    this.saveButton = page.getByRole('button', { name: 'Save' });
    this.backToPrepareButton = page.locator('#button-back-to-prepare');
    this.selectedContactRadio = page.getByRole('radio');
    this.addLocationButton = page.getByRole('button', { name: 'Add location', exact: true });
    this.elevatorSectionButton = page.getByText('Elevator', { exact: true });
    this.escalatorSectionButton = page.getByText('Escalator', { exact: true });
  }

  async waitUntilReady(): Promise<void> {
    await this.refreshButton.waitFor({ state: 'visible', timeout: 120_000 });
    await this.searchBox.waitFor({ state: 'visible', timeout: 120_000 });
  }

  async refreshOpportunities(): Promise<void> {
    await Promise.all([
      this.page.waitForEvent('framenavigated', {
        predicate: (frame) => frame === this.page.mainFrame(),
        timeout: 60_000,
      }),
      this.refreshButton.click(),
    ]);
    await this.waitUntilReady();
  }

  async syncOpportunities(): Promise<void> {
    await this.syncButton.click();
  }

  async openLocationPage(): Promise<void> {
    await this.addLocationButton.waitFor({ state: 'visible', timeout: 30_000 });
    await this.addLocationButton.click();
  }

  async openElevatorPage(): Promise<void> {
    await this.elevatorSectionButton.waitFor({ state: 'visible', timeout: 30_000 });
    await this.elevatorSectionButton.click();
  }

  async openEscalatorPage(): Promise<void> {
    await this.escalatorSectionButton.waitFor({ state: 'visible', timeout: 30_000 });
    await this.escalatorSectionButton.click();
  }

  async backToPrepareAfterContact(): Promise<void> {
    await this.backToPrepareButton.waitFor({ state: 'visible', timeout: 30_000 });
    await this.backToPrepareButton.click();
    await this.page
      .getByText('Grouping', { exact: true })
      .waitFor({ state: 'visible', timeout: 30_000 });
  }

  async syncContactChanges(): Promise<Response> {
    const [response] = await Promise.all([
      this.page.waitForResponse(
        (candidate) => {
          const requestMethod = candidate.request().method();
          const requestUrl = new URL(candidate.url());
          return (
            ['POST', 'PUT', 'PATCH'].includes(requestMethod) &&
            requestUrl.pathname === '/api/backend/opportunity/saveOffer' &&
            requestUrl.searchParams.has('opportunityId')
          );
        },
        { timeout: 60_000 }
      ),
      this.syncButton.click(),
    ]);
    return response;
  }

  accountByName(accountName: string): Locator {
    const escapedAccountName = accountName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return this.page.locator('div').filter({
      hasText: new RegExp(`^${escapedAccountName}$`),
    });
  }

  accountSummaryByName(accountName: string): Locator {
    const escapedAccountName = accountName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return this.page
      .locator('[id^="accordion-summary-customer-accordion-"]:visible')
      .filter({
        hasText: new RegExp(
          `${escapedAccountName}\\s*\\d+\\s+Opportunit(?:y|ies)\\s*\\d+\\s+Contract`
        ),
      });
  }

  opportunityByName(opportunityName: string): Locator {
    return this.page
      .locator('[id^="desktop-children-customer-accordion-"]')
      .getByText(opportunityName, { exact: false });
  }

  opportunityCardByName(opportunityName: string): Locator {
    return this.opportunityByName(opportunityName).locator(
      'xpath=ancestor::div[starts-with(@id, "opportunity-card-")]'
    );
  }

  async openOpportunity(accountName: string, opportunityName: string): Promise<void> {
    const opportunityCard = this.opportunityCardByName(opportunityName);

    if (!(await opportunityCard.isVisible())) {
      await this.accountSummaryByName(accountName).click();
      await opportunityCard.waitFor({ state: 'visible', timeout: 30_000 });
    }

    const opportunityCardId = await opportunityCard.getAttribute('id');
    const salesforceId = opportunityCardId?.replace('opportunity-card-', '');
    if (!salesforceId) {
      throw new Error(`Could not determine the Salesforce ID for opportunity '${opportunityName}'.`);
    }

    const accountAccordion = opportunityCard.locator(
      'xpath=ancestor::div[starts-with(@id, "desktop-children-customer-accordion-")]'
    );
    const accountAccordionId = await accountAccordion.getAttribute('id');
    if (!accountAccordionId) {
      throw new Error(`Could not determine the account accordion for '${accountName}'.`);
    }

    const recordedOpportunityCard = this.page.locator(
      `#${accountAccordionId} #${opportunityCardId}`
    );
    const opportunityStatus = recordedOpportunityCard
      .locator(`[id="status-badge-${salesforceId}-label"]:visible`)
      .first();
    const prepareUrl = new RegExp(`/${salesforceId}/prepare(?:[/?#]|$)`);
    let prepareOpened = false;
    for (let attempt = 1; attempt <= 3 && !prepareOpened; attempt += 1) {
      if (!(await recordedOpportunityCard.isVisible())) {
        await this.accountSummaryByName(accountName).click();
        await recordedOpportunityCard.waitFor({ state: 'visible', timeout: 30_000 });
      }

      const navigation = this.page
        .waitForURL(prepareUrl, { timeout: 15_000 })
        .then(() => true)
        .catch(() => false);
      await recordedOpportunityCard.click({ timeout: 15_000 }).catch(() => undefined);
      prepareOpened = await navigation;
    }

    if (!prepareOpened) {
      const visibleStatus = await opportunityStatus.textContent().catch(() => null);
      throw new Error(
        `Opportunity '${opportunityName}' (${salesforceId}) did not navigate to Prepare ` +
          `after three recorded card clicks. Visible status: ` +
          `'${visibleStatus?.trim() || 'unavailable'}'.`
      );
    }
    await this.addContactButton.waitFor({ state: 'visible', timeout: 60_000 });
  }

  async prepareStatusFor(opportunityName: string): Promise<Locator> {
    const opportunityId = await this.opportunityByName(opportunityName).getAttribute('id');
    const salesforceId = opportunityId?.replace('opportunity-name-', '');
    if (!salesforceId) {
      throw new Error(`Could not determine the Salesforce ID for opportunity '${opportunityName}'.`);
    }

    return this.page.locator(`[id="status-badge-${salesforceId}-label"]:visible`).first();
  }
}

import { Download, Locator, Page } from '@playwright/test';
import { Kcc2OfferInput } from '../../../test-data/env2/kcc2.test-data';

export class OfferPage {
  readonly groupingButton: Locator;
  readonly offerButton: Locator;
  readonly expandAllButton: Locator;
  readonly commercialTermsSection: Locator;
  readonly regionCombobox: Locator;
  readonly kondaCombobox: Locator;
  readonly contractStartDateInput: Locator;
  readonly nextMonthButton: Locator;
  readonly paymentTermsCombobox: Locator;
  readonly validityPeriodCombobox: Locator;
  readonly orderReasonCombobox: Locator;
  readonly additionalCommercialTermsSection: Locator;
  readonly createOfferButton: Locator;
  readonly activeOfferBadge: Locator;
  readonly getGendocXmlButton: Locator;
  readonly confirmDownloadButton: Locator;

  constructor(private readonly page: Page) {
    this.groupingButton = page.getByText('Grouping', { exact: true });
    this.offerButton = page.getByText('Offer', { exact: true });
    this.expandAllButton = page.getByRole('button', { name: /Expand all/ });
    this.commercialTermsSection = page.getByText('Commercial terms', { exact: true });
    this.regionCombobox = page
      .locator('[id="VKBUR:VKGRP"]')
      .getByRole('textbox', { name: 'Select option' });
    this.kondaCombobox = page.locator('div#KONDA');
    this.contractStartDateInput = page.getByRole('textbox', { name: 'Select date' });
    this.nextMonthButton = page.getByRole('button', { name: 'Next month' });
    this.paymentTermsCombobox = page.locator('#ZTERM');
    this.validityPeriodCombobox = page
      .locator('#VLAUFK')
      .getByRole('textbox', { name: 'Select option' });
    this.orderReasonCombobox = page
      .locator('#AUGRU')
      .getByRole('textbox', { name: 'Select option' });
    this.additionalCommercialTermsSection = page.locator(
      '#accordion-inner-div-additional-commercial-terms-accordion'
    );
    this.createOfferButton = page.getByRole('button', { name: 'Create offer' });
    this.activeOfferBadge = page.locator('#offer-version-badge-active-1');
    this.getGendocXmlButton = page.getByRole('button', { name: 'Get gendoc xml' });
    this.confirmDownloadButton = page.getByRole('button', { name: 'OK' });
  }

  async openOffer(): Promise<void> {
    await this.groupingButton.waitFor({ state: 'visible', timeout: 30_000 });
    await Promise.all([
      this.page.waitForURL(/\/grouping(?:[/?#]|$)/, { timeout: 60_000 }),
      this.groupingButton.click(),
    ]);

    await this.offerButton.waitFor({ state: 'visible', timeout: 30_000 });
    await Promise.all([
      this.page.waitForURL(/\/offers\/edit(?:[/?#]|$)/, { timeout: 60_000 }),
      this.offerButton.click(),
    ]);

    await this.commercialTermsSection.waitFor({ state: 'visible', timeout: 30_000 });
  }

  async completeCommercialTerms(input: Kcc2OfferInput): Promise<void> {
    await this.expandAllButton.click();
    await this.commercialTermsSection.click();

    await this.regionCombobox.click();
    await this.selectFirstVisibleOption();

    await this.kondaCombobox.click();
    await this.selectFirstVisibleOption();

    await this.selectContractStartDate(input.contractStartMonthsFromNow);

    await this.paymentTermsCombobox.click();
    await this.selectFirstVisibleOption();

    await this.validityPeriodCombobox.click();
    const validityOption = this.page
      .getByRole('option', { name: new RegExp(input.validityPeriod, 'i') })
      .first();
    await validityOption.waitFor({ state: 'visible', timeout: 15_000 });
    await validityOption.click();

    await this.orderReasonCombobox.click();
    await this.selectFirstVisibleOption();
    await this.additionalCommercialTermsSection.click();
  }

  async createOffer(): Promise<void> {
    await this.createOfferButton.scrollIntoViewIfNeeded();
    await this.createOfferButton.click();
    await this.activeOfferBadge.waitFor({ state: 'visible', timeout: 120_000 });
  }

  async downloadGendocXml(): Promise<Download> {
    await this.getGendocXmlButton.waitFor({ state: 'visible', timeout: 30_000 });
    await this.getGendocXmlButton.click();

    const [download] = await Promise.all([
      this.page.waitForEvent('download', { timeout: 60_000 }),
      this.confirmDownloadButton.click(),
    ]);
    return download;
  }

  private async selectFirstVisibleOption(): Promise<void> {
    const firstOption = this.page.getByRole('option').filter({ visible: true }).first();
    await firstOption.waitFor({ state: 'visible', timeout: 15_000 });
    await firstOption.click();
  }

  private async selectContractStartDate(monthsFromNow: number): Promise<void> {
    const targetDate = addCalendarMonthsClamped(new Date(), monthsFromNow);
    await this.contractStartDateInput.click();

    for (let month = 0; month < monthsFromNow; month += 1) {
      await this.nextMonthButton.click();
    }

    const targetDayButton = this.page
      .getByRole('button', { name: String(targetDate.getDate()), exact: true })
      .filter({ visible: true })
      .last();
    await targetDayButton.waitFor({ state: 'visible', timeout: 15_000 });
    await targetDayButton.click();
  }
}

function addCalendarMonthsClamped(date: Date, months: number): Date {
  const target = new Date(date);
  const originalDay = target.getDate();
  target.setDate(1);
  target.setMonth(target.getMonth() + months);
  const lastDayOfTargetMonth = new Date(
    target.getFullYear(),
    target.getMonth() + 1,
    0
  ).getDate();
  target.setDate(Math.min(originalDay, lastDayOfTargetMonth));
  return target;
}
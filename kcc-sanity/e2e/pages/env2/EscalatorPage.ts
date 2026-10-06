import { Locator, Page } from '@playwright/test';
import { Kcc2EscalatorInput } from '../../../test-data/env2/kcc2.test-data';

export class EscalatorPage {
  readonly addEscalatorButton: Locator;
  readonly manufacturerCombobox: Locator;
  readonly installationYearInput: Locator;
  readonly operationalEnvironmentCombobox: Locator;
  readonly environmentalConditionsCombobox: Locator;
  readonly escalatorTypeCombobox: Locator;
  readonly riseInput: Locator;
  readonly lengthInput: Locator;
  readonly numberOfDrivesCombobox: Locator;
  readonly operationModeCombobox: Locator;
  readonly saveButton: Locator;
  readonly backToPrepareButton: Locator;

  constructor(private readonly page: Page) {
    this.addEscalatorButton = page.getByRole('button', { name: /Add escalator$/ });
    this.manufacturerCombobox = page.getByRole('textbox', { name: 'Select manufacturer' });
    this.installationYearInput = page.getByRole('spinbutton', { name: 'Installation year*' });
    this.operationalEnvironmentCombobox = page.getByRole('textbox', { name: 'Select operational' });
    this.environmentalConditionsCombobox = page.getByRole('textbox', { name: 'Select environmental' });
    this.escalatorTypeCombobox = page.getByRole('textbox', { name: 'Select escalator type' });
    this.riseInput = page.getByRole('spinbutton', { name: 'Rise (mm)*' });
    this.lengthInput = page.getByRole('spinbutton', { name: 'Length (mm)*' });
    this.numberOfDrivesCombobox = page.locator('#numberOfDrives');
    this.operationModeCombobox = page.getByRole('textbox', { name: 'Select operation mode' });
    this.saveButton = page.getByRole('button', { name: 'Save' });
    this.backToPrepareButton = page.locator('#button-back-to-prepare');
  }

  async addEscalator(input: Kcc2EscalatorInput): Promise<void> {
    await this.addEscalatorButton.waitFor({ state: 'visible', timeout: 30_000 });
    await this.addEscalatorButton.click();
    await this.manufacturerCombobox.waitFor({ state: 'visible', timeout: 30_000 });

    await this.manufacturerCombobox.fill(input.manufacturer);
    await this.selectFirstVisibleOption();
    await this.installationYearInput.fill(input.installationYear);

    await this.operationalEnvironmentCombobox.click();
    await this.selectFirstVisibleOption();
    await this.environmentalConditionsCombobox.click();
    await this.selectFirstVisibleOption();
    await this.escalatorTypeCombobox.click();
    await this.selectFirstVisibleOption();

    await this.riseInput.fill(input.rise);
    await this.lengthInput.fill(input.length);

    await this.numberOfDrivesCombobox.click();
    await this.selectFirstVisibleOption();
    await this.operationModeCombobox.click();
    await this.selectFirstVisibleOption();

    await this.saveButton.scrollIntoViewIfNeeded();
    await this.saveButton.click();
    await this.backToPrepareButton.waitFor({ state: 'visible', timeout: 30_000 });
  }

  async backToPrepare(): Promise<void> {
    await this.backToPrepareButton.click();
    await this.page.getByText('Grouping', { exact: true }).waitFor({
      state: 'visible',
      timeout: 30_000,
    });
  }

  private async selectFirstVisibleOption(): Promise<void> {
    const firstOption = this.page.getByRole('option').filter({ visible: true }).first();
    await firstOption.waitFor({ state: 'visible', timeout: 15_000 });
    await firstOption.click();
  }
}
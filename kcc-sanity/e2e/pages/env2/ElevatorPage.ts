import { Locator, Page } from '@playwright/test';
import { Kcc2ElevatorInput } from '../../../test-data/env2/kcc2.test-data';

export class ElevatorPage {
  readonly addElevatorButton: Locator;
  readonly manufacturerCombobox: Locator;
  readonly technicalPlatformCombobox: Locator;
  readonly installationYearInput: Locator;
  readonly environmentCombobox: Locator;
  readonly landingDoorsInput: Locator;
  readonly ratedSpeedInput: Locator;
  readonly ratedLoadInput: Locator;
  readonly additionalCarDoorsInput: Locator;
  readonly saveButton: Locator;
  readonly backToPrepareButton: Locator;

  constructor(private readonly page: Page) {
    this.addElevatorButton = page.getByRole('button', { name: /Add elevator$/ });
    this.manufacturerCombobox = page.getByRole('textbox', { name: 'Select manufacturer' });
    this.technicalPlatformCombobox = page.getByRole('textbox', { name: 'Select technical platform' });
    this.installationYearInput = page.getByRole('spinbutton', { name: 'Installation year*' });
    this.environmentCombobox = page.getByRole('textbox', { name: 'Select environmental' });
    this.landingDoorsInput = page.getByRole('spinbutton', { name: 'Landing doors*' });
    this.ratedSpeedInput = page.getByRole('spinbutton', { name: 'Rated speed*' });
    this.ratedLoadInput = page.getByRole('spinbutton', { name: 'Rated load*' });
    this.additionalCarDoorsInput = page.getByRole('spinbutton', { name: 'Additional car doors*' });
    this.saveButton = page.getByRole('button', { name: 'Save' });
    this.backToPrepareButton = page.locator('#button-back-to-prepare');
  }

  async addElevator(input: Kcc2ElevatorInput): Promise<void> {
    await this.addElevatorButton.waitFor({ state: 'visible', timeout: 30_000 });
    await this.addElevatorButton.click();
    await this.manufacturerCombobox.waitFor({ state: 'visible', timeout: 30_000 });

    await this.manufacturerCombobox.fill(input.manufacturer);
    const manufacturerOption = this.page.getByRole('option', { name: /^Kone$/i }).first();
    await manufacturerOption.waitFor({ state: 'visible', timeout: 15_000 });
    await manufacturerOption.click();

    await this.technicalPlatformCombobox.click();
    await this.page.getByRole('option').first().click();
    await this.installationYearInput.fill(input.installationYear);

    await this.environmentCombobox.click();
    await this.page.getByRole('option').first().click();
    await this.landingDoorsInput.fill(input.landingDoors);
    await this.ratedSpeedInput.fill(input.ratedSpeed);
    await this.ratedLoadInput.fill(input.ratedLoad);
    await this.additionalCarDoorsInput.fill(input.additionalCarDoors);

    await this.saveButton.scrollIntoViewIfNeeded();
    await this.saveButton.click();
    await this.backToPrepareButton.waitFor({ state: 'visible', timeout: 30_000 });
  }

  async backToPrepare(): Promise<void> {
    await this.backToPrepareButton.click();
    await this.page.getByText('Grouping', { exact: true }).waitFor({ state: 'visible', timeout: 30_000 });
  }
}
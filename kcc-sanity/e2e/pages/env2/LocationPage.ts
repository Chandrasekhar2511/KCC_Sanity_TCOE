import { Locator, Page } from '@playwright/test';
import { Kcc2LocationInput } from '../../../test-data/env2/kcc2.test-data';

export class LocationPage {
  readonly addLocationButton: Locator;
  readonly descriptionInput: Locator;
  readonly streetAddressInput: Locator;
  readonly cityInput: Locator;
  readonly countryCombobox: Locator;
  readonly firstCountryOption: Locator;
  readonly saveButton: Locator;
  readonly backToPrepareButton: Locator;
  readonly anotherLoginMessage: Locator;
  readonly confirmAnotherLoginButton: Locator;

  constructor(private readonly page: Page) {
    this.addLocationButton = page.locator('#asset-add-equipment-button');
    this.descriptionInput = page.getByRole('textbox', { name: 'Location description*' });
    this.streetAddressInput = page.getByRole('textbox', { name: 'Location street address*' });
    this.cityInput = page.getByRole('textbox', { name: 'City*' });
    this.countryCombobox = page.getByRole('textbox', { name: 'Select country' });
    this.firstCountryOption = page.getByRole('option').first();
    this.saveButton = page.getByRole('button', { name: 'Save' });
    this.backToPrepareButton = page.locator('#button-back-to-prepare');
    this.anotherLoginMessage = page.getByText('Another login detected', { exact: true });
    this.confirmAnotherLoginButton = page.getByRole('button', { name: 'OK', exact: true });
  }

  async addLocation(input: Kcc2LocationInput): Promise<void> {
    await this.addLocationButton.waitFor({ state: 'visible', timeout: 30_000 });
    if (!(await this.descriptionInput.isVisible())) {
      await this.addLocationButton.click();
    }
    const locationFormOpened = await this.descriptionInput
      .waitFor({ state: 'visible', timeout: 5_000 })
      .then(() => true)
      .catch(() => false);

    if (!locationFormOpened && !(await this.anotherLoginMessage.isVisible())) {
      await this.addLocationButton.click();
    }

    const nextState = await Promise.race([
      this.descriptionInput
        .waitFor({ state: 'visible', timeout: 30_000 })
        .then(() => 'location-form' as const),
      this.anotherLoginMessage
        .waitFor({ state: 'visible', timeout: 30_000 })
        .then(() => 'another-login' as const),
    ]);

    if (nextState === 'another-login') {
      await this.confirmAnotherLoginButton.click();
      await this.anotherLoginMessage.waitFor({ state: 'hidden', timeout: 10_000 });
      await this.addLocationButton.click();
      await this.descriptionInput.waitFor({ state: 'visible', timeout: 30_000 });
    }

    await this.descriptionInput.fill(input.description);
    await this.streetAddressInput.fill(input.streetAddress);
    await this.cityInput.fill(input.city);
    await this.countryCombobox.click();
    await this.firstCountryOption.waitFor({ state: 'visible', timeout: 15_000 });
    await this.firstCountryOption.click();

    await this.saveButton.click();
    await this.backToPrepareButton.waitFor({ state: 'visible', timeout: 30_000 });
  }

  async backToPrepare(): Promise<void> {
    await this.backToPrepareButton.click();
    await this.page.getByText('Elevator', { exact: true }).waitFor({
      state: 'visible',
      timeout: 30_000,
    });
  }
}
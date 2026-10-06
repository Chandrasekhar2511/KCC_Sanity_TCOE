import { Page, Locator } from '@playwright/test';
import { BasePage } from './base.page';
import { Utils } from '../utils/Util';

export class HomePage extends BasePage {
  readonly homeMarker: Locator;
  readonly globalSearchInput: Locator;

  constructor(page: Page) {
    super(page);
    this.homeMarker = page.locator('h1:has-text("Home"), span:has-text("Home")').first();
    this.globalSearchInput = page.locator('input[placeholder*="Search"]').first();
  }

  async assertHomeLoaded() {
    await this.page.waitForURL(/\/lightning\/page\/home|\/_ui\/core\/home\/Home/, { timeout: 30_000 });
    await Utils.assertVisible(this.homeMarker, 'Salesforce Home marker');
  }

  async searchFromHome(keyword: string) {
    await this.assertHomeLoaded();
    await Utils.fill(this.globalSearchInput, keyword, 'Global search input');
    await this.globalSearchInput.press('Enter');
  }
}

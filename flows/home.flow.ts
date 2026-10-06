import { Page } from '@playwright/test';
import { HomePage } from '../pages/home.page';

/**
 * Validates user reached Salesforce Home after login.
 */
export async function verifyHomeLanding(page: Page) {
  const homePage = new HomePage(page);
  await homePage.assertHomeLoaded();
}

/**
 * Runs a sample global search from Home.
 */
export async function runHomeSearch(page: Page, keyword: string) {
  const homePage = new HomePage(page);
  await homePage.searchFromHome(keyword);
}

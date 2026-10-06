import { test, expect } from '../../fixtures/test.fixture';
import { loginAsUser1 } from '../../flows/login.flow';
import { verifyHomeLanding, runHomeSearch } from '../../flows/home.flow';
import { HomePage } from '../../pages/home.page';

test.describe('Salesforce Home', () => {

  test('should land on home page after successful login', { tag: ['@QA-201'] }, async ({ page }) => {
    await loginAsUser1(page);
    await verifyHomeLanding(page);
  });

  test('should show global search and allow sample search', { tag: ['@QA-202'] }, async ({ page }) => {
    await loginAsUser1(page);

    const homePage = new HomePage(page);
    await homePage.assertHomeLoaded();
    await expect(homePage.globalSearchInput).toBeVisible();

    await runHomeSearch(page, 'Accounts');
    await expect(page).toHaveURL(/lightning|one\.app/i);
  });

});

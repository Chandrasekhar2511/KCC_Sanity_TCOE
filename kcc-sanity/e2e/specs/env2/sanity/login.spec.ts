import { expect, test } from '@playwright/test';
import { LoginPage } from '../../../pages/env2/loginPage';
import { getLoginTestData } from '../../../../test-data/env2/login.test-data';

test.use({ headless: false });
test.describe.configure({ retries: 0 });

test.describe('ENV2 Login', () => {
	test('should open login page', async ({ page }) => {
        test.setTimeout(180000);
		const loginPage = new LoginPage(page);
		await loginPage.goto();
    const loginTestData = getLoginTestData();
    await loginPage.loginWithTotp(
      loginTestData.username,
      loginTestData.password,
      process.env.AUTH_SECRET ?? ''
    );

        await page.waitForLoadState('domcontentloaded');
        // Guard against false positives: login is only successful on the ENV2 app domain.
        await expect(page).toHaveURL(/konecarecontract2\.kone\.com/i);
        await expect(page).not.toHaveURL(/salesforce\.com/i);
	});
});
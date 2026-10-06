import fs from 'fs/promises';
import path from 'path';
import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'url';
import { LoginPage } from '../../../pages/env2/loginPage';
import { getLoginTestData } from '../../../../test-data/env2/login.test-data';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(currentDir, '..', '..', '..', '..', '..');
const salesforceAuthStatePath = path.join(repoRoot, 'test-results', '.auth', 'salesforce-sandbox.json');

test.use({ headless: false });

test.describe('Salesforce Sandbox Auth Bootstrap', () => {
  test('should login once and persist storage state for reuse', async ({ page }) => {
    test.setTimeout(300000);

    const loginData = getLoginTestData();
    const authSecret = process.env.AUTH_SECRET ?? '';
    if (!authSecret) {
      throw new Error('Missing AUTH_SECRET for Salesforce MFA login flow.');
    }

    const loginPage = new LoginPage(page);
    await loginPage.gotoSalesforce('https://kone--full.sandbox.my.salesforce.com/');
    await loginPage.loginWithTotp(loginData.username, loginData.password, authSecret);

    await page.waitForLoadState('domcontentloaded');
    await expect(page).not.toHaveURL(/login|salesforce\.com\/\?ec=|\/secur\//i);

    await fs.mkdir(path.dirname(salesforceAuthStatePath), { recursive: true });
    await page.context().storageState({ path: salesforceAuthStatePath });
    test.info().annotations.push({ type: 'auth-state', description: salesforceAuthStatePath });
  });
});

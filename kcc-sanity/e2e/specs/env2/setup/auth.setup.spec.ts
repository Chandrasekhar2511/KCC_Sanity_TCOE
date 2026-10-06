import fs from 'fs/promises';
import path from 'path';
import { expect, test } from '@playwright/test';
import { LoginPage } from '../../../pages/env2/loginPage';
import { getLoginTestData } from '../../../../test-data/env2/login.test-data';

const authStatePath = path.join(process.cwd(), 'test-results', '.auth', 'env2.json');

test.use({ headless: false });

test.describe('ENV2 Auth Bootstrap', () => {
  test('should login and persist storage state', async ({ page }) => {
    test.setTimeout(240000);

    const loginPage = new LoginPage(page);
    await loginPage.goto();

    const loginTestData = getLoginTestData();
    await loginPage.loginWithTotp(
      loginTestData.username,
      loginTestData.password,
      process.env.AUTH_SECRET ?? ''
    );

    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/konecarecontract2\.kone\.com/i);
    await expect(page).not.toHaveURL(/salesforce\.com/i);

    await fs.mkdir(path.dirname(authStatePath), { recursive: true });
    await page.context().storageState({ path: authStatePath });
    test.info().annotations.push({ type: 'auth-state', description: authStatePath });
  });
});

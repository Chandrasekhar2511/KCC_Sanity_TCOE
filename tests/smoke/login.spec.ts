import { test, expect } from '../../fixtures/test.fixture';
import { loginAsUser1, loginWithInvalidCredentialsAndAssertError } from '../../flows/login.flow';
import { testData } from '../../utils/dataReader';

const invalidUser = testData.env.users.invalidUser;

test.describe('Salesforce Login', () => {

  test('should display the login page', { tag: ['@QA-101'] }, async ({ loginPage }) => {
    await expect(loginPage.usernameInput).toBeVisible();
    await expect(loginPage.passwordInput).toBeVisible();
    await expect(loginPage.loginButton).toBeVisible();
  });

  test('should login successfully with valid credentials', { tag: ['@QA-102'] }, async ({ page }) => {
    await loginAsUser1(page);
  });

  test('should show error for invalid credentials', { tag: ['@QA-103'] }, async ({ page }) => {
    await loginWithInvalidCredentialsAndAssertError(page);
  });

  test('should show error when username is empty', { tag: ['@QA-104'] }, async ({ loginPage }) => {
    await loginPage.fillPassword('somepassword');
    await loginPage.clickLogin();
    await loginPage.assertErrorMessageVisible();
  });

  test('should show error when password is empty', { tag: ['@QA-105'] }, async ({ loginPage }) => {
    await loginPage.fillUsername(invalidUser.username);
    await loginPage.clickLogin();
    await loginPage.assertErrorMessageVisible();
  });

  test('should display forgot password link', { tag: ['@QA-106'] }, async ({ loginPage }) => {
    await expect(loginPage.forgotPasswordLink).toBeVisible();
  });

});

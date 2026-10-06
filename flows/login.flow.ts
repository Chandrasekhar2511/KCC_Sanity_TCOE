import { Page } from '@playwright/test';
import { LoginPage } from '../pages/login.page';
import { testData } from '../utils/dataReader';

const user = testData.env.users.User1;

/**
 * Performs a full login flow with a valid user and asserts the home page is reached.
 */
export async function loginAsUser1(page: Page) {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(user.username, user.password);
  await loginPage.assertLoggedIn();
}

/**
 * Attempts login with the given credentials without asserting success.
 * Use this when you want to verify error states.
 */
export async function attemptLogin(page: Page, username: string, password: string) {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(username, password);
}

/**
 * Asserts that an invalid-credentials error is displayed after a failed login attempt.
 */
export async function loginWithInvalidCredentialsAndAssertError(page: Page) {
  const invalidUser = testData.env.users.invalidUser;
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(invalidUser.username, invalidUser.password);
  await loginPage.assertErrorMessageVisible('Please enter your password');
}

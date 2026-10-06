import { Page, Locator } from '@playwright/test';
import { BasePage } from './base.page';
import { Utils } from '../utils/Util';

export class LoginPage extends BasePage {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorMessage: Locator;
  readonly forgotPasswordLink: Locator;
  readonly rememberMeCheckbox: Locator;

  constructor(page: Page) {
    super(page);
    // Salesforce progressive login UI selectors
    // Step 1: Username field - use accessibility label for reliability
    this.usernameInput = page.getByLabel('Username');
    // Step 2: Password field (appears after clicking login with username)
    this.passwordInput = page.getByRole('textbox', { name: 'Password' });
    // Login button (used twice: after username, then after password)
    this.loginButton = page.getByRole('button', { name: 'Log In to Sandbox' });
    // Error message container - check text content
    this.errorMessage = page.locator('text=/Please.*password|Error|Invalid/i').first();
    // Forgot password link
    this.forgotPasswordLink = page.getByRole('link', { name: 'Forgot Your Password?' });
    // Remember me checkbox
    this.rememberMeCheckbox = page.getByLabel('Remember me');
  }

  async goto() {
    await this.navigate('/');
    await this.waitForPageLoad();
  }

  async fillUsername(username: string) {
    await Utils.fill(this.usernameInput, username, 'Username input');
  }

  async fillPassword(password: string) {
    // Password field appears after clicking login with username (for valid users)
    // For invalid users, password field may not appear; check if error visible first
    const isErrorVisible = await this.errorMessage.isVisible().catch(() => false);
    if (isErrorVisible) {
      // Error shown without password field - invalid user scenario
      return;
    }
    // Valid user scenario - password field should appear
    await this.passwordInput.waitFor({ state: 'visible', timeout: 15000 });
    await Utils.fill(this.passwordInput, password, 'Password input', { sensitive: true });
  }

  async clickLogin() {
    await Utils.click(this.loginButton, 'Login button');
  }

  async login(username: string, password: string) {
    await this.fillUsername(username);
    await this.clickLogin();  // Click login button FIRST to reveal password field
    await this.fillPassword(password);  // Password field appears (or error shown)
    
    // Check if error is visible - if so, skip second login click
    const isErrorVisible = await this.errorMessage.isVisible().catch(() => false);
    if (!isErrorVisible) {
      // No error - password field was filled, click login again to submit
      await this.clickLogin();
    }
  }

  async getErrorMessage(): Promise<string> {
    // Error message use text-based selector for resilience
    const errorLocator = this.page.locator('text=/Error.*/');
    await errorLocator.waitFor({ state: 'visible' });
    return await errorLocator.textContent() || '';
  }

  async assertErrorMessageVisible(expectedText?: string) {
    // Wait for element containing "Error"
    const errorLocator = this.page.locator('text=/Error.*/');
    await errorLocator.waitFor({ state: 'visible' });
    
    if (expectedText) {
      await Utils.assertContainsText(errorLocator, expectedText, 'Login error message');
    } else {
      await Utils.assertVisible(errorLocator, 'Login error message');
    }
  }

  async assertLoggedIn() {
    // After login Salesforce redirects to /lightning/page/home or similar
    await this.page.waitForURL(/\/lightning\/page\/home|\/_ui\/core\/home\/Home/, { timeout: 30_000 });
  }
}

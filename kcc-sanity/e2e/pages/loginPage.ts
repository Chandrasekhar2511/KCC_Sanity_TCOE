import { expect, Page } from '@playwright/test';
import { BasePage } from './base.page';
import { generateTOTP } from '../utils/totp-helper';

/**
 * Reusable LoginPage for both ENV1 and ENV2
 * Initialize with the appropriate base URL for the target environment
 */
export class LoginPage extends BasePage {

    private selectors = {
       usernameTb: '#username',
       loginBtn: '#Login',
       passwordTb: '#password',
       authCodeTb: '#tc',
       verifyBtn: '#save',
    };
    
    private baseUrl: string;
    private urlPattern: RegExp;
    
  constructor(page: Page, baseUrl: string) {
    super(page);
    this.baseUrl = baseUrl;
    // Extract domain pattern from baseUrl for dynamic URL matching
    const domain = new URL(baseUrl).hostname.replace(/\d+\./, '.*.');
    this.urlPattern = new RegExp(`${domain}|salesforce\\.com`, 'i');
  }

  async goto(): Promise<void> {
    await this.page.goto(this.baseUrl, {
      waitUntil: 'commit',
    });
    await this.page.waitForURL(this.urlPattern, {
      timeout: 60000,
      waitUntil: 'commit',
    });
  }

  async gotoSalesforce(url: string): Promise<void> {
    await this.page.goto(url, {
      waitUntil: 'commit',
    });
    await this.page.waitForURL(/salesforce\.com/i, {
      timeout: 60000,
      waitUntil: 'commit',
    });
  }

  private async switchToPageWithVisibleSelector(selector: string, timeoutMs: number): Promise<void> {
    const endTime = Date.now() + timeoutMs;

    while (Date.now() < endTime) {
      for (const contextPage of this.page.context().pages()) {
        const field = contextPage.locator(selector);
        const isVisible = await field.isVisible({ timeout: 1000 }).catch(() => false);

        if (isVisible) {
          this.page = contextPage;
          return;
        }
      }

      await this.page.waitForTimeout(250);
    }

    throw new Error(`Selector ${selector} was not visible in any active page within ${timeoutMs}ms.`);
  }

  async enterUsername(UserName: string): Promise<void> {
    await this.page.waitForURL(/salesforce\.com/i, {
      timeout: 60000,
      waitUntil: 'commit',
    });

    await this.switchToPageWithVisibleSelector(this.selectors.usernameTb, 60000);
    const usernameField = this.page.locator(this.selectors.usernameTb);

    await usernameField.waitFor({ state: 'visible', timeout: 60000 });
    await usernameField.click();
    await usernameField.fill('');
    await usernameField.type(UserName, { delay: 40 });
    await expect(usernameField).toHaveValue(UserName, { timeout: 5000 });
  }

  async clickLoginBtn(): Promise<void> {
    await this.page.waitForSelector(this.selectors.loginBtn, { state: 'visible', timeout: 30000 });
    await super.click(this.selectors.loginBtn);
  }

  async clickVerifyBtn(): Promise<void> {
    await this.page.waitForSelector(this.selectors.verifyBtn, { state: 'visible', timeout: 30000 });
    await super.click(this.selectors.verifyBtn);
  }

  async enterPassword(Password: string): Promise<void> {
    await this.switchToPageWithVisibleSelector(this.selectors.passwordTb, 60000);
    const passwordField = this.page.locator(this.selectors.passwordTb);

    await passwordField.waitFor({ state: 'visible', timeout: 60000 });
    await passwordField.click();
    await passwordField.fill('');
    await passwordField.type(Password, { delay: 40 });
    await expect(passwordField).toHaveValue(Password, { timeout: 5000 });
  }

  async enterGeneratedAuthenticationCode(authSecret: string): Promise<void> {
    await this.switchToPageWithVisibleSelector(this.selectors.authCodeTb, 60000);
    const authCode = generateTOTP(authSecret);
    await super.fill(this.selectors.authCodeTb, authCode);
  }

  async loginWithTotp(username: string, password: string, authSecret: string): Promise<void> {
    await this.enterUsername(username);
    await this.clickLoginBtn();
    await this.enterPassword(password);
    await this.clickLoginBtn();

    await this.enterGeneratedAuthenticationCode(authSecret);
    await this.clickVerifyBtn();
  }
  
}

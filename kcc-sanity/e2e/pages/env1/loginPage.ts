import { Page } from '@playwright/test';
import { LoginPage as BaseLoginPage } from '../loginPage';

/**
 * ENV1-specific LoginPage wrapper
 * Re-exports the shared LoginPage with ENV1's base URL
 */
export class LoginPage extends BaseLoginPage {
  constructor(page: Page) {
    super(page, 'https://pre-konecarecontract.kone.com/');
  }
}

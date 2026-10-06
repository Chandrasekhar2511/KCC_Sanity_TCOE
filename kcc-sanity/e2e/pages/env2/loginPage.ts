import { Page } from '@playwright/test';
import { LoginPage as BaseLoginPage } from '../loginPage';

/**
 * ENV2-specific LoginPage wrapper
 * Re-exports the shared LoginPage with ENV2's base URL
 */
export class LoginPage extends BaseLoginPage {
  constructor(page: Page) {
    super(page, 'https://pre-konecarecontract2.kone.com/');
  }
}
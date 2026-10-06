/**
 * Authentication Fixture
 * Multi-method authentication supporting:
 * 1. TOTP - Time-based one-time passwords
 * 2. MANUAL - User-driven browser login (fallback)
 * 
 * Priority order: TOTP → MANUAL
 * Set SKIP_AUTH=true to bypass all authentication if session exists
 */

import { Page, expect } from '@playwright/test';
import { generateTOTP } from '../utils/totp-helper';


/**
 * Try to get authentication code via TOTP
 * Returns code if successful, undefined if TOTP secret not configured
 */
function tryTOTPAuthentication(): string | undefined {
  if (!process.env.AUTH_SECRET) {
    return undefined;
  }

  try {
    console.log('📱 Using TOTP for authentication code...');
    const code = generateTOTP(process.env.AUTH_SECRET);
    console.log('✓ TOTP code generated');
    return code;
  } catch (error) {
    console.warn('⚠️  TOTP generation failed:', (error as Error).message);
    return undefined;
  }
}

/**
 * Get authentication code with fallback: TOTP → undefined
 */
async function getAuthenticationCodeAutomated(): Promise<string | undefined> {
  // Try TOTP
  const totpCode = tryTOTPAuthentication();
  if (totpCode) return totpCode;

  // No automated method available
  return undefined;
}

/**
 * Enhanced authentication flow with multi-method support
 * 1. Try automated methods (EMAIL → TOTP)
 * 2. Fall back to manual authentication
 * 3. Skip if SKIP_AUTH=true
 * 
 * @param page Playwright page object
 * @param authCode Optional pre-provided auth code (skips retrieval)
 */
export async function manualAuthentication(page: Page, authCode?: string): Promise<void> {
  const skipAuth = process.env.SKIP_AUTH === 'true';

  if (skipAuth) {
    console.log('⊘ Authentication skipped (SKIP_AUTH=true). Using existing session.');
    return;
  }

  console.log('\n═══════════════════════════════════════════════════════════════════');
  console.log('  AUTHENTICATION FLOW');
  console.log('═══════════════════════════════════════════════════════════════════\n');

  let code = authCode;

  // Try automated authentication methods if no code provided
  if (!code) {
    console.log('📍 Attempting automated authentication methods...\n');
    code = await getAuthenticationCodeAutomated();
  }

  // If we got an auth code automatically, use it
  if (code) {
    console.log('\n✓ Automated authentication successful');
    console.log(`  Method: TOTP`);
    console.log(`  Code: ${code}\n`);
    
    // Note: The actual code entry in the UI should be done by the calling test
    // This function only retrieves the code
    return;
  }

  // Fall back to manual authentication
  console.log('⚠️  TOTP not configured. Falling back to manual authentication.\n');
  console.log('📱 Please log in manually in the visible browser window:');
  console.log('   1. Enter your USERNAME');
  console.log('   2. Enter your PASSWORD');
  console.log('   3. Complete any authentication code / MFA / OTP if prompted\n');

  console.log('Once you have successfully logged in, press Enter here to continue.\n');

  // Wait for user to press Enter in terminal
  await new Promise((resolve) => {
    process.stdout.write('Press Enter once login is complete: ');
    process.stdin.once('data', () => {
      resolve(null);
    });
  });

  // Verify authentication was successful
  console.log('\n⏳ Verifying authentication...');
  
  try {
    // Wait for post-login navigation to complete
    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Check for common post-login indicators
    // Adjust these selectors based on your application's actual UI
    const postLoginIndicators = [
      '[data-testid="dashboard"]',
      '[data-testid="user-menu"]',
      'header [data-testid="user-profile"]',
      '.user-dashboard',
      '.authenticated-content',
    ];

    let authVerified = false;
    for (const selector of postLoginIndicators) {
      try {
        await page.waitForSelector(selector, { timeout: 3000 });
        authVerified = true;
        console.log('✓ Authentication verified. Proceeding with tests.\n');
        break;
      } catch {
        // Selector not found, try next one
        continue;
      }
    }

    if (!authVerified) {
      console.warn('⚠️  Could not verify authentication status. Proceeding cautiously...');
      console.log('   If tests fail, ensure you completed login before pressing Enter.\n');
    }
  } catch (error) {
    throw new Error(
      'Authentication verification failed. Ensure you completed login in the browser before pressing Enter.\n' +
      'Tests require an authenticated session to proceed.'
    );
  }
}

/**
 * Auth fixture factory for use in test setup
 * Usage in tests:
 *   const auth = createAuthFixture(page);
 *   await auth.login();
 */
export class AuthFixture {
  constructor(private page: Page) {}

  async login(): Promise<void> {
    await manualAuthentication(this.page);
  }

  async logout(): Promise<void> {
    // Find and click logout button
    const logoutSelectors = [
      '[data-testid="logout-button"]',
      '[data-testid="user-menu"] >> text=Logout',
      'button:has-text("Logout")',
    ];

    for (const selector of logoutSelectors) {
      try {
        await this.page.click(selector);
        await this.page.waitForLoadState('networkidle');
        console.log('✓ Logged out successfully.');
        return;
      } catch {
        continue;
      }
    }

    console.warn('⚠️  Could not find logout button. Manual logout may be required.');
  }

  /**
   * Check if user is currently authenticated
   */
  async isAuthenticated(): Promise<boolean> {
    try {
      await this.page.waitForSelector('[data-testid="user-menu"]', { timeout: 2000 });
      return true;
    } catch {
      return false;
    }
  }
}

export function createAuthFixture(page: Page): AuthFixture {
  return new AuthFixture(page);
}

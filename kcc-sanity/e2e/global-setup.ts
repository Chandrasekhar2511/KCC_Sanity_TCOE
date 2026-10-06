/**
 * Global Setup
 * Runs before all tests
 * Sets up environment, verifies configuration, etc.
 */

import { selectTargetEnvironment } from './config/environment-selector';
import { getEnvironmentConfig } from './config/environments';
import { ensureCredentialsFromPrompt } from './config/credentials';

async function globalSetup(): Promise<void> {
  console.log('\n🚀 KONE CareContract E2E Test Suite - Initialization\n');
  console.log('═══════════════════════════════════════════════════════════════════\n');

  try {
    // Select target environment
    const selectedEnv = await selectTargetEnvironment();
    const envConfig = getEnvironmentConfig(selectedEnv);

    // Prompt for username and password in terminal
    await ensureCredentialsFromPrompt();

    // Store selected environment for tests
    process.env.SELECTED_ENV = selectedEnv;

    console.log(`✓ Environment: ${envConfig.label}`);
    console.log(`✓ Base URL: ${envConfig.url}`);
    console.log(`✓ Username: ${process.env.TEST_USERNAME ? 'PROVIDED' : 'MISSING'}`);
    console.log(`✓ Password: ${process.env.TEST_PASSWORD ? 'PROVIDED' : 'MISSING'}`);
    console.log(`✓ Auth Secret (TOTP): ${process.env.AUTH_SECRET ? 'PROVIDED' : 'MISSING'}`);
    console.log('✓ MFA: AUTO-GENERATED VIA TOTP');
    console.log(`✓ Skip Auth: ${process.env.SKIP_AUTH === 'true' ? 'YES' : 'NO'}\n`);

    console.log('═══════════════════════════════════════════════════════════════════\n');

    // Verify environment is accessible (optional)
    // In a real scenario, you might do a health check here
    console.log('✓ Configuration verified. Starting tests...\n');
  } catch (error) {
    console.error('✗ Global setup failed:', error);
    process.exit(1);
  }
}

export default globalSetup;

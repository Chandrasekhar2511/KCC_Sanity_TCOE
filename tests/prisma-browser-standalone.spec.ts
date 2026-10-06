import { test, expect, chromium } from '@playwright/test';
import * as os from 'os';
import * as path from 'path';
import * as fs from 'fs/promises';

const TARGET_URL = 'https://test.salesforce.com/';
const TIMEOUT_SECONDS = 10;
const SF_USERNAME = process.env.SF_USERNAME ?? '';
const SF_PASSWORD = process.env.SF_PASSWORD ?? '';

function resolvePrismaConfig(): { browserPath: string; userDataDir: string; osName: string } {
  const platformName = os.platform();

  if (platformName === 'darwin') {
    return {
      browserPath: '/Applications/Prisma Access Browser.app/Contents/MacOS/Prisma Access Browser',
      userDataDir: path.join(os.tmpdir(), 'playwright-pab-userdata'),
      osName: 'Darwin',
    };
  }

  if (platformName === 'win32') {
    return {
      browserPath: 'C:\\Program Files\\Palo Alto Networks\\PrismaAccessBrowser\\Application\\PrismaAccessBrowser.exe',
      userDataDir: path.join(process.env.TEMP || os.tmpdir(), 'playwright-pab-userdata'),
      osName: 'Windows',
    };
  }

  if (platformName === 'linux') {
    return {
      browserPath: '/usr/bin/prisma-access-browser',
      userDataDir: path.join(os.tmpdir(), 'playwright-pab-userdata'),
      osName: 'Linux',
    };
  }

  throw new Error(`Unsupported operating system: ${platformName}`);
}

test.setTimeout(180 * 1000);

test('Launch Prisma Access Browser and navigate to Google', { tag: ['@QA-301'] }, async () => {
  const startTime = Date.now();
  const { browserPath, userDataDir, osName } = resolvePrismaConfig();

  console.log(`Detected OS: ${osName}`);
  console.log(`Browser path: ${browserPath}`);
  console.log(`User data directory: ${userDataDir}`);
  console.log('Starting Playwright session...');

  let context;

  try {
    context = await chromium.launchPersistentContext(userDataDir, {
      executablePath: browserPath,
      headless: false,
      args: [
        // '--remote-debugging-port=9222',
        '--no-first-run',             // skip first-run welcome tab
        '--no-default-browser-check', // skip default browser prompt tab
        '--disable-default-apps',     // prevent default app tabs from auto-opening
        '--homepage=about:blank',     // set home page to blank instead of NTP/dashboard
        '--new-tab-url=about:blank',  // force new tabs to open blank
        // NOTE: '--disable-extensions-except' is intentionally omitted —
        // PAB requires its own extensions to boot; disabling them prevents launch.
        // If the PAB home screen persists, it is controlled by enterprise policy
        // and cannot be suppressed via flags.
      ],
    });

    // Wait for PAB to finish opening all async startup tabs
    await new Promise(resolve => setTimeout(resolve, 3000));

    // PAB security policy prevents closing tabs — instead, reuse whichever tab
    // is currently focused (last in the pages list = most recently active).
    const startupPages = context.pages();
    console.log(`PAB startup tabs found: ${startupPages.length}`);
    startupPages.forEach((p, i) => console.log(`  Tab ${i}: ${p.url() || '(blank)'}`));

    // Pick the last page as it is typically the focused/active tab in PAB
    const page = startupPages.length > 0
      ? startupPages[startupPages.length - 1]
      : await context.newPage();

    await page.bringToFront();
    console.log(`Using tab: ${page.url() || '(blank)'} — navigating to ${TARGET_URL}...`);
    await page.goto(TARGET_URL);
    await page.waitForLoadState('networkidle');

    const title = await page.title();
    console.log('Page loaded successfully.');
    console.log(`Page title: ${title}`);
    expect(title).toBeTruthy();

    // --- Salesforce login (inline, two-step progressive UI) ---
    console.log(`Logging in as: ${SF_USERNAME}`);

    // Step 1: fill username and click login to reveal password field
    await page.getByLabel('Username').waitFor({ state: 'visible', timeout: 15000 });
    await page.getByLabel('Username').fill(SF_USERNAME);
    await page.getByRole('button', { name: 'Log In to Sandbox' }).click();

    // Step 2: wait for password field (id="password"), fill it, and click login to submit
    const passwordInput = page.locator('input#password');
    await passwordInput.waitFor({ state: 'visible', timeout: 15000 });
    await passwordInput.fill(SF_PASSWORD);
    await page.getByRole('button', { name: 'Log In to Sandbox' }).click();

    // Assert login succeeded by waiting for Salesforce home URL
    console.log('Asserting successful login...');
    await page.waitForURL(/\/lightning\/page\/home|\/_ui\/core\/home\/Home/, { timeout: 30000 });
    console.log(`Login successful. Current URL: ${page.url()}`);
    // --- End login ---

    console.log(`Waiting for ${TIMEOUT_SECONDS} seconds...`);
    await page.waitForTimeout(TIMEOUT_SECONDS * 1000);

    const elapsedSeconds = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log('Timeout completed.');
    console.log(`Elapsed time: ${elapsedSeconds}s`);
    console.log('Closing browser...');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.log(`Error: ${message}`);
    throw error;
  } finally {
    if (context) {
      await context.close();
    }

    console.log(`Cleaning up user data directory: ${userDataDir}`);
    await new Promise(resolve => setTimeout(resolve, 2000));

    try {
      await fs.rm(userDataDir, { recursive: true, force: true });
      console.log('User data directory deleted successfully');
    } catch (cleanupError) {
      const cleanupMessage = cleanupError instanceof Error ? cleanupError.message : String(cleanupError);
      console.log(`Could not delete directory: ${cleanupMessage}`);
      console.log(`Manual cleanup required: ${userDataDir}`);
    }

    console.log('Browser session closed. Script ended.');
  }
});

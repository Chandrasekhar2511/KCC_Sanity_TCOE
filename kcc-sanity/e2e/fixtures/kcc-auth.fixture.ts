import fs from 'fs/promises';
import path from 'path';
import { Browser, Page, test as base } from '@playwright/test';
import { getLoginTestData } from '../../test-data/env2/login.test-data';
import { LoginPage } from '../pages/env2/loginPage';

const kccAuthStatePath = path.join(process.cwd(), 'test-results', '.auth', 'env2.json');
const kccUrl = 'https://pre-konecarecontract2.kone.com/';
const maxAuthAgeMs = 3 * 60 * 60 * 1000;

export const test = base.extend({
  storageState: async ({ browser }, use) => {
    await ensureValidAuthState(browser);
    await use(kccAuthStatePath);
  },
});

export async function openAuthenticatedKccPage(page: Page): Promise<void> {
  await page.goto(kccUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined);

  if (isLoginRedirect(page)) {
    console.log('[KCC Auth] Stored session was rejected; logging in fresh.');
    await loginAndPersistState(page);
  }

  if (isLoginRedirect(page)) {
    throw new Error('KCC authentication failed after refreshing the stored session.');
  }
}

function isLoginRedirect(page: Page): boolean {
  return /salesforce\.com|\/login(?:[/?#]|$)|\/secur\//i.test(page.url());
}

async function ensureValidAuthState(browser: Browser): Promise<void> {
  if (await isStorageStateExpired()) {
    console.log('[KCC Auth] Storage state missing or older than 3 hours; logging in fresh.');
    await performFreshLogin(browser);
  } else {
    console.log('[KCC Auth] Reusing stored session.');
  }
}

async function isStorageStateExpired(): Promise<boolean> {
  try {
    const state = await fs.stat(kccAuthStatePath);
    return Date.now() - state.mtimeMs > maxAuthAgeMs;
  } catch {
    return true;
  }
}

async function performFreshLogin(browser: Browser): Promise<void> {
  const context = await browser.newContext({ viewport: null });
  try {
    const page = await context.newPage();
    await page.goto(kccUrl, { waitUntil: 'commit', timeout: 60_000 });
    await loginAndPersistState(page);
  } finally {
    await context.close();
  }
}

async function loginAndPersistState(page: Page): Promise<void> {
  const authSecret = process.env.AUTH_SECRET ?? '';
  if (!authSecret) {
    throw new Error('Missing AUTH_SECRET for KCC MFA login flow.');
  }

  const loginPage = new LoginPage(page);
  const loginData = getLoginTestData();
  if (!isLoginRedirect(page)) {
    await loginPage.goto();
  }
  await loginPage.loginWithTotp(loginData.username, loginData.password, authSecret);
  await page.waitForURL(/konecarecontract2\.kone\.com/i, { timeout: 60_000 });
  await page.waitForLoadState('domcontentloaded');

  await fs.mkdir(path.dirname(kccAuthStatePath), { recursive: true });
  await page.context().storageState({ path: kccAuthStatePath });
}
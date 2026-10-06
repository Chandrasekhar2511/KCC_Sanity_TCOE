import fs from 'fs/promises';
import { Browser, expect, test } from '@playwright/test';
import {
  displayName,
  feature,
  parentSuite,
  story,
  suite,
  tag,
} from 'allure-js-commons';
import path from 'path';
import { fileURLToPath } from 'url';
import { LoginPage } from '../../../pages/env2/loginPage';
import { SalesforcePage } from '../../../pages/salesforce.page';
import { getLoginTestData } from '../../../../test-data/env2/login.test-data';
import {
  buildOpportunityNameWithCurrentDateTime,
  getCloseDateOneYearFromNowIso,
  getServiceStartDateTwoMonthsFromNowWeekdayIso,
  mandatoryOpportunityInput,
} from '../../../../test-data/env2/opportunity.test-data';
import { saveCreatedOpportunityName } from '../../../utils/sf-shared-helpers';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(currentDir, '..', '..', '..', '..', '..');
const salesforceAuthStatePath = path.join(repoRoot, 'test-results', '.auth', 'salesforce-sandbox.json');
const SF_HOME_URL = process.env.SF_CRM_FULL_SANDBOX_HOME_URL ?? 'https://kone--full.sandbox.lightning.force.com/lightning/page/home';
const SF_LOGIN_URL = process.env.SF_CRM_FULL_SANDBOX_LOGIN_URL ?? 'https://kone--full.sandbox.my.salesforce.com/';
const MAX_AUTH_AGE_MS = 3 * 60 * 60 * 1000; // 3 hours

test.use({ headless: false });
test.describe.configure({ retries: 0 });

// Helper: Convert ISO date (YYYY-MM-DD) to UI format (DD/MM/YYYY)
function isoToUiDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

test.describe('ENV2 Salesforce Opportunity UI', () => {
  test('should create maintenance opportunity with mapped UI locators', async ({ browser }, testInfo) => {
    test.setTimeout(300000);

    const assetType = testInfo.project.name.includes('escalator') ? 'Escalator' : 'Elevator';
    await displayName(`Create Salesforce opportunity for ${assetType}`);
    await parentSuite('KCC 2.0 Pre Sanity Suite');
    await suite(assetType);
    await feature(assetType);
    await story('Salesforce opportunity creation');
    await tag('pre-sanity');

    // Ensure we have a valid storage state (login fresh if expired or missing)
    await ensureValidAuthState(browser);

    const context = await browser.newContext({
      storageState: salesforceAuthStatePath,
      viewport: null,
    });
    const page = await context.newPage();
    const sfPage = new SalesforcePage(page);

    const opportunityName = buildOpportunityNameWithCurrentDateTime(mandatoryOpportunityInput.opportunityNamePrefix);
    const closeDateUi = isoToUiDate(getCloseDateOneYearFromNowIso());
    const serviceStartDateUi = isoToUiDate(getServiceStartDateTwoMonthsFromNowWeekdayIso());

    await sfPage.gotoHome(SF_HOME_URL);

    // If cookie was invalid and we got redirected to login, re-login and retry
    if (await sfPage.isOnLoginPage()) {
      await context.close();
      await performFreshLogin(browser);
      const retryContext = await browser.newContext({
        storageState: salesforceAuthStatePath,
        viewport: null,
      });
      const retryPage = await retryContext.newPage();
      const retrySfPage = new SalesforcePage(retryPage);
      await retrySfPage.gotoHome(SF_HOME_URL);
      await retrySfPage.createOpportunity({
        businessType: mandatoryOpportunityInput.businessType,
        quantity: mandatoryOpportunityInput.quantity,
        amount: mandatoryOpportunityInput.amount,
        opportunityCategory: mandatoryOpportunityInput.opportunityCategory,
        opportunityName,
        accountName: mandatoryOpportunityInput.accountName,
        siteCountry: mandatoryOpportunityInput.siteCountry,
        closeDateUi,
        serviceStartDateUi,
      });
      await saveCreatedOpportunityName(opportunityName);
      await retryContext.close();
      return;
    }

    await sfPage.createOpportunity({
      businessType: mandatoryOpportunityInput.businessType,
      quantity: mandatoryOpportunityInput.quantity,
      amount: mandatoryOpportunityInput.amount,
      opportunityCategory: mandatoryOpportunityInput.opportunityCategory,
      opportunityName,
      accountName: mandatoryOpportunityInput.accountName,
      siteCountry: mandatoryOpportunityInput.siteCountry,
      closeDateUi,
      serviceStartDateUi,
    });
    await saveCreatedOpportunityName(opportunityName);
    await context.close();
  });
});

// ─── Auth Helpers ──────────────────────────────────────────────────────────────

async function isStorageStateExpired(): Promise<boolean> {
  try {
    const stat = await fs.stat(salesforceAuthStatePath);
    const ageMs = Date.now() - stat.mtimeMs;
    return ageMs > MAX_AUTH_AGE_MS;
  } catch {
    // File doesn't exist
    return true;
  }
}

async function performFreshLogin(browser: Browser): Promise<void> {
  const loginData = getLoginTestData();
  const authSecret = process.env.AUTH_SECRET ?? '';
  if (!authSecret) {
    throw new Error('Missing AUTH_SECRET for Salesforce MFA login flow.');
  }

  const loginContext = await browser.newContext({ viewport: null });
  const loginPage = await loginContext.newPage();
  const loginPO = new LoginPage(loginPage);

  await loginPO.gotoSalesforce(SF_LOGIN_URL);
  await loginPO.loginWithTotp(loginData.username, loginData.password, authSecret);

  await loginPage.waitForLoadState('domcontentloaded');
  await expect(loginPage).not.toHaveURL(/login|salesforce\.com\/\?ec=|\/secur\//i, { timeout: 60000 });

  await fs.mkdir(path.dirname(salesforceAuthStatePath), { recursive: true });
  await loginContext.storageState({ path: salesforceAuthStatePath });
  await loginContext.close();
}

async function ensureValidAuthState(browser: Browser): Promise<void> {
  if (await isStorageStateExpired()) {
    console.log('[Auth] Storage state missing or older than 3 hours — logging in fresh.');
    await performFreshLogin(browser);
  }
}
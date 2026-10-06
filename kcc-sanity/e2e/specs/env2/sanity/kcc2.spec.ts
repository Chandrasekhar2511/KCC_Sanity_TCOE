import { expect, Page, TestInfo } from '@playwright/test';
import {
  feature,
  parentSuite,
  story,
  suite,
  tag,
} from 'allure-js-commons';
import { openAuthenticatedKccPage, test } from '../../../fixtures/kcc-auth.fixture.ts';
import { ContractPage } from '../../../pages/env2/ContractPage';
import { ElevatorPage } from '../../../pages/env2/ElevatorPage';
import { EnablerPage } from '../../../pages/env2/EnablerPage';
import { EscalatorPage } from '../../../pages/env2/EscalatorPage';
import { LocationPage } from '../../../pages/env2/LocationPage';
import { OfferPage } from '../../../pages/env2/OfferPage';
import { PreparePage } from '../../../pages/env2/PreparePage';
import { getCreatedOpportunityName } from '../../../utils/sf-shared-helpers';
import {
  kcc2ElevatorInput,
  kcc2EscalatorInput,
  kcc2LocationInput,
  kcc2OfferInput,
} from '../../../../test-data/env2/kcc2.test-data';
import { mandatoryOpportunityInput } from '../../../../test-data/env2/opportunity.test-data';

test.use({ headless: false });
test.describe.configure({ retries: 0, timeout: 600_000 });

test.describe('KCC 2.0 Pre Sanity Suite', () => {
  test('Pre sanity validations for Elevator - KCC 2.0', async ({ page }, testInfo) => {
    await parentSuite('KCC 2.0 Pre Sanity Suite');
    await suite('Elevator');
    await feature('Elevator');
    await story('KCC 2.0 Salesforce opportunity to SAP contract');
    await tag('pre-sanity');

    const recordAfterAddContact = process.env.PW_RECORD_AFTER_ADD_CONTACT === 'true';
    const recordAfterOpenOffer = process.env.PW_RECORD_AFTER_OPEN_OFFER === 'true';
    test.setTimeout(recordAfterAddContact || recordAfterOpenOffer ? 0 : 600_000);

    const { opportunityName, preparePage } = await openOpportunity(page);
    await addLocationAndReturnToPrepare(page, preparePage);

    await preparePage.openElevatorPage();
    const elevatorPage = new ElevatorPage(page);
    await elevatorPage.addElevator(kcc2ElevatorInput);
    await elevatorPage.backToPrepare();
    await addFirstContact(preparePage);

    if (recordAfterAddContact) {
      await page.pause();
      return;
    }

    await completeOfferAndContractFlow(page, testInfo, opportunityName, recordAfterOpenOffer);
  });

  test('Pre sanity validations for Escalator - KCC 2.0', async ({ page }, testInfo) => {
    await parentSuite('KCC 2.0 Pre Sanity Suite');
    await suite('Escalator');
    await feature('Escalator');
    await story('KCC 2.0 Salesforce opportunity preparation');
    await tag('pre-sanity');

    const recordAfterLocation = process.env.PW_RECORD_AFTER_LOCATION === 'true';
    test.setTimeout(recordAfterLocation ? 0 : 600_000);

    const { opportunityName, preparePage } = await openOpportunity(page);
    await addLocationAndReturnToPrepare(page, preparePage);

    if (recordAfterLocation) {
      await page.pause();
      return;
    }

    await preparePage.openEscalatorPage();
    const escalatorPage = new EscalatorPage(page);
    await escalatorPage.addEscalator(kcc2EscalatorInput);
    await escalatorPage.backToPrepare();
    await addFirstContact(preparePage);

    await completeOfferAndContractFlow(page, testInfo, opportunityName);
  });
});

async function openOpportunity(
  page: Page
): Promise<{ opportunityName: string; preparePage: PreparePage }> {
  const opportunityName = await getCreatedOpportunityName();
  if (!opportunityName) {
    throw new Error('No Salesforce opportunity name found. Run salesforce.spec.ts first.');
  }

  await openAuthenticatedKccPage(page);
  await expect(page).toHaveURL(/konecarecontract2\.kone\.com/i, { timeout: 60_000 });

  const preparePage = new PreparePage(page);
  await preparePage.waitUntilReady();
  await preparePage.syncOpportunities();
  await preparePage.syncOpportunities();
  await preparePage.refreshOpportunities();

  const opportunitySearchTerm = opportunityName.replace(/\D/g, '');
  if (!opportunitySearchTerm) {
    throw new Error(`Opportunity name '${opportunityName}' does not contain a numeric identifier.`);
  }

  const account = preparePage.accountByName(mandatoryOpportunityInput.accountName);
  await expect(async () => {
    await preparePage.searchBox.fill(opportunitySearchTerm);
    await expect(preparePage.searchBox).toHaveValue(opportunitySearchTerm);
    await expect(account).toBeVisible();
  }).toPass({ timeout: 120_000, intervals: [1_000, 2_000, 5_000] });

  await account.click();
  await preparePage.openOpportunity(mandatoryOpportunityInput.accountName, opportunityName);

  return { opportunityName, preparePage };
}

async function addFirstContact(preparePage: PreparePage): Promise<void> {
  await expect(preparePage.addContactButton).toBeVisible({ timeout: 30_000 });
  await preparePage.addContactButton.click();
  await expect(preparePage.linkContactsRolesButton).toBeVisible({ timeout: 15_000 });
  await preparePage.linkContactsRolesButton.click();
  await expect(preparePage.addNewRoleButton).toBeVisible({ timeout: 15_000 });
  await preparePage.addNewRoleButton.click();

  await preparePage.contactCombobox.click();
  await expect(preparePage.firstDropdownOption).toBeVisible({ timeout: 15_000 });
  await preparePage.firstDropdownOption.click();
  await preparePage.roleCombobox.click();
  await expect(preparePage.firstDropdownOption).toBeVisible({ timeout: 15_000 });
  await preparePage.firstDropdownOption.click();
  await preparePage.saveButton.click();
  await expect(preparePage.selectedContactRadio).toBeChecked({ timeout: 30_000 });
}

async function addLocationAndReturnToPrepare(
  page: Page,
  preparePage: PreparePage
): Promise<void> {
  await preparePage.openLocationPage();

  const locationPage = new LocationPage(page);
  await locationPage.addLocation(kcc2LocationInput);
  await locationPage.backToPrepare();
}

async function completeOfferAndContractFlow(
  page: Page,
  testInfo: TestInfo,
  opportunityName: string,
  recordAfterOpenOffer = false
): Promise<void> {
  const offerPage = new OfferPage(page);
  await offerPage.openOffer();

  if (recordAfterOpenOffer) {
    await page.pause();
    return;
  }

  await offerPage.completeCommercialTerms(kcc2OfferInput);
  await offerPage.createOffer();
  await expect(
    offerPage.activeOfferBadge,
    'Offer creation did not reach Active status.'
  ).toContainText(/Active/i);

  const gendocDownload = await offerPage.downloadGendocXml();
  expect(await gendocDownload.failure(), 'Gendoc XML download failed.').toBeNull();
  expect(await gendocDownload.path(), 'Gendoc XML was not written to disk.').toBeTruthy();

  const contractPage = new ContractPage(page);
  await contractPage.open();
  const equipmentMessage = await contractPage.createEquipment();
  expect(equipmentMessage).toMatch(/^New Kone Equipment number \(1/i);

  const enablerPopup = await contractPage.openEnabler();
  const enablerPage = new EnablerPage(enablerPopup);
  await enablerPage.waitUntilReady();
  const enablerDetails = await enablerPage.getOpportunityDetails();
  expect(enablerDetails.opportunityName).toContain(opportunityName);
  expect(enablerDetails.opportunityNumber).not.toBe('');
  expect(enablerDetails.tenderNumber).not.toBe('');

  console.log(`[Enabler] Opportunity name: ${enablerDetails.opportunityName}`);
  console.log(`[Enabler] Opportunity number: ${enablerDetails.opportunityNumber}`);
  console.log(`[Enabler] Tender number: ${enablerDetails.tenderNumber}`);
  await testInfo.attach('Enabler opportunity details', {
    body: Buffer.from(JSON.stringify(enablerDetails, null, 2)),
    contentType: 'application/json',
  });
  await enablerPopup.close();

  await contractPage.selectSapSystem(kcc2OfferInput.sapSystem);
  await expect(
    contractPage.getSapXmlButton,
    'Get SAP XML must be enabled before download.'
  ).toBeEnabled({ timeout: 30_000 });
  const sapXmlDownload = await contractPage.downloadSapXml();
  expect(await sapXmlDownload.failure(), 'SAP XML download failed.').toBeNull();
  expect(await sapXmlDownload.path(), 'SAP XML was not written to disk.').toBeTruthy();

  const contractResult = await contractPage.sendContract();
  expect(contractResult.status).toBe('Contract sent');

  console.log(`[Contract] Status: ${contractResult.status}`);
  console.log(`[Contract] Contract number: ${contractResult.contractNumber}`);
  console.log(`[Contract] Sent at: ${contractResult.sentAt}`);
  await testInfo.attach('KCC2 contract submission summary', {
    body: Buffer.from(JSON.stringify({
      equipmentMessage,
      gendocXml: gendocDownload.suggestedFilename(),
      sapXml: sapXmlDownload.suggestedFilename(),
      ...enablerDetails,
      opportunityName,
      ...contractResult,
    }, null, 2)),
    contentType: 'application/json',
  });
}
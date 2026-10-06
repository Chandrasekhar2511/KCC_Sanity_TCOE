import { expect, Page, test } from '@playwright/test';
import { LoginPage } from '../../../pages/env2/loginPage';
import { getLoginTestData } from '../../../../test-data/env2/login.test-data';
import {
  buildOpportunityNameWithCurrentDateTime,
  getCloseDateOneYearFromNowIso,
  getServiceStartDateTwoMonthsFromNowWeekdayIso,
  mandatoryOpportunityInput,
} from '../../../../test-data/env2/opportunity.test-data';
import { saveCreatedOpportunityName } from '../../../utils/sf-shared-helpers';

interface SalesforceDescribeField {
  name: string;
  label: string;
  createable?: boolean;
  picklistValues?: Array<{ value: string; active?: boolean }>;
}

interface SalesforceDescribeResponse {
  fields: SalesforceDescribeField[];
  recordTypeInfos?: Array<{
    recordTypeId: string;
    name: string;
    available?: boolean;
  }>;
}

test.use({ headless: false });
test.describe.configure({ retries: 0 });

test.describe('ENV2 Salesforce Opportunity API', () => {
  test('should map field API names and create opportunity via Salesforce API', async ({ page }) => {
    test.setTimeout(300000);

    const loginData = getLoginTestData();
    const authSecret = process.env.AUTH_SECRET ?? '';
    if (!authSecret) {
      throw new Error('Missing AUTH_SECRET for Salesforce MFA login flow.');
    }

    const loginPage = new LoginPage(page);
    await loginPage.gotoSalesforce('https://kone--full.sandbox.my.salesforce.com/');
    await loginPage.loginWithTotp(loginData.username, loginData.password, authSecret);

    const describeResult = await sessionGetJson(page, '/services/data/v59.0/sobjects/Opportunity/describe');
    if (describeResult.status === 401) {
      throw new Error(
        'Salesforce REST API returned 401 after successful UI login. ' +
        'This user likely lacks API access ("API Enabled") or OAuth/API token configuration. ' +
        'Grant API access or provide SF_CLIENT_ID/SF_CLIENT_SECRET/SF_USERNAME/SF_PASSWORD/SF_SECURITY_TOKEN to run API-only creation.'
      );
    }
    expect(describeResult.ok, `Describe request failed with status ${describeResult.status}`).toBeTruthy();
    const describe = describeResult.body as SalesforceDescribeResponse;

    const labelToApiName = mapLabelsToApiNames(describe);

    const recordTypeId = findRecordTypeId(describe, mandatoryOpportunityInput.recordTypeName);
    expect(recordTypeId, 'RecordTypeId for maintenance opportunity was not found.').toBeTruthy();

    const accountId = await findAccountIdByName(page, mandatoryOpportunityInput.accountName);
    expect(accountId, `Account not found for '${mandatoryOpportunityInput.accountName}'.`).toBeTruthy();

    const closeDate = getCloseDateOneYearFromNowIso();
    const serviceStartDate = getServiceStartDateTwoMonthsFromNowWeekdayIso();
    const opportunityName = buildOpportunityNameWithCurrentDateTime(mandatoryOpportunityInput.opportunityNamePrefix);

    const stageValue = firstPicklistValue(describe, labelToApiName['stage']);
    const leadSourceValue = firstPicklistValue(describe, labelToApiName['lead source']);
    const marketSegmentValue = firstPicklistValue(describe, labelToApiName['market segment']);
    const siteStateValue = firstPicklistValue(describe, labelToApiName['site state/province']);
    const branchOfficeValue = firstPicklistValue(describe, labelToApiName['branch office']);

    const payload: Record<string, unknown> = {
      Name: opportunityName,
      RecordTypeId: recordTypeId,
      StageName: stageValue,
      CloseDate: closeDate,
      Amount: mandatoryOpportunityInput.amount,
      AccountId: accountId,
      LeadSource: leadSourceValue,
    };

    setIfFound(payload, labelToApiName['business type'], mandatoryOpportunityInput.businessType);
    setIfFound(payload, labelToApiName['quantity'], mandatoryOpportunityInput.quantity);
    setIfFound(payload, labelToApiName['opportunity category'], mandatoryOpportunityInput.opportunityCategory);
    setIfFound(payload, labelToApiName['funding sector'], mandatoryOpportunityInput.fundingSector);
    setIfFound(payload, labelToApiName['market segment'], marketSegmentValue);
    setIfFound(payload, labelToApiName['site state/province'], siteStateValue);
    setIfFound(payload, labelToApiName['branch office'], branchOfficeValue);
    setIfFound(payload, labelToApiName['start on-site date/service'], serviceStartDate);

    const createResult = await sessionPostJson(page, '/services/data/v59.0/sobjects/Opportunity', payload);

    const createBody = createResult.body as
      | { id?: string; success?: boolean; errors?: unknown }
      | { raw: string };

    expect(
      createResult.ok,
      `Opportunity create failed (${createResult.status}): ${JSON.stringify(createBody, null, 2)}`
    ).toBeTruthy();

    const createdId =
      typeof createBody === 'object' && 'id' in createBody && typeof createBody.id === 'string'
        ? createBody.id
        : '';

    expect(createdId, 'Salesforce create API did not return opportunity id.').toBeTruthy();

    // Query back the opportunity with all fields to validate
    const queryFields = [
      'Id', 'Name', 'StageName', 'CloseDate', 'Amount', 'AccountId', 'LeadSource',
      labelToApiName['business type'],
      labelToApiName['quantity'],
      labelToApiName['opportunity category'],
      labelToApiName['funding sector'],
      labelToApiName['market segment'],
      labelToApiName['site state/province'],
      labelToApiName['branch office'],
      labelToApiName['start on-site date/service'],
    ].filter(Boolean).join(', ');

    const queryResult = await sessionGetJson(
      page,
      `/services/data/v59.0/query?q=${encodeURIComponent(`SELECT ${queryFields} FROM Opportunity WHERE Id = '${createdId}'`)}`
    );

    expect(queryResult.ok, `Query by ID failed with status ${queryResult.status}`).toBeTruthy();

    const queryBody = queryResult.body as { records?: Array<Record<string, unknown>> };
    const record = queryBody.records?.[0] ?? {};

    // Validate core fields
    expect(record['Id']).toBe(createdId);
    expect(record['Name']).toBe(opportunityName);
    expect(record['CloseDate']).toBe(closeDate);
    expect(record['Amount']).toBe(mandatoryOpportunityInput.amount);
    expect(record['LeadSource']).toBe(leadSourceValue);
    expect(record['StageName']).toBe(stageValue);

    // Validate optional fields
    if (labelToApiName['business type']) {
      expect(record[labelToApiName['business type']]).toBe(mandatoryOpportunityInput.businessType);
    }
    if (labelToApiName['quantity']) {
      expect(record[labelToApiName['quantity']]).toBe(mandatoryOpportunityInput.quantity);
    }
    if (labelToApiName['opportunity category']) {
      expect(record[labelToApiName['opportunity category']]).toBe(mandatoryOpportunityInput.opportunityCategory);
    }
    if (labelToApiName['funding sector']) {
      expect(record[labelToApiName['funding sector']]).toBe(mandatoryOpportunityInput.fundingSector);
    }
    if (labelToApiName['market segment']) {
      expect(record[labelToApiName['market segment']]).toBe(marketSegmentValue);
    }
    if (labelToApiName['site state/province']) {
      expect(record[labelToApiName['site state/province']]).toBe(siteStateValue);
    }
    if (labelToApiName['branch office']) {
      expect(record[labelToApiName['branch office']]).toBe(branchOfficeValue);
    }
    if (labelToApiName['start on-site date/service']) {
      expect(record[labelToApiName['start on-site date/service']]).toBe(serviceStartDate);
    }

    // Save opportunity name globally for KCC validation tests
    await saveCreatedOpportunityName(opportunityName);

    test.info().annotations.push({ type: 'created-opportunity-id', description: createdId });
    test.info().annotations.push({ type: 'created-opportunity-name', description: opportunityName });
    test.info().annotations.push({
      type: 'mapped-api-fields',
      description: JSON.stringify(labelToApiName),
    });
  });
});

function normalizeLabel(label: string): string {
  return label.trim().toLowerCase();
}

function mapLabelsToApiNames(describe: SalesforceDescribeResponse): Record<string, string> {
  const wantedLabels = [
    'Business Type',
    'Quantity',
    'Opportunity Category',
    'Funding Sector',
    'Market Segment',
    'Site State/Province',
    'Branch Office',
    'Start On-Site Date/Service',
    'Stage',
    'Lead Source',
  ];

  const mapped: Record<string, string> = {};

  for (const wanted of wantedLabels) {
    const normalizedWanted = normalizeLabel(wanted);
    const match = describe.fields.find(
      (field) => normalizeLabel(field.label) === normalizedWanted && field.createable !== false
    );

    if (match) {
      mapped[normalizedWanted] = match.name;
    }
  }

  return mapped;
}

function findRecordTypeId(describe: SalesforceDescribeResponse, recordTypeName: string): string {
  const normalizedWanted = normalizeLabel(recordTypeName).replace('maintanence', 'maintenance');
  const infos = describe.recordTypeInfos ?? [];

  const exact = infos.find((rt) => normalizeLabel(rt.name) === normalizedWanted && rt.available !== false);
  if (exact) {
    return exact.recordTypeId;
  }

  const contains = infos.find(
    (rt) => normalizeLabel(rt.name).includes('maintenance') && rt.available !== false
  );

  return contains?.recordTypeId ?? '';
}

function firstPicklistValue(describe: SalesforceDescribeResponse, apiName?: string): string {
  if (!apiName) {
    return '';
  }

  const field = describe.fields.find((f) => f.name === apiName);
  const firstActive = field?.picklistValues?.find((p) => p.active !== false)?.value;
  return firstActive ?? '';
}

async function findAccountIdByName(page: Page, accountName: string): Promise<string> {
  const exactSoql = `SELECT Id, Name FROM Account WHERE Name = '${accountName.replace(/'/g, "\\'")}' ORDER BY LastModifiedDate DESC LIMIT 1`;
  const exactResult = await sessionGetJson(
    page,
    `/services/data/v59.0/query?q=${encodeURIComponent(exactSoql)}`
  );

  if (exactResult.ok) {
    const body = exactResult.body as { records?: Array<{ Id?: string }> };
    const exactId = body.records?.[0]?.Id;
    if (exactId) {
      return exactId;
    }
  }

  const likeSoql = `SELECT Id, Name FROM Account WHERE Name LIKE '${accountName.replace(/'/g, "\\'")}%' ORDER BY LastModifiedDate DESC LIMIT 1`;
  const likeResult = await sessionGetJson(
    page,
    `/services/data/v59.0/query?q=${encodeURIComponent(likeSoql)}`
  );

  if (!likeResult.ok) {
    return '';
  }

  const likeBody = likeResult.body as { records?: Array<{ Id?: string }> };
  return likeBody.records?.[0]?.Id ?? '';
}

async function sessionGetJson(
  page: Page,
  path: string
): Promise<{ ok: boolean; status: number; body: unknown }> {
  return await page.evaluate(async ({ inputPath }: { inputPath: string }) => {
    const response = await fetch(inputPath, {
      method: 'GET',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
      },
    });

    try {
      return { ok: response.ok, status: response.status, body: await response.json() };
    } catch {
      return { ok: response.ok, status: response.status, body: { raw: await response.text() } };
    }
  }, { inputPath: path });
}

async function sessionPostJson(
  page: Page,
  path: string,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; status: number; body: unknown }> {
  return await page.evaluate(async ({ inputPath, inputPayload }: { inputPath: string; inputPayload: Record<string, unknown> }) => {
    const response = await fetch(inputPath, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(inputPayload),
    });

    try {
      return { ok: response.ok, status: response.status, body: await response.json() };
    } catch {
      return { ok: response.ok, status: response.status, body: { raw: await response.text() } };
    }
  }, { inputPath: path, inputPayload: payload });
}

function setIfFound(payload: Record<string, unknown>, apiName: string | undefined, value: unknown): void {
  if (!apiName) {
    return;
  }

  payload[apiName] = value;
}

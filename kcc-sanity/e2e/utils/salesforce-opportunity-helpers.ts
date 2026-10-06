import { Page, Response } from '@playwright/test';

export interface OpportunityCaptureResult {
  opportunityId: string;
  reference: string;
  sourceUrl: string;
  payload: unknown;
}

export interface SalesforceOpportunityRecord {
  Id: string;
  Name?: string;
  StageName?: string;
  CreatedDate?: string;
  [key: string]: unknown;
}

export interface CaptureOpportunityOptions {
  createUrlPattern?: RegExp;
  timeoutMs?: number;
}

export interface FindOpportunityOptions {
  apiVersion?: string;
  timeoutMs?: number;
  pollIntervalMs?: number;
  fields?: string[];
}

export interface SalesforceApiConfig {
  loginUrl: string;
  clientId: string;
  clientSecret: string;
  username: string;
  password: string;
  securityToken?: string;
  apiVersion: string;
}

export interface SalesforceAuthResult {
  accessToken: string;
  instanceUrl: string;
  apiVersion: string;
}

export interface CreateOpportunityApiResult {
  id: string;
  success: boolean;
  errors: string[];
}

const DEFAULT_CREATE_URL_PATTERN = /\/(sobjects\/Opportunity|api\/.*opportunit)/i;

/**
 * Loads API-only Salesforce auth config from environment variables.
 */
export function loadSalesforceApiConfigFromEnv(): SalesforceApiConfig {
  const loginUrl = process.env.SF_LOGIN_URL ?? 'https://login.salesforce.com';
  const clientId = process.env.SF_CLIENT_ID ?? '';
  const clientSecret = process.env.SF_CLIENT_SECRET ?? '';
  const username = process.env.SF_USERNAME ?? '';
  const password = process.env.SF_PASSWORD ?? '';
  const securityToken = process.env.SF_SECURITY_TOKEN;
  const apiVersion = process.env.SF_API_VERSION ?? 'v59.0';

  const missing = [
    ['SF_CLIENT_ID', clientId],
    ['SF_CLIENT_SECRET', clientSecret],
    ['SF_USERNAME', username],
    ['SF_PASSWORD', password],
  ]
    .filter(([, value]) => !value)
    .map(([key]) => key);

  if (missing.length > 0) {
    throw new Error(`Missing Salesforce API environment variables: ${missing.join(', ')}`);
  }

  return {
    loginUrl,
    clientId,
    clientSecret,
    username,
    password,
    securityToken,
    apiVersion,
  };
}

/**
 * Authenticates against Salesforce OAuth token endpoint (password grant).
 */
export async function authenticateSalesforceApi(
  config: SalesforceApiConfig
): Promise<SalesforceAuthResult> {
  const tokenUrl = `${config.loginUrl.replace(/\/$/, '')}/services/oauth2/token`;
  const body = new URLSearchParams({
    grant_type: 'password',
    client_id: config.clientId,
    client_secret: config.clientSecret,
    username: config.username,
    password: `${config.password}${config.securityToken ?? ''}`,
  });

  const response = await fetch(tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });

  const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    throw new Error(
      `Salesforce OAuth failed (${response.status}): ${JSON.stringify(payload)}`
    );
  }

  const accessToken = typeof payload.access_token === 'string' ? payload.access_token : '';
  const instanceUrl = typeof payload.instance_url === 'string' ? payload.instance_url : '';

  if (!accessToken || !instanceUrl) {
    throw new Error('Salesforce OAuth response did not include access_token or instance_url.');
  }

  return {
    accessToken,
    instanceUrl,
    apiVersion: config.apiVersion,
  };
}

/**
 * Creates a Salesforce Opportunity via REST API only (no browser/UI dependency).
 */
export async function createOpportunityViaApi(
  auth: SalesforceAuthResult,
  fields: Record<string, unknown>
): Promise<CreateOpportunityApiResult> {
  const createUrl = `${auth.instanceUrl}/services/data/${auth.apiVersion}/sobjects/Opportunity`;
  const response = await fetch(createUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${auth.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(fields),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    id?: string;
    success?: boolean;
    errors?: string[];
    [key: string]: unknown;
  };

  if (!response.ok || !payload.id || payload.success !== true) {
    throw new Error(
      `Salesforce opportunity create failed (${response.status}): ${JSON.stringify(payload)}`
    );
  }

  return {
    id: payload.id,
    success: true,
    errors: payload.errors ?? [],
  };
}

/**
 * Generates a deterministic unique key you can inject into Opportunity Name.
 */
export function buildOpportunityReference(prefix = 'AUTO-OPP', scope = 'shared'): string {
  const now = new Date();
  const stamp = [
    now.getUTCFullYear(),
    String(now.getUTCMonth() + 1).padStart(2, '0'),
    String(now.getUTCDate()).padStart(2, '0'),
    String(now.getUTCHours()).padStart(2, '0'),
    String(now.getUTCMinutes()).padStart(2, '0'),
    String(now.getUTCSeconds()).padStart(2, '0'),
  ].join('');
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${scope.toUpperCase()}-${stamp}-${random}`;
}

/**
 * Waits for the opportunity creation API call and returns created ID + payload.
 */
export async function captureCreatedOpportunity(
  page: Page,
  reference: string,
  options: CaptureOpportunityOptions = {}
): Promise<OpportunityCaptureResult> {
  const createUrlPattern = options.createUrlPattern ?? DEFAULT_CREATE_URL_PATTERN;
  const timeoutMs = options.timeoutMs ?? 30_000;

  const response = await page.waitForResponse(
    (resp) => {
      if (!createUrlPattern.test(resp.url())) {
        return false;
      }

      const method = resp.request().method().toUpperCase();
      return method === 'POST' && resp.ok();
    },
    { timeout: timeoutMs }
  );

  const payload = await safeJson(response);
  const opportunityId =
    extractOpportunityId(payload) ??
    extractOpportunityIdFromLocationHeader(response) ??
    '';

  if (!opportunityId) {
    throw new Error(
      `Opportunity create response matched ${createUrlPattern}, but no opportunity ID was found in payload or Location header.`
    );
  }

  return {
    opportunityId,
    reference,
    sourceUrl: response.url(),
    payload,
  };
}

/**
 * Polls Salesforce query API for the exact opportunity name/reference.
 * Uses browser-context cookies from the authenticated Playwright session.
 */
export async function findOpportunityByReference(
  page: Page,
  reference: string,
  options: FindOpportunityOptions = {}
): Promise<SalesforceOpportunityRecord> {
  const apiVersion = options.apiVersion ?? 'v59.0';
  const timeoutMs = options.timeoutMs ?? 45_000;
  const pollIntervalMs = options.pollIntervalMs ?? 2_000;
  const fields = options.fields ?? ['Id', 'Name', 'StageName', 'CreatedDate'];

  const escapedReference = reference.replace(/'/g, "\\'");
  const soql = `SELECT ${fields.join(', ')} FROM Opportunity WHERE Name = '${escapedReference}' ORDER BY CreatedDate DESC LIMIT 1`;
  const queryPath = `/services/data/${apiVersion}/query?q=${encodeURIComponent(soql)}`;

  const endTime = Date.now() + timeoutMs;
  while (Date.now() < endTime) {
    const response = await page.request.get(queryPath, { failOnStatusCode: false });

    if (response.ok()) {
      const payload = (await safeJson(response)) as { records?: SalesforceOpportunityRecord[] };
      const record = payload?.records?.[0];

      if (record?.Id) {
        return record;
      }
    }

    await page.waitForTimeout(pollIntervalMs);
  }

  throw new Error(
    `Opportunity with reference '${reference}' was not found within ${timeoutMs}ms using query API path ${queryPath}.`
  );
}

/**
 * Queries Salesforce for an opportunity reference using API-only auth context.
 */
export async function findOpportunityByReferenceViaApi(
  auth: SalesforceAuthResult,
  reference: string,
  options: Omit<FindOpportunityOptions, 'apiVersion'> = {}
): Promise<SalesforceOpportunityRecord> {
  const timeoutMs = options.timeoutMs ?? 45_000;
  const pollIntervalMs = options.pollIntervalMs ?? 2_000;
  const fields = options.fields ?? ['Id', 'Name', 'StageName', 'CreatedDate'];

  const escapedReference = reference.replace(/'/g, "\\'");
  const soql = `SELECT ${fields.join(', ')} FROM Opportunity WHERE Name = '${escapedReference}' ORDER BY CreatedDate DESC LIMIT 1`;
  const queryUrl = `${auth.instanceUrl}/services/data/${auth.apiVersion}/query?q=${encodeURIComponent(soql)}`;

  const endTime = Date.now() + timeoutMs;
  while (Date.now() < endTime) {
    const response = await fetch(queryUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${auth.accessToken}`,
      },
    });

    if (response.ok) {
      const payload = (await response.json().catch(() => ({}))) as {
        records?: SalesforceOpportunityRecord[];
      };
      const record = payload?.records?.[0];
      if (record?.Id) {
        return record;
      }
    }

    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  }

  throw new Error(
    `Opportunity with reference '${reference}' was not found within ${timeoutMs}ms using API-only query.`
  );
}

function extractOpportunityId(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') {
    return null;
  }

  const direct = payload as Record<string, unknown>;
  const candidates = [
    direct.id,
    direct.Id,
    direct.opportunityId,
    direct.opportunityID,
    (direct.opportunity as Record<string, unknown> | undefined)?.id,
    (direct.opportunity as Record<string, unknown> | undefined)?.Id,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim().length > 0) {
      return candidate;
    }
  }

  return null;
}

function extractOpportunityIdFromLocationHeader(response: Response): string | null {
  const location = response.headers()['location'];
  if (!location) {
    return null;
  }

  const match = location.match(/\/Opportunity\/([a-zA-Z0-9]{15,18})/i);
  return match?.[1] ?? null;
}

async function safeJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return { rawText: await response.text() };
  }
}

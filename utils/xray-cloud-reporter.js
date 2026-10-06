const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_API_BASE = 'https://xray.cloud.getxray.app/api/v2';
const XRAY_KEY_REGEX = /^[A-Z][A-Z0-9]+-\d+$/;
const XRAY_KEY_IN_TITLE_REGEX = /@([A-Z][A-Z0-9]+-\d+)/g;

function loadEnvConfig() {
  const envPath = path.resolve(process.cwd(), 'test-data', 'env.json');
  const raw = fs.readFileSync(envPath, 'utf8');
  return JSON.parse(raw);
}

function mapPlaywrightStatus(status) {
  if (status === 'passed') {
    return 'PASSED';
  }

  if (status === 'failed' || status === 'timedOut') {
    return 'FAILED';
  }

  return 'TODO';
}

function normalizeXrayKey(value) {
  const token = String(value || '').trim();

  if (!token) {
    return '';
  }

  const raw = token.startsWith('@') ? token.slice(1) : token;
  return XRAY_KEY_REGEX.test(raw) ? raw : '';
}

function extractXrayTestKeys(test) {
  const tags = Array.isArray(test.tags) ? test.tags : [];
  const fromTags = tags
    .flatMap((tag) => String(tag).split(','))
    .map((token) => normalizeXrayKey(token))
    .filter(Boolean);

  const fromTitle = [];
  const title = String(test.title || '');

  for (const match of title.matchAll(XRAY_KEY_IN_TITLE_REGEX)) {
    const key = normalizeXrayKey(match[1]);
    if (key) {
      fromTitle.push(key);
    }
  }

  return Array.from(new Set([...fromTags, ...fromTitle]));
}

function shouldPublish(updateCondition, summary) {
  switch (updateCondition) {
    case 'always':
      return true;
    case 'onFailure':
      return summary.failed > 0;
    case 'onSuccess':
      return summary.total > 0 && summary.failed === 0;
    case 'never':
    default:
      return false;
  }
}

function toIsoDate(date) {
  return date.toISOString();
}

function buildExecutionRow(test, result, testKey) {
  const startDate = result.startTime ? new Date(result.startTime) : new Date();
  const finishDate = new Date(startDate.getTime() + (result.duration || 0));

  return {
    testKey,
    status: mapPlaywrightStatus(result.status),
    comment: `Playwright: ${test.title} | status=${result.status}`,
    start: toIsoDate(startDate),
    finish: toIsoDate(finishDate)
  };
}

class XrayCloudReporter {
  constructor() {
    this.testResults = new Map();
    this.summary = { total: 0, failed: 0 };
    this.envConfig = loadEnvConfig();
    this.xrayConfig = this.envConfig.xray || {};
  }

  onTestEnd(test, result) {
    const testKeys = extractXrayTestKeys(test);

    if (this.xrayConfig.failIfMissingTestKey && testKeys.length === 0) {
      throw new Error(`Missing XRAY key tag for test: ${test.title}`);
    }

    if (testKeys.length === 0) {
      return;
    }

    const uniqueTestId = test.id || test.titlePath().join(' > ');

    for (const testKey of testKeys) {
      const rowId = `${uniqueTestId}::${testKey}`;
      this.testResults.set(rowId, buildExecutionRow(test, result, testKey));
    }
  }

  async onEnd() {
    if (!this.xrayConfig.enabled) {
      console.log('XRAY: disabled in env.json');
      return;
    }

    const results = Array.from(this.testResults.values());

    if (results.length === 0) {
      console.log('XRAY: no tagged tests found to publish');
      return;
    }

    this.summary.total = results.length;
    this.summary.failed = results.filter((entry) => entry.status === 'FAILED').length;

    if (!shouldPublish(this.xrayConfig.updateCondition, this.summary)) {
      console.log(`XRAY: skipped by updateCondition=${this.xrayConfig.updateCondition}`);
      return;
    }

    const clientId = process.env.XRAY_CLIENT_ID;
    const clientSecret = process.env.XRAY_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      throw new Error('XRAY_CLIENT_ID and XRAY_CLIENT_SECRET are required');
    }

    const cloudApiBase = this.xrayConfig.cloudApiBase || DEFAULT_API_BASE;
    const token = await this.authenticate(cloudApiBase, clientId, clientSecret);
    await this.importExecution(cloudApiBase, token, results);
  }

  async authenticate(cloudApiBase, clientId, clientSecret) {
    const response = await fetch(`${cloudApiBase}/authenticate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret
      })
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`XRAY auth failed: ${response.status} ${body}`);
    }

    const rawToken = await response.text();
    return rawToken.replace(/^"|"$/g, '');
  }

  async importExecution(cloudApiBase, token, results) {
    const payload = {
      info: {
        summary: this.xrayConfig.executionName || `Playwright execution ${new Date().toISOString()}`,
        project: this.xrayConfig.projectKey
      },
      tests: results
    };

    if (this.xrayConfig.testExecutionKey) {
      payload.testExecutionKey = this.xrayConfig.testExecutionKey;
    }

    const response = await fetch(`${cloudApiBase}/import/execution`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`XRAY import failed: ${response.status} ${body}`);
    }

    const body = await response.text();
    console.log('XRAY: execution imported successfully');
    console.log(body);
  }
}

module.exports = XrayCloudReporter;

/**
 * Configuration loader for the AI Agent pipeline.
 * Reads from test-generation-config.json with environment variable fallback.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import type { AgentConfig } from './types';

const CONFIG_FILE = 'test-generation-config.json';

function loadConfigFile(): Partial<AgentConfig> | null {
  const configPath = path.resolve(process.cwd(), CONFIG_FILE);
  if (!fs.existsSync(configPath)) {
    return null;
  }
  const raw = fs.readFileSync(configPath, 'utf8');
  return JSON.parse(raw);
}

function loadEnvJson(): { baseURL: string } {
  const envPath = path.resolve(process.cwd(), 'test-data', 'env.json');
  const raw = fs.readFileSync(envPath, 'utf8');
  const data = JSON.parse(raw);
  return { baseURL: data.config?.baseURL || '' };
}

export function loadConfig(): AgentConfig {
  const file = loadConfigFile();
  const env = loadEnvJson();

  const jira = {
    baseUrl: file?.jira?.baseUrl || process.env.JIRA_BASE_URL || '',
    email: file?.jira?.email || process.env.JIRA_EMAIL || '',
    apiToken: file?.jira?.apiToken || process.env.JIRA_API_TOKEN || '',
  };

  const xray = {
    clientId: file?.xray?.clientId || process.env.XRAY_CLIENT_ID || '',
    clientSecret: file?.xray?.clientSecret || process.env.XRAY_CLIENT_SECRET || '',
    cloudApiBase: file?.xray?.cloudApiBase || 'https://xray.cloud.getxray.app/api/v2',
  };

  const defaults = {
    category: file?.defaults?.category || 'smoke',
    seedFile: file?.defaults?.seedFile || 'tests/smoke/login.spec.ts',
    baseURL: file?.defaults?.baseURL || env.baseURL || '',
  };

  // Validate required fields
  const missing: string[] = [];
  if (!jira.baseUrl) missing.push('jira.baseUrl (or JIRA_BASE_URL env var)');
  if (!jira.email) missing.push('jira.email (or JIRA_EMAIL env var)');
  if (!jira.apiToken) missing.push('jira.apiToken (or JIRA_API_TOKEN env var)');
  if (!xray.clientId) missing.push('xray.clientId (or XRAY_CLIENT_ID env var)');
  if (!xray.clientSecret) missing.push('xray.clientSecret (or XRAY_CLIENT_SECRET env var)');

  if (missing.length > 0) {
    console.error('\n❌ Missing configuration:');
    missing.forEach((m) => console.error(`   • ${m}`));
    console.error(`\n   Create ${CONFIG_FILE} or set environment variables.`);
    console.error('   Run: npm run generate:setup for interactive setup.\n');
    process.exit(1);
  }

  return { jira, xray, defaults };
}

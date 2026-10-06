/**
 * Shared Salesforce test utilities
 * Used across SF UI and API tests
 */

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(currentDir, '..', '..');

// ─── Global Test Data Storage ──────────────────────────────────────────────────

export async function saveCreatedOpportunityName(opportunityName: string): Promise<void> {
  const testDataDir = path.join(repoRoot, 'test-data', '.runtime');
  const testDataFile = path.join(testDataDir, 'sf-opportunity.json');

  await fs.mkdir(testDataDir, { recursive: true });
  const data = {
    opportunityName,
    createdAt: new Date().toISOString(),
    environment: 'SF_Sandbox',
  };
  await fs.writeFile(testDataFile, JSON.stringify(data, null, 2));
  console.log(`[TestData] Saved SF opportunity name: ${opportunityName}`);
}

export async function getCreatedOpportunityName(): Promise<string | null> {
  const testDataFile = path.join(repoRoot, 'test-data', '.runtime', 'sf-opportunity.json');

  try {
    const content = await fs.readFile(testDataFile, 'utf-8');
    const data = JSON.parse(content);
    return data.opportunityName ?? null;
  } catch {
    return null;
  }
}

/**
 * Jira REST API + XRAY GraphQL API client.
 * Fetches test case details, structured steps, and linked story context.
 */

import type { AgentConfig, TestCaseContext, TestStep, StoryContext } from './types';

const XRAY_KEY_REGEX = /^[A-Z][A-Z0-9]+-\d+$/;

/**
 * Validates an XRAY test case key format.
 */
export function validateKey(key: string): boolean {
  return XRAY_KEY_REGEX.test(key.trim());
}

/**
 * Fetches a Jira issue by key using REST API v3.
 */
async function fetchJiraIssue(key: string, config: AgentConfig): Promise<any> {
  const baseUrl = config.jira.baseUrl.replace(/\/+$/, ''); // strip trailing slashes
  const auth = Buffer.from(`${config.jira.email}:${config.jira.apiToken}`).toString('base64');

  // Try API v3 first, fall back to v2
  for (const version of ['3', '2']) {
    const url = `${baseUrl}/rest/api/${version}/issue/${encodeURIComponent(key)}`;
    console.log(`   → Trying: ${url}`);

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Basic ${auth}`,
        Accept: 'application/json',
        'User-Agent': 'PlaywrightBase-AI-Agent/1.0',
      },
    });

    if (response.ok) {
      return response.json();
    }

    const body = await response.text();
    console.warn(`   ⚠️  API v${version} returned ${response.status}: ${body.slice(0, 200)}`);

    // If 401/403, auth is wrong — don't try another version
    if (response.status === 401 || response.status === 403) {
      throw new Error(
        `Jira authentication failed (${response.status}). Check your email and API token in test-generation-config.json.\n` +
        `   Generate a new token at: https://id.atlassian.com/manage-profile/security/api-tokens`
      );
    }
  }

  throw new Error(
    `Jira API error for ${key}: Issue not found or no access.\n` +
    `   Verify:\n` +
    `   1. The key "${key}" exists at ${baseUrl}/browse/${key}\n` +
    `   2. Your API token is valid (generate at https://id.atlassian.com/manage-profile/security/api-tokens)\n` +
    `   3. The email "${config.jira.email}" matches the Atlassian account that owns the token`
  );
}

/**
 * Authenticates with XRAY Cloud and returns a bearer token.
 */
async function authenticateXray(config: AgentConfig): Promise<string> {
  const apiBase = config.xray.cloudApiBase || 'https://xray.cloud.getxray.app/api/v2';
  const response = await fetch(`${apiBase}/authenticate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: config.xray.clientId,
      client_secret: config.xray.clientSecret,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`XRAY auth failed: ${response.status} - ${body}`);
  }

  const rawToken = await response.text();
  return rawToken.replace(/^"|"$/g, '');
}

/**
 * Fetches structured test steps from XRAY GraphQL API.
 */
async function fetchXrayTestSteps(key: string, config: AgentConfig): Promise<{ preconditions?: string; steps: TestStep[] }> {
  const token = await authenticateXray(config);
  const apiBase = config.xray.cloudApiBase || 'https://xray.cloud.getxray.app/api/v2';

  const query = `
    {
      getTests(jql: "key = ${key}", limit: 1) {
        results {
          testType { name }
          steps {
            id
            action
            data
            result
          }
          preconditions(limit: 10) {
            results {
              preconditionType { name }
              definition
            }
          }
        }
      }
    }
  `;

  const response = await fetch(`${apiBase}/graphql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ query }),
  });

  if (!response.ok) {
    const body = await response.text();
    console.warn(`⚠️  XRAY GraphQL warning for ${key}: ${response.status} - ${body}`);
    return { steps: [] };
  }

  const data = await response.json();
  const testResult = data?.data?.getTests?.results?.[0];

  if (!testResult) {
    console.warn(`⚠️  No XRAY test data found for ${key} — will use Jira description as fallback`);
    return { steps: [] };
  }

  const preconditions = testResult.preconditions?.results
    ?.map((p: any) => p.definition)
    .filter(Boolean)
    .join('\n') || undefined;

  const steps: TestStep[] = (testResult.steps || []).map((step: any, idx: number) => ({
    index: idx + 1,
    action: stripHtml(step.action || ''),
    data: step.data ? stripHtml(step.data) : undefined,
    expectedResult: stripHtml(step.result || ''),
  }));

  return { preconditions, steps };
}

/**
 * Strips basic HTML tags from XRAY step content.
 */
function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .trim();
}

/**
 * Extracts acceptance criteria from a Jira description (ADF or plain text).
 */
function extractAcceptanceCriteria(description: any): string[] {
  if (!description) return [];

  // Handle Atlassian Document Format (ADF)
  if (typeof description === 'object' && description.type === 'doc') {
    return extractACFromADF(description);
  }

  // Handle plain text
  if (typeof description === 'string') {
    const lines = description.split('\n');
    const acStart = lines.findIndex((l: string) =>
      /acceptance\s*criteria/i.test(l)
    );
    if (acStart === -1) return [];
    return lines
      .slice(acStart + 1)
      .filter((l: string) => l.trim().startsWith('-') || l.trim().startsWith('*') || /^\d+\./.test(l.trim()))
      .map((l: string) => l.trim().replace(/^[-*]\s*/, '').replace(/^\d+\.\s*/, ''));
  }

  return [];
}

/**
 * Extracts text from Atlassian Document Format.
 */
function extractACFromADF(doc: any): string[] {
  const criteria: string[] = [];

  function walk(node: any) {
    if (!node) return;
    if (node.type === 'listItem') {
      const text = extractTextFromNode(node);
      if (text) criteria.push(text);
    }
    if (Array.isArray(node.content)) {
      node.content.forEach(walk);
    }
  }

  // Find the section after "Acceptance Criteria" heading
  let foundAC = false;
  if (doc.content) {
    for (const block of doc.content) {
      if (block.type === 'heading') {
        const headingText = extractTextFromNode(block);
        if (/acceptance\s*criteria/i.test(headingText)) {
          foundAC = true;
          continue;
        }
        if (foundAC) break; // Stop at next heading
      }
      if (foundAC) {
        walk(block);
      }
    }
  }

  // If no AC heading found, try to extract all bullet points
  if (criteria.length === 0) {
    walk(doc);
  }

  return criteria;
}

function extractTextFromNode(node: any): string {
  if (!node) return '';
  if (node.type === 'text') return node.text || '';
  if (Array.isArray(node.content)) {
    return node.content.map(extractTextFromNode).join('');
  }
  return '';
}

/**
 * Extracts linked issue keys from a Jira issue.
 */
function extractLinkedStoryKeys(issue: any): string[] {
  const links = issue.fields?.issuelinks || [];
  const storyKeys: string[] = [];

  for (const link of links) {
    const linkedIssue = link.outwardIssue || link.inwardIssue;
    if (linkedIssue) {
      const type = linkedIssue.fields?.issuetype?.name?.toLowerCase() || '';
      if (type === 'story' || type === 'user story' || type === 'task') {
        storyKeys.push(linkedIssue.key);
      }
    }
  }

  return storyKeys;
}

/**
 * Parses test steps from Jira description as fallback when XRAY GraphQL is unavailable.
 */
function parseStepsFromDescription(description: any): TestStep[] {
  let text = '';

  if (typeof description === 'string') {
    text = description;
  } else if (typeof description === 'object' && description.type === 'doc') {
    text = extractTextFromNode(description);
  }

  if (!text) return [];

  const stepLines = text.split('\n').filter((l) => /^\s*\d+[.)]\s+/.test(l));
  return stepLines.map((line, idx) => {
    const cleaned = line.replace(/^\s*\d+[.)]\s+/, '').trim();
    const parts = cleaned.split(/→|->|Expected:|Result:/i);
    return {
      index: idx + 1,
      action: parts[0]?.trim() || cleaned,
      expectedResult: parts[1]?.trim() || '',
    };
  });
}

/**
 * Main function: Fetches complete test case context from Jira + XRAY.
 */
export async function fetchTestCase(key: string, config: AgentConfig): Promise<TestCaseContext> {
  console.log(`\n📥 Fetching test case: ${key}`);

  // 1. Fetch Jira issue
  console.log('   → Fetching from Jira REST API...');
  const issue = await fetchJiraIssue(key, config);
  const fields = issue.fields;

  // 2. Fetch XRAY structured steps
  console.log('   → Fetching XRAY test steps...');
  let xrayData: { preconditions?: string; steps: TestStep[] };
  try {
    xrayData = await fetchXrayTestSteps(key, config);
  } catch (err: any) {
    console.warn(`   ⚠️  XRAY fetch failed (using Jira description fallback): ${err.message}`);
    xrayData = { steps: [] };
  }

  // 3. Fallback: parse steps from description if XRAY has none
  const steps = xrayData.steps.length > 0
    ? xrayData.steps
    : (fields.description ? parseStepsFromDescription(fields.description) : []);

  // 4. Fetch linked story context
  let linkedStory: StoryContext | undefined;
  const storyKeys = extractLinkedStoryKeys(issue);

  if (storyKeys.length > 0) {
    console.log(`   → Fetching linked story: ${storyKeys[0]}...`);
    try {
      const storyIssue = await fetchJiraIssue(storyKeys[0], config);
      const storyFields = storyIssue.fields;
      linkedStory = {
        key: storyKeys[0],
        summary: storyFields.summary || '',
        description: typeof storyFields.description === 'string'
          ? storyFields.description
          : extractTextFromNode(storyFields.description),
        acceptanceCriteria: extractAcceptanceCriteria(storyFields.description),
      };
    } catch (err: any) {
      console.warn(`   ⚠️  Could not fetch linked story ${storyKeys[0]}: ${err.message}`);
    }
  }

  // 5. Build context
  const context: TestCaseContext = {
    key,
    summary: fields.summary || '',
    description: fields.description
      ? (typeof fields.description === 'string'
        ? fields.description
        : extractTextFromNode(fields.description))
      : undefined,
    preconditions: xrayData.preconditions,
    steps,
    linkedStory,
    labels: fields.labels || [],
    component: fields.components?.[0]?.name,
  };

  console.log(`   ✓ Fetched: "${context.summary}" (${context.steps.length} steps)`);
  return context;
}

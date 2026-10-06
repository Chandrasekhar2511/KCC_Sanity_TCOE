/**
 * Spec file generator — the main entry point for the AI Agent pipeline.
 *
 * Usage:
 *   npm run generate:spec QA-301           → single test case
 *   npm run generate:spec:batch            → batch from test-generation-input.json
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { loadConfig } from './config';
import { fetchTestCase, validateKey } from './jira-client';
import type { AgentConfig, BatchInput, TestCaseContext } from './types';

const AUTH_FILE = path.resolve(process.cwd(), '.mcp-auth.json');

const SPECS_DIR = path.resolve(process.cwd(), 'specs');

/**
 * Decrypts credentials and writes .mcp-auth.json for the agent's MCP browser login.
 */
async function prepareAuthFile(): Promise<void> {
  try {
    const { testData } = await import('../dataReader');
    const user1 = testData.env.users.User1;
    const baseURL = testData.env.config.baseURL;

    const authData = {
      _comment: 'Auto-generated — DO NOT COMMIT. Used by TCoE-SMART agent for MCP browser login.',
      baseURL,
      username: user1.username,
      password: user1.password,
    };

    fs.writeFileSync(AUTH_FILE, JSON.stringify(authData, null, 2), 'utf8');
    console.log('🔑 MCP auth credentials prepared: .mcp-auth.json');
  } catch (err: any) {
    if (err.message?.includes('ENCRYPTION_KEY')) {
      console.warn('⚠️  Could not decrypt credentials (ENCRYPTION_KEY not set).');
      console.warn('   The agent will not be able to login via MCP browser.');
      console.warn('   Set ENCRYPTION_KEY env var and run: npm run generate:auth');
    } else {
      console.warn(`⚠️  Could not prepare auth file: ${err.message}`);
    }
  }
}

/**
 * Slugifies a string for use in file names.
 */
function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

/**
 * Infers the Salesforce page/object name from a test case summary.
 * Maps common keywords to their functional page names.
 */
function inferPageName(summary: string): string {
  const lower = summary.toLowerCase();

  const objectMap: Record<string, string> = {
    opportunity: 'opportunity',
    account: 'account',
    contact: 'contact',
    lead: 'lead',
    case: 'case',
    campaign: 'campaign',
    dashboard: 'dashboard',
    report: 'report',
    task: 'task',
    event: 'event',
    quote: 'quote',
    order: 'order',
    contract: 'contract',
    product: 'product',
    asset: 'asset',
    solution: 'solution',
    'price book': 'pricebook',
    pricebook: 'pricebook',
    forecast: 'forecast',
    approval: 'approval',
    'knowledge article': 'knowledge',
    'work order': 'workorder',
    'service appointment': 'service-appointment',
  };

  for (const [keyword, pageName] of Object.entries(objectMap)) {
    if (lower.includes(keyword)) {
      return pageName;
    }
  }

  // Fallback: extract the first noun-like word after common verbs
  const match = lower.match(/(?:validate|verify|create|edit|update|delete|view|open|navigate|check)\s+(?:the\s+|a\s+|an\s+)?(\w+)/);
  if (match) {
    return match[1];
  }

  return slugify(summary).slice(0, 20);
}

/**
 * Checks if a test already exists for the given XRAY key.
 */
function testAlreadyExists(key: string): string | null {
  const testsDir = path.resolve(process.cwd(), 'tests');
  if (!fs.existsSync(testsDir)) return null;

  function searchDir(dir: string): string | null {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        const found = searchDir(fullPath);
        if (found) return found;
      } else if (entry.name.endsWith('.spec.ts')) {
        const content = fs.readFileSync(fullPath, 'utf8');
        if (content.includes(`@${key}`) || content.includes(`'@${key}'`)) {
          return fullPath;
        }
      }
    }
    return null;
  }

  return searchDir(testsDir);
}

/**
 * Generates the spec markdown file content from test case context.
 */
function buildSpecContent(context: TestCaseContext, category: string, seedFile: string, baseURL: string): string {
  const slug = slugify(`${context.key}-${context.summary}`);
  const testFile = `tests/${category}/${slug}.spec.ts`;

  let content = `# Test Spec: ${context.key} - ${context.summary}\n\n`;
  content += `## Source\n`;
  content += `- **XRAY Key**: ${context.key}\n`;
  if (context.linkedStory) {
    content += `- **Linked Story**: ${context.linkedStory.key} - ${context.linkedStory.summary}\n`;
  }
  content += `- **Generated**: ${new Date().toISOString().split('T')[0]}\n`;
  content += `- **Application URL**: ${baseURL}\n`;
  if (context.labels.length > 0) {
    content += `- **Labels**: ${context.labels.join(', ')}\n`;
  }
  if (context.component) {
    content += `- **Component**: ${context.component}\n`;
  }
  content += `\n`;

  // Agent-compatible XML structure
  content += `## Test Plan\n\n`;
  content += `<test-suite>${context.component || category}</test-suite>\n`;
  content += `<test-name>${context.summary}</test-name>\n`;
  content += `<test-file>${testFile}</test-file>\n`;
  content += `<seed-file>${seedFile}</seed-file>\n\n`;

  content += `<body>\n\n`;

  content += `> **⚠️ MANDATORY: Use Playwright MCP to generate all scripts.**\n`;
  content += `> You MUST launch the interactive browser using Playwright MCP tools, navigate the real application,\n`;
  content += `> discover selectors from the accessibility tree via \`browser_snapshot\`, and generate all files\n`;
  content += `> (page objects, flows, tests) aligned to the existing framework conventions.\n`;
  content += `> Reference files: \`pages/base.page.ts\`, \`pages/login.page.ts\`, \`flows/login.flow.ts\`,\n`;
  content += `> \`utils/Util.ts\`, \`fixtures/test.fixture.ts\`, \`tests/smoke/login.spec.ts\`.\n`;
  content += `> DO NOT generate code without using the MCP browser. DO NOT output code in chat only.\n\n`;

  if (context.preconditions) {
    content += `**Preconditions**: ${context.preconditions}\n\n`;
  }

  if (context.steps.length > 0) {
    content += `**Steps**:\n`;
    for (const step of context.steps) {
      let line = `${step.index}. ${step.action}`;
      if (step.data) {
        line += ` | Data: ${step.data}`;
      }
      if (step.expectedResult) {
        line += ` → Expected: ${step.expectedResult}`;
      }
      content += `${line}\n`;
    }
    content += `\n`;
  } else {
    content += `**Description** (no structured steps found — manual review needed):\n`;
    content += `${context.description || 'No description available.'}\n\n`;
  }

  if (context.linkedStory?.acceptanceCriteria && context.linkedStory.acceptanceCriteria.length > 0) {
    content += `**Acceptance Criteria** (from story ${context.linkedStory.key}):\n`;
    for (const ac of context.linkedStory.acceptanceCriteria) {
      content += `- ${ac}\n`;
    }
    content += `\n`;
  }

  content += `**MCP Browser Instructions (MANDATORY)**:\n`;
  content += `1. Read \`.mcp-auth.json\` in the workspace root to get decrypted credentials (auto-generated by generate:spec)\n`;
  content += `2. Call \`browser_navigate\` with the baseURL from \`.mcp-auth.json\`\n`;
  content += `3. **Login**: Use credentials from \`.mcp-auth.json\`:\n`;
  content += `   - Fill username (getByLabel "Username") with the username value\n`;
  content += `   - Click "Log In to Sandbox" button\n`;
  content += `   - Fill password field with the password value\n`;
  content += `   - Click "Log In to Sandbox" button again\n`;
  content += `   - Wait for home page to load\n`;
  content += `   - In the generated test code: import and call \`loginAsUser1(page)\` from \`../../flows/login.flow\`\n`;
  content += `4. Call \`browser_snapshot\` to see the real accessibility tree after login\n`;
  content += `5. Execute each test step using MCP browser tools (browser_click, browser_type, etc.)\n`;
  content += `6. Call \`browser_snapshot\` after each action to discover real selectors\n`;
  content += `7. Use ONLY selectors found in the accessibility tree snapshots\n\n`;

  content += `**Framework Requirements**:\n`;
  content += `- Use test metadata: \`{ tag: ['@${context.key}'] }\`\n`;
  content += `- Use \`Utils\` class for all interactions (Utils.click, Utils.fill, Utils.assertVisible, etc.)\n`;
  content += `- Use semantic selectors discovered from MCP \`browser_snapshot\` accessibility tree\n`;
  content += `- Import from fixtures: \`import { test, expect } from '../../fixtures/test.fixture'\`\n`;
  content += `\n`;
  content += `**Files to Generate (MUST be written to disk using createFile tool)**:\n`;
  const componentName = (context.component || inferPageName(context.summary)).toLowerCase();
  content += `- **Page Object**: \`pages/${componentName}.page.ts\` — Create using \`createFile\` tool with selectors from MCP snapshots\n`;
  content += `- **Flow** (if applicable): \`flows/${componentName}.flow.ts\` — Create using \`createFile\` tool\n`;
  content += `- **Test**: \`${testFile}\` — Create using \`createFile\` tool\n`;
  content += `- Read existing \`pages/\` and \`flows/\` before creating new files to avoid duplicates\n`;
  content += `- ⚠️ ALL files must be saved to disk — do NOT just output code in chat\n`;
  content += `</body>\n`;

  return content;
}

/**
 * Generates a spec file for a single XRAY key.
 */
async function generateSingleSpec(
  key: string,
  config: AgentConfig,
  category?: string,
  seedFile?: string
): Promise<string | null> {
  const trimmedKey = key.trim().toUpperCase();

  // Validate key format
  if (!validateKey(trimmedKey)) {
    console.error(`❌ Invalid XRAY key format: "${key}" (expected format: PROJ-123)`);
    return null;
  }

  // Idempotency check
  const existing = testAlreadyExists(trimmedKey);
  if (existing) {
    const relativePath = path.relative(process.cwd(), existing);
    console.warn(`⚠️  Test already exists for @${trimmedKey}: ${relativePath}`);
    console.warn('   Skipping. Remove the existing test first if you want to regenerate.');
    return null;
  }

  // Check if spec already exists
  const specPath = path.join(SPECS_DIR, `${trimmedKey}.md`);
  if (fs.existsSync(specPath)) {
    console.warn(`⚠️  Spec file already exists: specs/${trimmedKey}.md`);
    console.warn('   Overwriting with fresh data from Jira/XRAY...');
  }

  // Fetch test case data
  const context = await fetchTestCase(trimmedKey, config);

  // Generate spec content
  const resolvedCategory = category || config.defaults.category;
  const resolvedSeed = seedFile || config.defaults.seedFile;
  const content = buildSpecContent(context, resolvedCategory, resolvedSeed, config.defaults.baseURL);

  // Write spec file
  if (!fs.existsSync(SPECS_DIR)) {
    fs.mkdirSync(SPECS_DIR, { recursive: true });
  }
  fs.writeFileSync(specPath, content, 'utf8');

  return specPath;
}

/**
 * Processes batch input from test-generation-input.json.
 */
async function processBatch(config: AgentConfig): Promise<void> {
  const inputPath = path.resolve(process.cwd(), 'test-generation-input.json');

  if (!fs.existsSync(inputPath)) {
    console.error('❌ Batch input file not found: test-generation-input.json');
    console.error('   Create it from test-generation-input.example.json');
    process.exit(1);
  }

  const raw = fs.readFileSync(inputPath, 'utf8');
  const input: BatchInput = JSON.parse(raw);

  if (!input.testCases || input.testCases.length === 0) {
    console.error('❌ No test cases defined in test-generation-input.json');
    process.exit(1);
  }

  console.log(`\n🚀 Batch processing ${input.testCases.length} test case(s)...\n`);

  const results: { key: string; status: string; path?: string }[] = [];

  for (const entry of input.testCases) {
    try {
      const specPath = await generateSingleSpec(
        entry.key,
        config,
        entry.category || input.defaults?.category,
        entry.seedFile || input.defaults?.seedFile
      );
      if (specPath) {
        results.push({ key: entry.key, status: '✓', path: specPath });
      } else {
        results.push({ key: entry.key, status: 'skipped' });
      }
    } catch (err: any) {
      console.error(`❌ Failed for ${entry.key}: ${err.message}`);
      results.push({ key: entry.key, status: '✗ ' + err.message });
    }
  }

  // Summary
  console.log('\n' + '─'.repeat(60));
  console.log('📋 Batch Results:');
  for (const r of results) {
    console.log(`   ${r.status} ${r.key}${r.path ? ` → specs/${r.key}.md` : ''}`);
  }
  console.log('─'.repeat(60));
}

/**
 * Prints next steps after spec generation.
 */
function printNextSteps(specPath: string, key: string): void {
  const relativePath = path.relative(process.cwd(), specPath);
  console.log('\n' + '═'.repeat(60));
  console.log('✅ Spec generated successfully!\n');
  console.log(`   📄 File: ${relativePath}\n`);
  console.log('   Next steps:');
  console.log(`   1. Open ${relativePath} in VS Code`);
  console.log('   2. Open Copilot Chat (Ctrl+Shift+I)');
  console.log('   3. Select agent: TCoE-SMART - ScriptGenerator');
  console.log(`   4. Prompt: "Generate a test from the spec in ${relativePath}"`);
  console.log('   5. Watch Copilot navigate the app and generate the test');
  console.log('   6. Review the generated test file');
  console.log(`   7. Validate: npm run generate:validate`);
  console.log('═'.repeat(60) + '\n');
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const isBatch = args.includes('--batch');

  console.log('🤖 AI Agent — Test Spec Generator\n');

  // Load configuration
  const config = loadConfig();

  if (isBatch) {
    await processBatch(config);
    return;
  }

  // Single mode: expect XRAY key as argument
  const key = args.find((a) => !a.startsWith('-'));
  if (!key) {
    console.error('❌ Usage: npm run generate:spec <XRAY_KEY>');
    console.error('   Example: npm run generate:spec QA-301');
    console.error('\n   For batch: npm run generate:spec:batch');
    process.exit(1);
  }

  try {
    const specPath = await generateSingleSpec(key, config);
    if (specPath) {
      await prepareAuthFile();
      printNextSteps(specPath, key.trim().toUpperCase());
    }
  } catch (err: any) {
    console.error(`\n❌ Error: ${err.message}`);
    if (err.message.includes('401') || err.message.includes('403')) {
      console.error('   → Check your Jira API token and email in test-generation-config.json');
    }
    if (err.message.includes('404')) {
      console.error(`   → Test case "${key}" not found in Jira. Verify the key is correct.`);
    }
    process.exit(1);
  }
}

main();

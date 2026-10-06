const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function fail(message) {
  console.error(`LOCAL MCP CHECK FAILED: ${message}`);
  process.exit(1);
}

function skip(message) {
  console.log(`LOCAL MCP CHECK SKIPPED: ${message}`);
  process.exit(0);
}

const repoRoot = path.resolve(__dirname, '..');
const mcpDir = path.join(repoRoot, 'TCoE-playwright-mcp');
const cliPath = path.join(mcpDir, 'cli.js');
const mcpConfigPath = path.join(repoRoot, '.vscode', 'mcp.json');
const approvedRemote = 'https://github.com/konecorp/TCoE-playwright-mcp.git';

if (!fs.existsSync(mcpDir)) {
  skip('TCoE-playwright-mcp is not present. MCP is optional for this workspace.');
}

if (!fs.existsSync(cliPath)) {
  fail('Missing TCoE-playwright-mcp/cli.js entrypoint.');
}

if (!fs.existsSync(mcpConfigPath)) {
  fail('Missing .vscode/mcp.json.');
}

let remoteUrl;
try {
  remoteUrl = execSync('git remote get-url origin', { cwd: mcpDir, encoding: 'utf8' }).trim();
} catch (error) {
  fail(`Cannot read MCP git origin. Ensure TCoE-playwright-mcp is a git clone. ${error.message}`);
}

if (remoteUrl !== approvedRemote) {
  fail(`MCP source must come from ${approvedRemote}. Current origin: ${remoteUrl}`);
}

let mcpConfig;
try {
  mcpConfig = JSON.parse(fs.readFileSync(mcpConfigPath, 'utf8'));
} catch (error) {
  fail(`Cannot parse .vscode/mcp.json: ${error.message}`);
}

const configuredArg =
  mcpConfig?.servers?.playwright?.args && Array.isArray(mcpConfig.servers.playwright.args)
    ? mcpConfig.servers.playwright.args[0]
    : undefined;

if (configuredArg !== './TCoE-playwright-mcp/cli.js') {
  fail('Expected .vscode/mcp.json to point to ./TCoE-playwright-mcp/cli.js');
}

console.log('LOCAL MCP CHECK PASSED');
console.log('Workspace is configured to use local MCP from KONE repository.');

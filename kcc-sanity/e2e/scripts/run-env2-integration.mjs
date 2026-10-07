import { rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(currentDir, '..', '..');
const playwrightCli = path.join(
  repoRoot,
  'node_modules',
  '@playwright',
  'test',
  'cli.js'
);
const runtimeOpportunityFile = path.join(
  repoRoot,
  'test-data',
  '.runtime',
  'sf-opportunity.json'
);
const allureResultsDirectory = path.resolve(repoRoot, '..', 'allure-results');
const forwardedArguments = process.argv.slice(2);
const reuseRuntimeOpportunity =
  process.env.PW_REUSE_RUNTIME_OPPORTUNITY === 'true';

if (!reuseRuntimeOpportunity) {
  await rm(runtimeOpportunityFile, { force: true });
}
await rm(allureResultsDirectory, { recursive: true, force: true });

console.log('\n[Integration] Salesforce opportunity -> KCC validation');

const result = spawnSync(
  process.execPath,
  [playwrightCli, 'test', ...forwardedArguments],
  {
    cwd: repoRoot,
    env: {
      ...process.env,
      TARGET_ENV: 'env2',
      PW_ENV2_INTEGRATION: 'true',
      PW_WORKERS: '1',
    },
    stdio: 'inherit',
  }
);

if (result.error) {
  throw result.error;
}

if (result.status !== 0) {
  console.error('\nIntegration workflow stopped after a failed stage.');
  process.exit(result.status ?? 1);
}

console.log('\nIntegration workflow completed successfully.');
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
const isDiscoveryOnly = forwardedArguments.some((argument) =>
    ['--list', '--help', '--version'].includes(argument)
  );
const skipReport = process.env.PW_SKIP_REPORT === 'true' || isDiscoveryOnly;
const hasExplicitReporter = forwardedArguments.some(
  (argument) => argument === '--reporter' || argument.startsWith('--reporter=')
);
const playwrightArguments =
  isDiscoveryOnly && !hasExplicitReporter
    ? [...forwardedArguments, '--reporter=list']
    : forwardedArguments;

if (!isDiscoveryOnly) {
  if (!reuseRuntimeOpportunity) {
    await rm(runtimeOpportunityFile, { force: true });
  }
  await rm(allureResultsDirectory, { recursive: true, force: true });
}

console.log('\n[Integration] Salesforce opportunity -> KCC validation');

const result = spawnSync(
  process.execPath,
  [playwrightCli, 'test', ...playwrightArguments],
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

const testsPassed = result.status === 0;
const testExitCode = result.status ?? 1;

if (testsPassed) {
  console.log('\nIntegration workflow completed successfully.');
} else {
  console.error('\nIntegration workflow stopped after a failed stage.');
}

let reportExitCode = 0;

if (!skipReport) {
  console.log('\n[Report] Generating and opening the Allure report...');

  const npmCli = process.env.npm_execpath;
  const reportResult = npmCli
    ? spawnSync(process.execPath, [npmCli, 'run', 'e2e:report'], {
        cwd: repoRoot,
        env: process.env,
        stdio: 'inherit',
      })
    : spawnSync('npm', ['run', 'e2e:report'], {
        cwd: repoRoot,
        env: process.env,
        stdio: 'inherit',
        shell: process.platform === 'win32',
      });

  if (reportResult.error) {
    console.error(`\nThe Allure report could not be opened: ${reportResult.error.message}`);
    reportExitCode = 1;
  } else if (reportResult.status !== 0) {
    console.error('\nThe Allure report could not be opened.');
    reportExitCode = reportResult.status ?? 1;
  }
}

if (!testsPassed) {
  process.exit(testExitCode);
}

if (reportExitCode !== 0) {
  process.exit(reportExitCode);
}
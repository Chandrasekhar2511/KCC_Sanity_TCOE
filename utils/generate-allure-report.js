const { execSync } = require('child_process');
const path = require('node:path');

const workspaceRoot = process.cwd();
const allureResultsDir = path.join(workspaceRoot, 'allure-results');
const allureReportDir = path.join(workspaceRoot, 'allure-report');
const allureCommand = `npx allure generate ${allureResultsDir} --clean -o ${allureReportDir}`;

// Generate report — Allure reads allure-results/history if present
try {
  execSync(allureCommand, { stdio: 'inherit' });
  console.log('✓ Report generated with trends');
} catch (error) {
  console.error('Failed to generate report:', error.message);
  process.exit(1);
}

// Customize report
try {
  execSync('node ./utils/customize-allure-report.js ./allure-report', { stdio: 'inherit' });
  console.log('✓ Report customized');
} catch (error) {
  console.error('Failed to customize report:', error.message);
  process.exit(1);
}


const { execSync } = require('child_process');
const path = require('path');

const testPath = process.argv[2];

if (!testPath) {
  console.error('Usage: node run-single-test.js <test-file-path>');
  console.error('Example: node run-single-test.js tests/smoke/login.spec.ts');
  process.exit(1);
}

try {
  console.log(`Running test: ${testPath}\n`);
  execSync(`npx playwright test ${testPath}`, { stdio: 'inherit' });
} catch (error) {
  console.log('Test execution completed (may contain failures).');
}

try {
  console.log('\nGenerating Allure report...');
  execSync('node ./utils/generate-allure-report.js', { stdio: 'inherit' });
  
  console.log('\nOpening Allure report...');
  execSync('node ./utils/open-allure-hidden.js', { stdio: 'inherit' });
} catch (error) {
  console.error('Failed to generate or open report:', error.message);
  process.exit(1);
}

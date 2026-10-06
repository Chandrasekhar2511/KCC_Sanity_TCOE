/**
 * Global Teardown
 * Runs after all tests complete
 * Cleans up resources, generates reports, etc.
 */

async function globalTeardown(): Promise<void> {
  console.log('\n═══════════════════════════════════════════════════════════════════');
  console.log('  Test Execution Complete');
  console.log('═══════════════════════════════════════════════════════════════════\n');

  console.log('📊 Results Summary:');
  console.log('   Allure Results: allure-results/');
  console.log('   HTML Report:    playwright-report/');
  console.log('   JSON Report:    test-results/results.json');
  console.log('   Videos:         test-results/videos/ (failures only)');
  console.log('   Screenshots:    test-results/ (failures only)\n');

  console.log('🔍 Stakeholder report: npm run e2e:report');
  console.log('🔧 Technical report:   npm run e2e:report:technical\n');
}

export default globalTeardown;

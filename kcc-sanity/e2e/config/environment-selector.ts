/**
 * Environment Selector
 * Displays an interactive CLI prompt to select target environment (ENV1 or ENV2)
 * Can be bypassed with TARGET_ENV environment variable for CI/CD
 */

import { ENVIRONMENTS, EnvironmentName, listEnvironments } from './environments';

/**
 * Get target environment from environment variable or user selection
 * Always asks user to confirm which environment to test
 * @returns Selected environment name
 */
export async function selectTargetEnvironment(): Promise<EnvironmentName> {
  // Check if TARGET_ENV env var is pre-set (for CI/CD)
  const envVarTarget = process.env.TARGET_ENV?.toLowerCase();
  
  if (envVarTarget === 'env1' || envVarTarget === 'env2') {
    console.log(`\n✓ Target environment pre-set via TARGET_ENV: ${envVarTarget.toUpperCase()}`);
    console.log(`  URL: ${ENVIRONMENTS[envVarTarget as EnvironmentName].url}\n`);
    return envVarTarget as EnvironmentName;
  }

  // Interactive prompt for manual selection
  console.log('\n═══════════════════════════════════════════════════════════════════');
  console.log('  KONE CareContract E2E Test Suite - Environment Selection');
  console.log('═══════════════════════════════════════════════════════════════════\n');
  
  console.log('⚠️  IMPORTANT: ENV1 and ENV2 are ENTIRELY SEPARATE systems.');
  console.log('   Choose carefully - your test data will only affect the selected environment.\n');

  console.log('Select target environment:\n');
  
  const environments = listEnvironments();
  environments.forEach((env, index) => {
    console.log(`  ${index + 1}. ${env.label}`);
    console.log(`     → ${env.description}\n`);
  });

  // Simple sync prompt using stdin
  return await promptForSelection();
}

/**
 * Prompt user for environment selection via stdin
 */
async function promptForSelection(): Promise<EnvironmentName> {
  return new Promise((resolve) => {
    process.stdout.write('Enter 1 for ENV1 or 2 for ENV2: ');

    let input = '';
    let trimmed = '';
    let resolved = false;
    process.stdin.setEncoding('utf8');
    
    const handleInput = (chunk: string) => {
      if (resolved) return;
      
      input += chunk;
      trimmed = input.trim();

      if (trimmed === '1') {
        resolved = true;
        process.stdin.removeListener('data', handleInput);
        process.stdin.pause();
        console.log('\n✓ ENV1 selected: https://pre-konecarecontract.kone.com/\n');
        resolve('env1');
      } else if (trimmed === '2') {
        resolved = true;
        process.stdin.removeListener('data', handleInput);
        process.stdin.pause();
        console.log('\n✓ ENV2 selected: https://pre-konecarecontract2.kone.com/\n');
        resolve('env2');
      } else if (trimmed && trimmed !== '1' && trimmed !== '2') {
        input = '';
        trimmed = '';
        process.stdout.write('Invalid selection. Enter 1 or 2: ');
      }
    };

    process.stdin.on('data', handleInput);

    // Timeout after 60 seconds
    setTimeout(() => {
      if (!resolved && (!trimmed || (trimmed !== '1' && trimmed !== '2'))) {
        resolved = true;
        process.stdin.removeListener('data', handleInput);
        process.stdin.pause();
        console.error('\n✗ No selection made within 60 seconds. Test run aborted.');
        process.exit(1);
      }
    }, 60000);
  });
}

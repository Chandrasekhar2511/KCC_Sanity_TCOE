/**
 * Post-generation runner — Executes a generated test and prepares a healing prompt if it fails.
 *
 * Usage:
 *   npm run generate:run tests/smoke/cotc-3109-validate-all-mandatory-fields.spec.ts
 *   npm run generate:run                → runs all spec files modified today
 *
 * Flow:
 *   1. Runs the test with Playwright
 *   2. If PASS → prints success, done
 *   3. If FAIL → captures errors, generates a healing prompt file
 *   4. Prints instructions to invoke playwright-test-healer agent with the prompt
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { execSync } from 'node:child_process';

interface RunResult {
  file: string;
  passed: boolean;
  output: string;
  errors: string[];
}

/**
 * Runs a single test file and captures the result.
 */
function runTest(testFile: string): RunResult {
  const relativePath = path.relative(process.cwd(), path.resolve(process.cwd(), testFile));
  console.log(`\n▶️  Running: ${relativePath}`);
  console.log('─'.repeat(60));

  try {
    const output = execSync(
      `npx playwright test "${relativePath}" --reporter=list`,
      {
        cwd: process.cwd(),
        encoding: 'utf8',
        timeout: 120000,
        env: { ...process.env, FORCE_COLOR: '0' },
      }
    );
    console.log(output);
    return { file: relativePath, passed: true, output, errors: [] };
  } catch (err: any) {
    const output = err.stdout || '';
    const stderr = err.stderr || '';
    const fullOutput = output + '\n' + stderr;
    console.log(fullOutput);

    // Extract error lines
    const errors: string[] = [];
    const lines = fullOutput.split('\n');
    for (const line of lines) {
      if (/Error:|failed|timeout|locator\.|expect\(|waiting for/i.test(line) && line.trim().length > 5) {
        errors.push(line.trim());
      }
    }

    return { file: relativePath, passed: false, output: fullOutput, errors };
  }
}

/**
 * Generates a healing prompt file for the playwright-test-healer agent.
 */
function generateHealingPrompt(result: RunResult): string {
  const healDir = path.resolve(process.cwd(), 'specs', 'heal');
  if (!fs.existsSync(healDir)) {
    fs.mkdirSync(healDir, { recursive: true });
  }

  const testName = path.basename(result.file, '.spec.ts');
  const healFile = path.join(healDir, `${testName}.heal.md`);

  let content = `# Healing Request: ${result.file}\n\n`;
  content += `## Failed Test\n`;
  content += `- **File**: ${result.file}\n`;
  content += `- **Status**: FAILED\n\n`;

  content += `## Errors\n`;
  content += '```\n';
  for (const error of result.errors.slice(0, 20)) {
    content += `${error}\n`;
  }
  content += '```\n\n';

  content += `## Instructions\n`;
  content += `1. Run \`test_debug\` on \`${result.file}\` to reproduce the failure\n`;
  content += `2. Use \`browser_snapshot\` to see the real page state\n`;
  content += `3. Compare the snapshot accessibility tree with the selectors in:\n`;
  content += `   - The test file: \`${result.file}\`\n`;

  // Find the associated page object
  const testContent = fs.readFileSync(path.resolve(process.cwd(), result.file), 'utf8');
  const pageImportMatch = testContent.match(/from\s+['"]\.\.\/\.\.\/pages\/([^'"]+)['"]/);
  if (pageImportMatch) {
    content += `   - The page object: \`pages/${pageImportMatch[1]}\`\n`;
  }
  const flowImportMatch = testContent.match(/from\s+['"]\.\.\/\.\.\/flows\/([^'"]+)['"]/);
  if (flowImportMatch) {
    content += `   - The flow: \`flows/${flowImportMatch[1]}\`\n`;
  }

  content += `4. Fix selectors in the page object file (not in the test file)\n`;
  content += `5. Re-run the test to verify the fix\n`;
  content += `6. Repeat until the test passes\n`;

  fs.writeFileSync(healFile, content, 'utf8');
  return healFile;
}

/**
 * Prints results and next steps.
 */
function printResults(results: RunResult[]): void {
  console.log('\n' + '═'.repeat(60));
  console.log('📊 Run Results\n');

  const passed = results.filter((r) => r.passed);
  const failed = results.filter((r) => !r.passed);

  for (const r of passed) {
    console.log(`   ✅ PASS: ${r.file}`);
  }
  for (const r of failed) {
    console.log(`   ❌ FAIL: ${r.file}`);
  }

  console.log(`\n   ${passed.length}/${results.length} passed`);

  if (failed.length > 0) {
    console.log('\n' + '─'.repeat(60));
    console.log('🩺 Healing Required\n');
    console.log('   The following tests failed and need healing:');
    for (const r of failed) {
      const healFile = generateHealingPrompt(r);
      const relHealFile = path.relative(process.cwd(), healFile);
      console.log(`\n   ❌ ${r.file}`);
      console.log(`      Errors: ${r.errors.slice(0, 3).join(' | ')}`);
      console.log(`      Heal file: ${relHealFile}`);
    }

    console.log('\n   ─── Next Steps ───');
    console.log('   1. Open Copilot Chat (Ctrl+Shift+I)');
    console.log('   2. Select agent: playwright-test-healer');
    console.log(`   3. Prompt: "Debug and fix the failing test: ${failed[0].file}"`);
    console.log('   4. The healer agent will:');
    console.log('      → Run test_debug to reproduce the failure');
    console.log('      → Open browser and take snapshots');
    console.log('      → Fix selectors in the page object');
    console.log('      → Re-run until passing');
  }

  console.log('═'.repeat(60) + '\n');
}

// ─── Main ────────────────────────────────────────────────────────────────────

function main(): void {
  const args = process.argv.slice(2);
  let files: string[] = [];

  if (args.length > 0) {
    files = args.filter((a) => !a.startsWith('-'));
  } else {
    // Find test files modified today
    const testsDir = path.resolve(process.cwd(), 'tests');
    if (fs.existsSync(testsDir)) {
      const today = new Date().toISOString().split('T')[0];
      function findRecentSpecs(dir: string): string[] {
        const results: string[] = [];
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const entry of entries) {
          const fullPath = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            results.push(...findRecentSpecs(fullPath));
          } else if (entry.name.endsWith('.spec.ts')) {
            const stat = fs.statSync(fullPath);
            const modified = stat.mtime.toISOString().split('T')[0];
            if (modified === today) {
              results.push(path.relative(process.cwd(), fullPath));
            }
          }
        }
        return results;
      }
      files = findRecentSpecs(testsDir);
    }
  }

  if (files.length === 0) {
    console.log('No test files to run.');
    console.log('Usage: npm run generate:run <test-file.spec.ts>');
    console.log('       npm run generate:run   (runs tests modified today)');
    return;
  }

  console.log('🚀 AI Agent — Test Runner & Healer\n');
  console.log(`   Running ${files.length} test file(s)...\n`);

  const results = files.map(runTest);
  printResults(results);

  if (results.some((r) => !r.passed)) {
    process.exit(1);
  }
}

main();

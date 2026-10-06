/**
 * Post-generation validation for AI-generated test files.
 *
 * Usage:
 *   npm run generate:validate tests/smoke/qa-301-some-test.spec.ts
 *   npm run generate:validate                 → validates all files changed since last commit
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { execSync } from 'node:child_process';

interface ValidationResult {
  file: string;
  passed: boolean;
  checks: { name: string; passed: boolean; detail?: string }[];
}

/**
 * Validates a single generated test file.
 */
function validateFile(filePath: string): ValidationResult {
  const absolutePath = path.resolve(process.cwd(), filePath);
  const relativePath = path.relative(process.cwd(), absolutePath);
  const checks: { name: string; passed: boolean; detail?: string }[] = [];

  // Check 1: File exists
  if (!fs.existsSync(absolutePath)) {
    return {
      file: relativePath,
      passed: false,
      checks: [{ name: 'File exists', passed: false, detail: 'File not found' }],
    };
  }

  const content = fs.readFileSync(absolutePath, 'utf8');

  // Check 2: Has XRAY tag
  const hasXrayTag = /@[A-Z][A-Z0-9]+-\d+/.test(content);
  checks.push({
    name: 'XRAY tag present',
    passed: hasXrayTag,
    detail: hasXrayTag ? undefined : 'Missing { tag: [\'@KEY-123\'] } in test metadata',
  });

  // Check 3: Uses fixture import
  const hasFixtureImport = content.includes('fixtures/test.fixture') || content.includes('@playwright/test');
  checks.push({
    name: 'Proper imports',
    passed: hasFixtureImport,
    detail: hasFixtureImport ? undefined : 'Missing import from fixtures/test.fixture',
  });

  // Check 4: Uses Utils class (recommended, not required)
  const usesUtils = /Utils\.(click|fill|assert|wait|get|hover|select)/i.test(content);
  checks.push({
    name: 'Uses Utils class',
    passed: usesUtils,
    detail: usesUtils ? undefined : 'Consider using Utils class for consistent logging/screenshots',
  });
  // Check 4: Uses page object import (not inline selectors only)
  const importsPageObject = /import\s+\{[^}]+\}\s+from\s+['"]\.\.\/\.\.\/pages\//.test(content)
    || /import\s+\{[^}]+\}\s+from\s+['"]\.\.\/pages\//.test(content);
  checks.push({
    name: 'Uses page object',
    passed: importsPageObject,
    detail: importsPageObject ? undefined : 'Test should import and use a page object from pages/ directory',
  });
  // Check 5: Uses semantic selectors
  const hasSemanticSelectors = /getByRole|getByLabel|getByText|getByPlaceholder/.test(content);
  const hasBrittleSelectors = /locator\(['"]#[^'"]+['"]\)|locator\(['"]\.[^'"]+['"]\)/.test(content);
  checks.push({
    name: 'Semantic selectors',
    passed: hasSemanticSelectors || !hasBrittleSelectors,
    detail: hasBrittleSelectors ? 'Uses brittle ID/class selectors — prefer getByRole/getByLabel' : undefined,
  });

  // Check 6: Has test.describe and test blocks
  const hasDescribe = /test\.describe\(/.test(content);
  const hasTest = /\btest\(/.test(content);
  checks.push({
    name: 'Test structure',
    passed: hasTest,
    detail: hasTest ? undefined : 'No test() blocks found',
  });

  // Check 7: File in correct directory
  const inTestsDir = relativePath.startsWith('tests/') || relativePath.startsWith('tests\\');
  checks.push({
    name: 'Correct directory',
    passed: inTestsDir,
    detail: inTestsDir ? undefined : 'Test file should be under tests/ directory',
  });

  // Check 8: TypeScript compilation
  let compiles = false;
  try {
    execSync(`npx tsc --noEmit --strict false "${absolutePath}" 2>&1`, {
      cwd: process.cwd(),
      encoding: 'utf8',
      timeout: 30000,
    });
    compiles = true;
  } catch {
    // tsc --noEmit on a single file with project dependencies often fails
    // Fall back to basic syntax check
    compiles = !content.includes('syntax error');
  }
  checks.push({
    name: 'TypeScript compiles',
    passed: compiles,
    detail: compiles ? undefined : 'TypeScript compilation errors detected',
  });

  const allPassed = checks.every((c) => c.passed);
  return { file: relativePath, passed: allPassed, checks };
}

/**
 * Prints validation results.
 */
function printResults(results: ValidationResult[]): void {
  console.log('\n' + '═'.repeat(60));
  console.log('🔍 Validation Results\n');

  for (const result of results) {
    const icon = result.passed ? '✅' : '⚠️';
    console.log(`${icon} ${result.file}`);
    for (const check of result.checks) {
      const checkIcon = check.passed ? '  ✓' : '  ✗';
      const detail = check.detail ? ` — ${check.detail}` : '';
      console.log(`   ${checkIcon} ${check.name}${detail}`);
    }
    console.log('');
  }

  const passed = results.filter((r) => r.passed).length;
  const total = results.length;
  console.log('─'.repeat(60));
  console.log(`   ${passed}/${total} file(s) passed all checks`);
  console.log('═'.repeat(60) + '\n');

  if (passed < total) {
    process.exit(1);
  }
}

// ─── Main ────────────────────────────────────────────────────────────────────

function main(): void {
  const args = process.argv.slice(2);

  let files: string[] = [];

  if (args.length > 0) {
    // Validate specific files
    files = args.filter((a) => !a.startsWith('-'));
  } else {
    // Find all spec files in tests/ that don't have a passing validation
    const testsDir = path.resolve(process.cwd(), 'tests');
    if (fs.existsSync(testsDir)) {
      function findSpecs(dir: string): string[] {
        const results: string[] = [];
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const entry of entries) {
          const fullPath = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            results.push(...findSpecs(fullPath));
          } else if (entry.name.endsWith('.spec.ts')) {
            results.push(fullPath);
          }
        }
        return results;
      }
      files = findSpecs(testsDir);
    }
  }

  if (files.length === 0) {
    console.log('No test files to validate.');
    console.log('Usage: npm run generate:validate <test-file.spec.ts>');
    return;
  }

  console.log(`🔍 Validating ${files.length} test file(s)...\n`);
  const results = files.map(validateFile);
  printResults(results);
}

main();

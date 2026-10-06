/// <reference types="node" />
/**
 * Playwright Configuration
 * Configures test runner, browsers, environment detection, and reporting
 * This integrates the environment selector and manual auth flow
 */

import { defineConfig, devices } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.test' });
dotenv.config(); // also load .env if present (won't override .env.test values)

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Optional debug logs for troubleshooting (`ENABLE_DEBUG_LOGS=true`)
const enableDebugLogs = process.env.ENABLE_DEBUG_LOGS === 'true';
if (enableDebugLogs && !process.env.DEBUG) {
  process.env.DEBUG = 'pw:api';
}

// Dynamic base URL based on TARGET_ENV
const targetEnv = process.env.TARGET_ENV?.toLowerCase() || 'env1';
const baseURLs: Record<string, string> = {
  env1: 'https://pre-konecarecontract.kone.com/',
  env2: 'https://pre-konecarecontract2.kone.com/',
};
const includeSetupSpecs = process.env.PW_INCLUDE_SETUP === 'true';
const useStorageState = process.env.PW_USE_STORAGE_STATE === 'true';
const authStateFilePath = path.join(__dirname, 'test-results', '.auth', `${targetEnv}.json`);
const effectiveStorageState = useStorageState && !includeSetupSpecs ? authStateFilePath : undefined;

const selectedBaseURL = baseURLs[targetEnv] || baseURLs['env1'];
const configuredRetries = Number(process.env.PW_RETRIES ?? (process.env.CI ? 2 : 1));
const retries = Number.isFinite(configuredRetries) && configuredRetries >= 0
  ? configuredRetries
  : (process.env.CI ? 2 : 1);
const runHeadless = process.env.PW_HEADLESS === 'true';
const runCrossBrowser = process.env.PW_CROSS_BROWSER === 'true';
const runEnv2Integration = process.env.PW_ENV2_INTEGRATION === 'true';
const runEscalatorCodegen = process.env.PW_ESCALATOR_CODEGEN === 'true';
const chromiumChannel = process.env.PW_CHROMIUM_CHANNEL?.trim() || 'msedge';
const useBundledChromium = chromiumChannel.toLowerCase() === 'chromium';
const configuredWorkers = Number(process.env.PW_WORKERS ?? 1);
const workers = Number.isFinite(configuredWorkers) && configuredWorkers > 0
  ? Math.floor(configuredWorkers)
  : 1;
const {
  viewport: _chromiumViewport,
  deviceScaleFactor: _chromiumScale,
  isMobile: _chromiumMobile,
  hasTouch: _chromiumTouch,
  ...chromiumDesktop
} = devices['Desktop Chrome'];
const {
  viewport: _firefoxViewport,
  deviceScaleFactor: _firefoxScale,
  isMobile: _firefoxMobile,
  hasTouch: _firefoxTouch,
  ...firefoxDesktop
} = devices['Desktop Firefox'];
const {
  viewport: _webkitViewport,
  deviceScaleFactor: _webkitScale,
  isMobile: _webkitMobile,
  hasTouch: _webkitTouch,
  ...webkitDesktop
} = devices['Desktop Safari'];
const chromiumUse = useBundledChromium
  ? { ...chromiumDesktop, viewport: null }
  : { ...chromiumDesktop, viewport: null, channel: chromiumChannel };
const projects = runEscalatorCodegen
  ? [
      {
        name: 'salesforce-escalator-opportunity',
        testMatch: '**/sanity/salesforce.spec.ts',
        use: chromiumUse,
      },
      {
        name: 'kcc-escalator',
        testMatch: '**/sanity/kcc2.spec.ts',
        grep: /Escalator/,
        dependencies: ['salesforce-escalator-opportunity'],
        use: chromiumUse,
      },
    ]
  : runEnv2Integration
  ? [
      {
        name: 'salesforce-opportunity',
        testMatch: '**/sanity/salesforce.spec.ts',
        use: chromiumUse,
      },
      {
        name: 'kcc-integration',
        testMatch: '**/sanity/kcc2.spec.ts',
        grep: /Elevator/,
        dependencies: ['salesforce-opportunity'],
        use: chromiumUse,
      },
      {
        name: 'salesforce-escalator-opportunity',
        testMatch: '**/sanity/salesforce.spec.ts',
        dependencies: ['kcc-integration'],
        use: chromiumUse,
      },
      {
        name: 'kcc-escalator',
        testMatch: '**/sanity/kcc2.spec.ts',
        grep: /Escalator/,
        dependencies: ['salesforce-escalator-opportunity'],
        use: chromiumUse,
      },
    ]
  : runCrossBrowser
  ? [
      {
        name: 'chromium',
        use: chromiumUse,
      },
      {
        name: 'firefox',
        use: { ...firefoxDesktop, viewport: null },
      },
      {
        name: 'webkit',
        use: { ...webkitDesktop, viewport: null },
      },
    ]
  : [
      {
        name: 'chromium',
        use: chromiumUse,
      },
    ];

if (enableDebugLogs) {
  console.log('Debug logs enabled: DEBUG=pw:api');
}

// Environment-specific test directories (ENV1 and ENV2 are completely separate)
const testDirPath = path.join(__dirname, `e2e/specs/${targetEnv}`);

export default defineConfig({
  // Test directory - routes to env1 or env2 based on TARGET_ENV
  testDir: testDirPath,
  testMatch: '**/*.spec.ts',
  testIgnore: includeSetupSpecs ? [] : ['**/setup/**/*.spec.ts'],

  // Global configuration
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries,
  workers: process.env.CI ? 1 : workers,

  // Reporter configuration
  reporter: [
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['allure-playwright', {
      resultsDir: path.join(__dirname, '..', 'allure-results'),
      detail: true,
      suiteTitle: true,
      globalLabels: {
        epic: 'KONE Care Contract',
        layer: 'Frontend end-to-end testing',
        owner: 'KONE QA Team',
      },
      environmentInfo: {
        Environment: targetEnv.toUpperCase(),
        'Application URL': selectedBaseURL,
        Browser: runCrossBrowser ? 'Chromium, Firefox and WebKit' : chromiumChannel,
        'Execution mode': runHeadless ? 'Headless' : 'Visible browser',
        'Run location': process.env.CI ? 'CI pipeline' : 'Local workstation',
        'Node.js': process.version,
      },
      categories: [
        {
          name: 'Authentication or access issue',
          description: 'The user could not sign in, complete MFA, or access the requested page.',
          matchedStatuses: ['failed'],
          messageRegex: '.*(auth|login|sign[ -]?in|credential|MFA|TOTP|unauthori[sz]ed|forbidden|access denied).*',
        },
        {
          name: 'Integration or network issue',
          description: 'A dependent service, API, or network request did not respond as expected.',
          matchedStatuses: ['failed', 'broken'],
          messageRegex: '.*(API|response|request|network|ECONN|ERR_|HTTP [45][0-9]{2}|Salesforce|SAP).*',
        },
        {
          name: 'Test data or configuration issue',
          description: 'Required test data, environment configuration, or a prerequisite was unavailable.',
          matchedStatuses: ['failed', 'broken'],
          messageRegex: '.*(test data|environment|configuration|config|prerequisite|No Salesforce opportunity|missing|required).*',
        },
        {
          name: 'Page or control unavailable',
          description: 'The expected page content or control was not available to the user.',
          matchedStatuses: ['failed'],
          messageRegex: '.*(element\\(s\\) not found|strict mode violation|toBeVisible|toBeHidden|Locator:).*',
        },
        {
          name: 'Timeout or performance issue',
          description: 'The workflow did not complete within its agreed waiting period.',
          matchedStatuses: ['failed', 'broken'],
          messageRegex: '.*(Timeout|timed out|timeout exceeded).*',
        },
        {
          name: 'Business outcome differs from expectation',
          description: 'The interaction completed, but the observed business outcome differed from the expected result.',
          matchedStatuses: ['failed'],
          messageRegex: '.*expect\\(.*\\).*',
        },
        {
          name: 'Test automation issue',
          description: 'The automation could not complete the scenario. QA should inspect the technical details.',
          matchedStatuses: ['broken'],
        },
      ],
    }],
    ['json', { outputFile: 'test-results/results.json' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
    ['list'],
  ],

  // Timeout configuration
  timeout: 30 * 1000, // 30 seconds per test
  expect: {
    timeout: 5 * 1000, // 5 seconds for assertions
  },

  // Use configuration
  use: {
    baseURL: selectedBaseURL,
    headless: runHeadless,
    viewport: null,
    storageState: effectiveStorageState,
    launchOptions: {
      args: ['--start-maximized'],
    },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  // Web server configuration (if needed locally)
  // webServer: {
  //   command: 'npm run start',
  //   url: 'http://localhost:3000',
  //   reuseExistingServer: !process.env.CI,
  // },

  // Browser configurations
  projects,

  // Global setup/teardown
  globalSetup: path.join(__dirname, 'e2e/global-setup.ts'),
  globalTeardown: path.join(__dirname, 'e2e/global-teardown.ts'),
});

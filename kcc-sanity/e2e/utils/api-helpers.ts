/**
 * API Helpers
 * Utilities for API request/response handling and mocking
 */

import { Page, Response } from '@playwright/test';

/**
 * Mock API endpoint to return success response
 * @param page Playwright page
 * @param urlPattern URL pattern to intercept
 * @param responseData Response data to return
 */
export async function mockApiSuccess(
  page: Page,
  urlPattern: string | RegExp,
  responseData: Record<string, any>
): Promise<void> {
  await page.route(urlPattern, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(responseData),
    });
  });
}

/**
 * Mock API endpoint to return error response
 * @param page Playwright page
 * @param urlPattern URL pattern to intercept
 * @param statusCode HTTP status code
 * @param errorMessage Error message
 */
export async function mockApiError(
  page: Page,
  urlPattern: string | RegExp,
  statusCode: number = 500,
  errorMessage: string = 'Internal Server Error'
): Promise<void> {
  await page.route(urlPattern, async (route) => {
    await route.fulfill({
      status: statusCode,
      contentType: 'application/json',
      body: JSON.stringify({ error: errorMessage }),
    });
  });
}

/**
 * Wait for API response with status validation
 * @param page Playwright page
 * @param urlPattern URL pattern to match
 * @param expectedStatus Expected HTTP status
 * @param timeout Timeout in ms
 * @returns Response object
 */
export async function waitForApiResponse(
  page: Page,
  urlPattern: string | RegExp,
  expectedStatus: number = 200,
  timeout: number = 10000
): Promise<Response> {
  return await page.waitForResponse(
    (response) => {
      const urlMatch = typeof urlPattern === 'string'
        ? response.url().includes(urlPattern)
        : urlPattern.test(response.url());

      return urlMatch && response.status() === expectedStatus;
    },
    { timeout }
  );
}

/**
 * Get API response body as JSON
 * @param response Response object
 * @returns Parsed JSON response
 */
export async function getResponseJson(response: Response): Promise<Record<string, any>> {
  return await response.json();
}

/**
 * Intercept and log all API requests
 * Useful for debugging
 * @param page Playwright page
 */
export function enableApiLogging(page: Page): void {
  page.on('request', (request) => {
    console.log('→ Request:', request.method(), request.url());
  });

  page.on('response', (response) => {
    console.log('← Response:', response.status(), response.url());
  });

  page.on('requestfailed', (request) => {
    console.log('✗ Request Failed:', request.url(), request.failure()?.errorText);
  });
}

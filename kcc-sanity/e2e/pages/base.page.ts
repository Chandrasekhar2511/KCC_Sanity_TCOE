/**
 * Base Page Object
 * Provides common methods for all page objects to inherit
 * Abstracts away Playwright details from test implementations
 */

import { Page, Locator, expect } from '@playwright/test';

export class BasePage {
  constructor(protected page: Page) {}

  /**
   * Navigate to a path on the current environment
   * @param path Path to navigate to (relative to baseURL)
   */
  async goto(path: string = '/') {
    await this.page.goto(path, { waitUntil: 'networkidle' });
  }

  /**
   * Wait for element to be visible
   * @param selector CSS or XPath selector
   * @param timeout Maximum wait time in ms
   */
  async waitForElement(selector: string, timeout = 5000) {
    await this.page.waitForSelector(selector, { timeout, state: 'visible' });
  }

  /**
   * Click an element (waits for visibility first)
   * @param selector CSS or XPath selector
   */
  async click(selector: string) {
    await this.page.click(selector);
  }

  /**
   * Fill input field with text (waits for element first)
   * @param selector CSS or XPath selector
   * @param text Text to enter
   */
  async fill(selector: string, text: string) {
    await this.page.fill(selector, text);
  }

  /**
   * Get text content of an element
   * @param selector CSS or XPath selector
   * @returns Text content
   */
  async getText(selector: string): Promise<string> {
    const text = await this.page.textContent(selector);
    return text?.trim() || '';
  }

  /**
   * Get value of an input field
   * @param selector CSS or XPath selector
   * @returns Input value
   */
  async getValue(selector: string): Promise<string> {
    return await this.page.inputValue(selector);
  }

  /**
   * Check if element is visible
   * @param selector CSS or XPath selector
   * @returns True if element is visible
   */
  async isElementVisible(selector: string): Promise<boolean> {
    try {
      await this.page.waitForSelector(selector, { timeout: 2000, state: 'visible' });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Wait for API response matching pattern
   * @param urlPattern URL pattern to match
   * @param timeout Maximum wait time in ms
   * @returns Response object
   */
  async waitForAPIResponse(urlPattern: string | RegExp, timeout = 10000) {
    return await this.page.waitForResponse(
      (response) => {
        const url = response.url();
        if (typeof urlPattern === 'string') {
          return url.includes(urlPattern);
        } else {
          return urlPattern.test(url);
        }
      },
      { timeout }
    );
  }

  /**
   * Get all console errors from the page
   * @returns Array of error messages
   */
  getConsoleErrors(): string[] {
    const errors: string[] = [];

    this.page.on('console', (message) => {
      if (message.type() === 'error') {
        errors.push(message.text());
      }
    });

    return errors;
  }

  /**
   * Listen for console errors and fail test if any occur
   * Useful for smoke tests that verify no JS errors
   */
  setupConsoleErrorListener(): void {
    const errors: string[] = [];

    this.page.on('console', (message) => {
      if (message.type() === 'error') {
        errors.push(`[Console Error] ${message.text()}`);
      }
    });

    this.page.on('pageerror', (error) => {
      errors.push(`[Page Error] ${error.message}`);
    });

    // Store errors in page context for later assertion
    (this.page as any).__consoleErrors = errors;
  }

  /**
   * Assert no console errors occurred
   * Must be called after setupConsoleErrorListener
   */
  async assertNoConsoleErrors(): Promise<void> {
    const errors = (this.page as any).__consoleErrors || [];
    expect(errors).toEqual([]);
  }

  /**
   * Scroll to element
   * @param selector CSS or XPath selector
   */
  async scrollToElement(selector: string) {
    await this.page.locator(selector).scrollIntoViewIfNeeded();
  }

  /**
   * Select dropdown option by value
   * @param selector CSS or XPath selector
   * @param value Value to select
   */
  async selectOption(selector: string, value: string) {
    await this.page.selectOption(selector, value);
  }

  /**
   * Press keyboard key
   * @param key Key name (Enter, Escape, etc.)
   */
  async pressKey(key: string) {
    await this.page.keyboard.press(key);
  }

  /**
   * Take screenshot (useful for debugging)
   * @param filename Screenshot filename
   */
  async takeScreenshot(filename: string = 'screenshot.png') {
    await this.page.screenshot({ path: `test-results/${filename}` });
  }

  /**
   * Get page title
   * @returns Page title
   */
  async getPageTitle(): Promise<string> {
    return await this.page.title();
  }

  /**
   * Get current URL
   * @returns Current URL
   */
  async getCurrentUrl(): Promise<string> {
    return this.page.url();
  }
}

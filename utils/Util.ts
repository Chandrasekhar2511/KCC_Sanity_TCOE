import { Locator, Page, expect } from '@playwright/test';
import { allure } from 'allure-playwright';

type FillOptions = {
  sensitive?: boolean;
  maskedValue?: string;
};

export class Utils {

  private static failWithMessage(message: string, error: unknown): never {
    const reason = error instanceof Error ? error.message : String(error);
    const customMessage = `${message}. Root cause: ${reason}`;
    expect(false, customMessage).toBeTruthy();
    throw new Error(customMessage);
  }

  private static async attachScreenshot(page: Page, name: string): Promise<void> {
    try {
      const screenshot = await page.screenshot({ fullPage: true });
      await allure.attachment(name, screenshot, 'image/png');
    } catch {
      // Screenshot capture failed silently — do not block test failure reporting
    }
  }

  private static async runStep(stepName: string, action: () => Promise<void>): Promise<void> {
    await allure.step(stepName, action);
  }

  private static async runStepWithResult<T>(stepName: string, action: () => Promise<T>): Promise<T> {
    let result!: T;
    await allure.step(stepName, async () => {
      result = await action();
    });
    return result;
  }

  // ─── Actions ──────────────────────────────────────────────────────────────

  static async navigateTo(page: Page, url: string): Promise<void> {
    try {
      await page.goto(url);
      await this.runStep(`Navigated to "${url}"`, async () => {});
    } catch (error) {
      await this.attachScreenshot(page, `Failed to navigate to ${url}`);
      this.failWithMessage(`Failed to navigate to "${url}"`, error);
    }
  }

  static async click(locator: Locator, elementName: string): Promise<void> {
    try {
      await locator.click();
      await this.runStep(`${elementName} is clicked`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Failed to click ${elementName}`);
      this.failWithMessage(`Failed to click ${elementName}`, error);
    }
  }

  static async doubleClick(locator: Locator, elementName: string): Promise<void> {
    try {
      await locator.dblclick();
      await this.runStep(`${elementName} is double clicked`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Failed to double click ${elementName}`);
      this.failWithMessage(`Failed to double click ${elementName}`, error);
    }
  }

  static async fill(
    locator: Locator,
    value: string,
    elementName: string,
    options: FillOptions = {}
  ): Promise<void> {
    try {
      await locator.clear();
      await locator.fill(value);
      const valueForLog = options.sensitive ? (options.maskedValue ?? '***') : value;
      await this.runStep(`The value "${valueForLog}" has been set in ${elementName}`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Failed to fill ${elementName}`);
      this.failWithMessage(`Failed to set value in ${elementName}`, error);
    }
  }

  static async selectOption(locator: Locator, value: string, elementName: string): Promise<void> {
    try {
      await locator.selectOption(value);
      await this.runStep(`Option "${value}" selected in ${elementName}`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Failed to select option in ${elementName}`);
      this.failWithMessage(`Failed to select option in ${elementName}`, error);
    }
  }

  static async check(locator: Locator, elementName: string): Promise<void> {
    try {
      await locator.check();
      await this.runStep(`${elementName} is checked`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Failed to check ${elementName}`);
      this.failWithMessage(`Failed to check ${elementName}`, error);
    }
  }

  static async uncheck(locator: Locator, elementName: string): Promise<void> {
    try {
      await locator.uncheck();
      await this.runStep(`${elementName} is unchecked`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Failed to uncheck ${elementName}`);
      this.failWithMessage(`Failed to uncheck ${elementName}`, error);
    }
  }

  static async hover(locator: Locator, elementName: string): Promise<void> {
    try {
      await locator.hover();
      await this.runStep(`Hovered over ${elementName}`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Failed to hover over ${elementName}`);
      this.failWithMessage(`Failed to hover over ${elementName}`, error);
    }
  }

  static async pressKey(locator: Locator, key: string, elementName: string): Promise<void> {
    try {
      await locator.press(key);
      await this.runStep(`Pressed "${key}" on ${elementName}`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Failed to press key on ${elementName}`);
      this.failWithMessage(`Failed to press "${key}" on ${elementName}`, error);
    }
  }

  static async scrollIntoView(locator: Locator, elementName: string): Promise<void> {
    try {
      await locator.scrollIntoViewIfNeeded();
      await this.runStep(`Scrolled to ${elementName}`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Failed to scroll to ${elementName}`);
      this.failWithMessage(`Failed to scroll to ${elementName}`, error);
    }
  }

  static async uploadFile(locator: Locator, filePath: string, elementName: string): Promise<void> {
    try {
      await locator.setInputFiles(filePath);
      await this.runStep(`File "${filePath}" uploaded via ${elementName}`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Failed to upload file via ${elementName}`);
      this.failWithMessage(`Failed to upload file via ${elementName}`, error);
    }
  }

  // ─── Getters ──────────────────────────────────────────────────────────────

  static async getText(locator: Locator, elementName: string): Promise<string> {
    try {
      return this.runStepWithResult(`Get text from ${elementName}`, async () => {
        const text = await locator.textContent();
        return text?.trim() ?? '';
      });
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Failed to get text from ${elementName}`);
      this.failWithMessage(`Failed to get text from ${elementName}`, error);
    }
  }

  static async getInputValue(locator: Locator, elementName: string): Promise<string> {
    try {
      return this.runStepWithResult(`Get input value from ${elementName}`, async () => {
        return locator.inputValue();
      });
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Failed to get input value from ${elementName}`);
      this.failWithMessage(`Failed to get input value from ${elementName}`, error);
    }
  }

  static async getAttribute(locator: Locator, attributeName: string, elementName: string): Promise<string> {
    try {
      return this.runStepWithResult(`Get attribute "${attributeName}" from ${elementName}`, async () => {
        const attributeValue = await locator.getAttribute(attributeName);
        return attributeValue ?? '';
      });
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Failed to get attribute ${attributeName} from ${elementName}`);
      this.failWithMessage(`Failed to get attribute ${attributeName} from ${elementName}`, error);
    }
  }

  static async isVisible(locator: Locator): Promise<boolean> {
    return locator.isVisible();
  }

  static async isEnabled(locator: Locator): Promise<boolean> {
    return locator.isEnabled();
  }

  static async isChecked(locator: Locator): Promise<boolean> {
    return locator.isChecked();
  }

  // ─── Waits ────────────────────────────────────────────────────────────────

  static async waitForVisible(locator: Locator, elementName: string, timeout = 30000): Promise<void> {
    try {
      await locator.waitFor({ state: 'visible', timeout });
      await this.runStep(`Waited for ${elementName} to be visible`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `${elementName} did not become visible`);
      this.failWithMessage(`Timed out waiting for ${elementName} to be visible`, error);
    }
  }

  static async waitForHidden(locator: Locator, elementName: string, timeout = 30000): Promise<void> {
    try {
      await locator.waitFor({ state: 'hidden', timeout });
      await this.runStep(`Waited for ${elementName} to be hidden`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `${elementName} did not become hidden`);
      this.failWithMessage(`Timed out waiting for ${elementName} to be hidden`, error);
    }
  }

  static async waitForInvisible(locator: Locator, elementName: string, timeout = 30000): Promise<void> {
    try {
      await expect(locator).not.toBeVisible({ timeout });
      await this.runStep(`Waited for ${elementName} to be invisible`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `${elementName} is still visible`);
      this.failWithMessage(`Timed out waiting for ${elementName} to be invisible`, error);
    }
  }

  static async waitForURL(page: Page, urlPattern: string | RegExp, timeout = 30000): Promise<void> {
    try {
      await page.waitForURL(urlPattern, { timeout });
      await this.runStep(`URL matched "${urlPattern}"`, async () => {});
    } catch (error) {
      await this.attachScreenshot(page, `URL did not match expected pattern`);
      this.failWithMessage(`Timed out waiting for URL to match "${urlPattern}"`, error);
    }
  }

  // ─── Assertions ───────────────────────────────────────────────────────────

  static async assertVisible(locator: Locator, elementName: string): Promise<void> {
    try {
      await expect(locator).toBeVisible();
      await this.runStep(`${elementName} is visible`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Visibility assertion failed for ${elementName}`);
      this.failWithMessage(`Visibility assertion failed for ${elementName}`, error);
    }
  }

  static async assertNotVisible(locator: Locator, elementName: string): Promise<void> {
    try {
      await expect(locator).toBeHidden();
      await this.runStep(`${elementName} is not visible`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Not-visible assertion failed for ${elementName}`);
      this.failWithMessage(`Expected ${elementName} to be hidden but it is visible`, error);
    }
  }

  static async assertContainsText(locator: Locator, expectedText: string, elementName: string): Promise<void> {
    try {
      await expect(locator).toContainText(expectedText);
      await this.runStep(`${elementName} contains text "${expectedText}"`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Text assertion failed for ${elementName}`);
      this.failWithMessage(`Text assertion failed for ${elementName}`, error);
    }
  }

  static async assertEqualText(locator: Locator, expectedText: string, elementName: string): Promise<void> {
    try {
      await expect(locator).toHaveText(expectedText);
      await this.runStep(`${elementName} text equals "${expectedText}"`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Text equality assertion failed for ${elementName}`);
      this.failWithMessage(`Expected ${elementName} to have text "${expectedText}"`, error);
    }
  }

  static async assertInputValue(locator: Locator, expectedValue: string, elementName: string): Promise<void> {
    try {
      await expect(locator).toHaveValue(expectedValue);
      await this.runStep(`${elementName} has value "${expectedValue}"`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Input value assertion failed for ${elementName}`);
      this.failWithMessage(`Expected ${elementName} to have value "${expectedValue}"`, error);
    }
  }

  static async assertEnabled(locator: Locator, elementName: string): Promise<void> {
    try {
      await expect(locator).toBeEnabled();
      await this.runStep(`${elementName} is enabled`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Enabled assertion failed for ${elementName}`);
      this.failWithMessage(`Expected ${elementName} to be enabled`, error);
    }
  }

  static async assertDisabled(locator: Locator, elementName: string): Promise<void> {
    try {
      await expect(locator).toBeDisabled();
      await this.runStep(`${elementName} is disabled`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Disabled assertion failed for ${elementName}`);
      this.failWithMessage(`Expected ${elementName} to be disabled`, error);
    }
  }

  static async assertChecked(locator: Locator, elementName: string): Promise<void> {
    try {
      await expect(locator).toBeChecked();
      await this.runStep(`${elementName} is checked`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Checked assertion failed for ${elementName}`);
      this.failWithMessage(`Expected ${elementName} to be checked`, error);
    }
  }

  static async assertCount(locator: Locator, count: number, elementName: string): Promise<void> {
    try {
      await expect(locator).toHaveCount(count);
      await this.runStep(`${elementName} count is ${count}`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Count assertion failed for ${elementName}`);
      this.failWithMessage(`Expected ${elementName} to have count ${count}`, error);
    }
  }

  static async assertAttribute(locator: Locator, attributeName: string, expectedValue: string, elementName: string): Promise<void> {
    try {
      await expect(locator).toHaveAttribute(attributeName, expectedValue);
      await this.runStep(`${elementName} has attribute "${attributeName}" = "${expectedValue}"`, async () => {});
    } catch (error) {
      await this.attachScreenshot(locator.page(), `Attribute assertion failed for ${elementName}`);
      this.failWithMessage(`Expected ${elementName} to have attribute "${attributeName}" = "${expectedValue}"`, error);
    }
  }

  static async assertURL(page: Page, expectedURL: string | RegExp): Promise<void> {
    try {
      await expect(page).toHaveURL(expectedURL);
      await this.runStep(`Page URL matches "${expectedURL}"`, async () => {});
    } catch (error) {
      await this.attachScreenshot(page, `URL assertion failed`);
      this.failWithMessage(`URL assertion failed. Expected "${expectedURL}"`, error);
    }
  }

  static async assertTitle(page: Page, expectedTitle: string | RegExp): Promise<void> {
    try {
      await expect(page).toHaveTitle(expectedTitle);
      await this.runStep(`Page title matches "${expectedTitle}"`, async () => {});
    } catch (error) {
      await this.attachScreenshot(page, `Title assertion failed`);
      this.failWithMessage(`Title assertion failed. Expected "${expectedTitle}"`, error);
    }
  }

}

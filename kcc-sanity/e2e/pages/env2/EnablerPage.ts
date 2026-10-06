import { Locator, Page } from '@playwright/test';

export interface EnablerOpportunityDetails {
  opportunityName: string;
  opportunityNumber: string;
  tenderNumber: string;
}

export class EnablerPage {
  constructor(private readonly page: Page) {}

  async waitUntilReady(): Promise<void> {
    await this.page.waitForLoadState('domcontentloaded');
    await this.labelFor('Opportunity Name').waitFor({ state: 'visible', timeout: 60_000 });
  }

  async getOpportunityDetails(): Promise<EnablerOpportunityDetails> {
    return {
      opportunityName: await this.valueFor('Opportunity Name'),
      opportunityNumber: await this.valueFor('Opportunity Number'),
      tenderNumber: await this.valueFor('Tender Number'),
    };
  }

  private labelFor(label: string): Locator {
    return this.page.getByText(new RegExp(`^${escapeRegExp(label)}\\s*:?`, 'i')).first();
  }

  private async valueFor(label: string): Promise<string> {
    const labelLocator = this.labelFor(label);
    await labelLocator.waitFor({ state: 'visible', timeout: 30_000 });

    const labelText = (await labelLocator.innerText()).trim();
    const inlineValue = labelText
      .replace(new RegExp(`^${escapeRegExp(label)}\\s*:?\\s*`, 'i'), '')
      .trim();
    if (inlineValue) {
      return inlineValue;
    }

    const sibling = labelLocator.locator('xpath=following-sibling::*[1]');
    if (await sibling.isVisible()) {
      const siblingValue = (await sibling.innerText()).trim();
      if (siblingValue) {
        return siblingValue;
      }
    }

    const parentText = (await labelLocator.locator('xpath=..').innerText()).trim();
    const parentValue = parentText.replace(labelText, '').trim();
    if (parentValue) {
      return parentValue;
    }

    throw new Error(`No value was found for Enabler field '${label}'.`);
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
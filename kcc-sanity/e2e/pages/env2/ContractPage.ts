import { Download, Locator, Page, Response } from '@playwright/test';

export interface ContractSubmissionResult {
  status: string;
  contractNumber: string;
  sentAt: string;
}

export class ContractPage {
  readonly contractTab: Locator;
  readonly createEquipmentsButton: Locator;
  readonly equipmentCreatedMessage: Locator;
  readonly closeButton: Locator;
  readonly openEnablerButton: Locator;
  readonly sapSystemCombobox: Locator;
  readonly getSapXmlButton: Locator;
  readonly sendButton: Locator;
  readonly sendingProgress: Locator;
  readonly contractSentMessage: Locator;

  constructor(private readonly page: Page) {
    this.contractTab = page.getByText('Contract', { exact: true });
    this.createEquipmentsButton = page.getByRole('button', { name: 'Create Equipments' });
    this.equipmentCreatedMessage = page.getByText(/^New Kone Equipment number \(1/i);
    this.closeButton = page.getByRole('button', { name: 'Close' });
    this.openEnablerButton = page.getByRole('button', { name: 'Open enabler' });
    this.sapSystemCombobox = page.locator('#sap-system');
    this.getSapXmlButton = page.locator('#get-sap-xml-btn');
    this.sendButton = page.getByRole('button', { name: 'Send', exact: true });
    this.sendingProgress = page.getByText(/Sending contract to SAP/i).first();
    this.contractSentMessage = page.getByText('Contract sent', { exact: true });
  }

  async open(): Promise<void> {
    await this.contractTab.waitFor({ state: 'visible', timeout: 30_000 });
    await this.contractTab.click();
    await this.createEquipmentsButton.waitFor({ state: 'visible', timeout: 30_000 });
  }

  async createEquipment(): Promise<string> {
    const backendResponses: string[] = [];
    const captureBackendResponse = (response: Response): void => {
      const responseUrl = new URL(response.url());
      if (
        responseUrl.pathname.startsWith('/api/backend/') &&
        backendResponses.length < 20
      ) {
        backendResponses.push(
          `${response.request().method()} ${responseUrl.pathname} ` +
            `${response.status()} ${response.statusText()}`
        );
      }
    };
    this.page.on('response', captureBackendResponse);

    try {
      await this.createEquipmentsButton.click();
      await this.equipmentCreatedMessage.waitFor({ state: 'visible', timeout: 120_000 });
      const message = (await this.equipmentCreatedMessage.innerText()).trim();
      await this.closeButton.click();
      return message;
    } catch (error) {
      const applicationFeedback = await this.page
        .locator('[role="alert"]:visible, [role="dialog"]:visible, [class*="toast"]:visible')
        .allInnerTexts()
        .catch(() => []);
      const originalMessage = error instanceof Error ? error.message : String(error);
      const feedback = applicationFeedback.map((message) => message.trim()).filter(Boolean);

      throw new Error([
        'Equipment creation did not reach the expected success state.',
        feedback.length > 0
          ? `Application feedback: ${feedback.join(' | ')}`
          : 'Application feedback: none visible',
        backendResponses.length > 0
          ? `Backend responses: ${backendResponses.join(' | ')}`
          : 'Backend responses: none captured',
        `Original error: ${originalMessage}`,
      ].join('\n'));
    } finally {
      this.page.off('response', captureBackendResponse);
    }
  }

  async openEnabler(): Promise<Page> {
    const [enablerPage] = await Promise.all([
      this.page.waitForEvent('popup', { timeout: 60_000 }),
      this.openEnablerButton.click(),
    ]);
    return enablerPage;
  }

  async selectSapSystem(systemName: string): Promise<void> {
    await this.sapSystemCombobox.click();
    const systemOption = this.page.getByText(systemName, { exact: true });
    await systemOption.waitFor({ state: 'visible', timeout: 15_000 });
    await systemOption.click();
  }

  async downloadSapXml(): Promise<Download> {
    const [download] = await Promise.all([
      this.page.waitForEvent('download', { timeout: 60_000 }),
      this.getSapXmlButton.click(),
    ]);
    return download;
  }

  async sendContract(): Promise<ContractSubmissionResult> {
    await this.sendButton.click();
    await this.sendingProgress.waitFor({ state: 'visible', timeout: 30_000 }).catch(() => undefined);
    await this.contractSentMessage.waitFor({ state: 'visible', timeout: 180_000 });
    return this.readSubmissionResult();
  }

  private async readSubmissionResult(): Promise<ContractSubmissionResult> {
    const resultText = await this.contractSentMessage.evaluate((element) => {
      let container = element.parentElement;
      while (container?.parentElement) {
        const lines = (container.innerText || '')
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean);
        if (lines.length >= 3) {
          return lines.join('\n');
        }
        container = container.parentElement;
      }
      return element.textContent ?? '';
    });
    const lines = resultText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const contractNumber = lines.find((line) => /^\d{6,}$/.test(line));
    const sentAt = lines.find((line) => /^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),/i.test(line));

    if (!contractNumber || !sentAt) {
      throw new Error(`Could not parse contract number and sent date from: ${resultText}`);
    }

    return {
      status: 'Contract sent',
      contractNumber,
      sentAt,
    };
  }
}
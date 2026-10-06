/**
 * API Mocking Fixture
 * Provides reusable API mock setups for common error scenarios
 * Allows testing error handling without hitting real endpoints
 */

import { Page } from '@playwright/test';

/**
 * Mock configuration
 */
export interface MockConfig {
  urlPattern: string | RegExp;
  statusCode: number;
  responseData?: Record<string, any>;
  delay?: number; // milliseconds
}

/**
 * Predefined mock scenarios
 */
export const MockScenarios = {
  // SAP Integration Mocks
  sapOrderSuccess: {
    urlPattern: '/api/sap/orders',
    statusCode: 201,
    responseData: {
      status: 'success',
      orderId: 'SAP-ORD-12345',
      message: 'Order successfully created in SAP',
    },
  },

  sapOrderError: {
    urlPattern: '/api/sap/orders',
    statusCode: 500,
    responseData: {
      status: 'error',
      code: 'SAP_ERROR',
      message: 'SAP system unavailable',
    },
  },

  sapOrderTimeout: {
    urlPattern: '/api/sap/orders',
    statusCode: 504,
    responseData: {
      status: 'timeout',
      message: 'Request to SAP timed out',
    },
    delay: 15000,
  },

  sapAuthError: {
    urlPattern: '/api/sap/orders',
    statusCode: 401,
    responseData: {
      status: 'error',
      code: 'AUTH_FAILED',
      message: 'SAP authentication failed',
    },
  },

  // CRM Integration Mocks
  crmContractSuccess: {
    urlPattern: '/api/crm/contracts',
    statusCode: 201,
    responseData: {
      status: 'success',
      contractId: 'CRM-CON-67890',
      message: 'Contract successfully created in CRM',
    },
  },

  crmContractError: {
    urlPattern: '/api/crm/contracts',
    statusCode: 500,
    responseData: {
      status: 'error',
      code: 'CRM_ERROR',
      message: 'CRM system unavailable',
    },
  },

  crmValidationError: {
    urlPattern: '/api/crm/contracts',
    statusCode: 400,
    responseData: {
      status: 'error',
      code: 'VALIDATION_FAILED',
      message: 'Contract validation failed',
      details: {
        field: 'customerId',
        error: 'Customer not found in CRM',
      },
    },
  },

  // Backend API Mocks
  backendApiSuccess: {
    urlPattern: '/api/backend',
    statusCode: 200,
    responseData: {
      status: 'success',
      data: {},
    },
  },

  backendApiError: {
    urlPattern: '/api/backend',
    statusCode: 500,
    responseData: {
      status: 'error',
      message: 'Backend service error',
    },
  },

  backendRateLimit: {
    urlPattern: '/api/backend',
    statusCode: 429,
    responseData: {
      status: 'error',
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests. Please try again later.',
      retryAfter: 60,
    },
  },

  // Network Errors
  networkTimeout: {
    urlPattern: /.*/,
    statusCode: 504,
    responseData: {
      error: 'Gateway Timeout',
    },
    delay: 15000,
  },

  badGateway: {
    urlPattern: /.*/,
    statusCode: 502,
    responseData: {
      error: 'Bad Gateway',
    },
  },
};

/**
 * Setup API mock for a specific endpoint
 * @param page Playwright page
 * @param config Mock configuration
 */
export async function setupApiMock(page: Page, config: MockConfig): Promise<void> {
  await page.route(config.urlPattern, async (route) => {
    // Optional delay to simulate slow response
    if (config.delay) {
      await new Promise((resolve) => setTimeout(resolve, config.delay));
    }

    await route.fulfill({
      status: config.statusCode,
      contentType: 'application/json',
      body: JSON.stringify(config.responseData || {}),
    });
  });
}

/**
 * Setup multiple API mocks
 * @param page Playwright page
 * @param configs Array of mock configurations
 */
export async function setupApiMocks(page: Page, configs: MockConfig[]): Promise<void> {
  for (const config of configs) {
    await setupApiMock(page, config);
  }
}

/**
 * Setup predefined mock scenario
 * @param page Playwright page
 * @param scenario Mock scenario from MockScenarios
 */
export async function setupMockScenario(
  page: Page,
  scenario: MockConfig
): Promise<void> {
  await setupApiMock(page, scenario);
}

/**
 * Disable all API mocks
 * @param page Playwright page
 */
export async function disableApiMocks(page: Page): Promise<void> {
  await page.unroute('**/*');
}

/**
 * Intercept and capture API requests/responses for assertion
 * @param page Playwright page
 * @param urlPattern URL pattern to match
 * @returns Array of captured requests
 */
export function setupRequestCapture(
  page: Page,
  urlPattern: string | RegExp
): { requests: any[]; responses: any[] } {
  const requests: any[] = [];
  const responses: any[] = [];

  page.on('request', (request) => {
    const url = request.url();
    const matches = typeof urlPattern === 'string' 
      ? url.includes(urlPattern) 
      : urlPattern.test(url);

    if (matches) {
      requests.push({
        url: request.url(),
        method: request.method(),
        headers: request.headers(),
        postData: request.postData(),
        timestamp: new Date().toISOString(),
      });
    }
  });

  page.on('response', (response) => {
    const url = response.url();
    const matches = typeof urlPattern === 'string' 
      ? url.includes(urlPattern) 
      : urlPattern.test(url);

    if (matches) {
      responses.push({
        url: response.url(),
        status: response.status(),
        headers: response.headers(),
        timestamp: new Date().toISOString(),
      });
    }
  });

  return { requests, responses };
}

/**
 * API Mocking Fixture
 * Provides convenient methods for setting up mocks
 */
export class ApiMockingFixture {
  private mocks: Set<string | RegExp> = new Set();

  constructor(private page: Page) {}

  async setupMock(config: MockConfig): Promise<void> {
    await setupApiMock(this.page, config);
    this.mocks.add(config.urlPattern);
  }

  async setupScenario(scenario: MockConfig): Promise<void> {
    await setupMockScenario(this.page, scenario);
    this.mocks.add(scenario.urlPattern);
  }

  async setupSapOrderError(): Promise<void> {
    await this.setupScenario(MockScenarios.sapOrderError);
  }

  async setupCrmContractError(): Promise<void> {
    await this.setupScenario(MockScenarios.crmContractError);
  }

  async setupNetworkTimeout(): Promise<void> {
    await this.setupScenario(MockScenarios.networkTimeout);
  }

  async disableAll(): Promise<void> {
    await disableApiMocks(this.page);
    this.mocks.clear();
  }

  setupRequestCapture(urlPattern: string | RegExp) {
    return setupRequestCapture(this.page, urlPattern);
  }
}

export function createApiMockingFixture(page: Page): ApiMockingFixture {
  return new ApiMockingFixture(page);
}

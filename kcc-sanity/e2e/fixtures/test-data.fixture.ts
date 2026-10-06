/**
 * Test Data Fixture
 * Provides setup and teardown for test data
 * Handles initialization and cleanup of test datasets
 */

import { Page, expect } from '@playwright/test';

export interface TestDataContext {
  testOrderId?: string;
  testContractId?: string;
  testCustomerId?: string;
  testProductId?: string;
  createdIds: {
    orders: string[];
    contracts: string[];
    customers: string[];
    products: string[];
  };
}

/**
 * Initialize test data context
 * Call at the start of each test to track created data
 */
export function createTestDataContext(): TestDataContext {
  return {
    createdIds: {
      orders: [],
      contracts: [],
      customers: [],
      products: [],
    },
  };
}

/**
 * Create test order via API
 * @param page Playwright page for making requests
 * @param customerId Customer ID
 * @param productId Product ID
 * @param quantity Quantity
 * @returns Order ID
 */
export async function createTestOrder(
  page: Page,
  customerId: string,
  productId: string,
  quantity: number
): Promise<string> {
  const response = await page.request.post('/api/orders', {
    data: {
      customerId,
      productId,
      quantity,
      status: 'draft',
    },
  });

  expect(response.status()).toBe(201);
  const data = await response.json();
  return data.id;
}

/**
 * Create test contract via API
 * @param page Playwright page for making requests
 * @param customerId Customer ID
 * @param contractType Contract type (default: 'standard')
 * @returns Contract ID
 */
export async function createTestContract(
  page: Page,
  customerId: string,
  contractType: string = 'standard'
): Promise<string> {
  const response = await page.request.post('/api/contracts', {
    data: {
      customerId,
      type: contractType,
      status: 'draft',
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    },
  });

  expect(response.status()).toBe(201);
  const data = await response.json();
  return data.id;
}

/**
 * Fetch order by ID
 * @param page Playwright page for making requests
 * @param orderId Order ID
 * @returns Order object
 */
export async function getOrder(page: Page, orderId: string): Promise<Record<string, any>> {
  const response = await page.request.get(`/api/orders/${orderId}`);
  expect(response.status()).toBe(200);
  return await response.json();
}

/**
 * Fetch contract by ID
 * @param page Playwright page for making requests
 * @param contractId Contract ID
 * @returns Contract object
 */
export async function getContract(page: Page, contractId: string): Promise<Record<string, any>> {
  const response = await page.request.get(`/api/contracts/${contractId}`);
  expect(response.status()).toBe(200);
  return await response.json();
}

/**
 * Update order status
 * @param page Playwright page for making requests
 * @param orderId Order ID
 * @param status New status
 */
export async function updateOrderStatus(
  page: Page,
  orderId: string,
  status: string
): Promise<void> {
  const response = await page.request.patch(`/api/orders/${orderId}`, {
    data: { status },
  });

  expect(response.status()).toBe(200);
}

/**
 * Delete order (cleanup)
 * @param page Playwright page for making requests
 * @param orderId Order ID
 */
export async function deleteOrder(page: Page, orderId: string): Promise<void> {
  const response = await page.request.delete(`/api/orders/${orderId}`);
  expect([200, 204]).toContain(response.status());
}

/**
 * Delete contract (cleanup)
 * @param page Playwright page for making requests
 * @param contractId Contract ID
 */
export async function deleteContract(page: Page, contractId: string): Promise<void> {
  const response = await page.request.delete(`/api/contracts/${contractId}`);
  expect([200, 204]).toContain(response.status());
}

/**
 * Cleanup test data after test completes
 * Deletes all created orders and contracts
 * @param page Playwright page for making requests
 * @param context Test data context with list of created IDs
 */
export async function cleanupTestData(page: Page, context: TestDataContext): Promise<void> {
  console.log('🧹 Cleaning up test data...');

  // Delete orders
  for (const orderId of context.createdIds.orders) {
    try {
      await deleteOrder(page, orderId);
      console.log(`  ✓ Deleted order ${orderId}`);
    } catch (error) {
      console.warn(`  ⚠️  Failed to delete order ${orderId}:`, error);
    }
  }

  // Delete contracts
  for (const contractId of context.createdIds.contracts) {
    try {
      await deleteContract(page, contractId);
      console.log(`  ✓ Deleted contract ${contractId}`);
    } catch (error) {
      console.warn(`  ⚠️  Failed to delete contract ${contractId}:`, error);
    }
  }

  console.log(`✓ Cleanup complete. Deleted ${context.createdIds.orders.length} orders, ${context.createdIds.contracts.length} contracts.`);
}

/**
 * Test data fixture factory
 * Usage in tests:
 *   const testData = createTestDataFixture(page);
 *   const orderId = await testData.createOrder('CUST-001', 'PROD-001', 5);
 */
export class TestDataFixture {
  private context: TestDataContext;

  constructor(private page: Page) {
    this.context = createTestDataContext();
  }

  async createOrder(customerId: string, productId: string, quantity: number): Promise<string> {
    const orderId = await createTestOrder(this.page, customerId, productId, quantity);
    this.context.createdIds.orders.push(orderId);
    return orderId;
  }

  async createContract(customerId: string, type?: string): Promise<string> {
    const contractId = await createTestContract(this.page, customerId, type);
    this.context.createdIds.contracts.push(contractId);
    return contractId;
  }

  async getOrder(orderId: string): Promise<Record<string, any>> {
    return await getOrder(this.page, orderId);
  }

  async getContract(contractId: string): Promise<Record<string, any>> {
    return await getContract(this.page, contractId);
  }

  async updateOrderStatus(orderId: string, status: string): Promise<void> {
    await updateOrderStatus(this.page, orderId, status);
  }

  async cleanup(): Promise<void> {
    await cleanupTestData(this.page, this.context);
  }
}

export function createTestDataFixture(page: Page): TestDataFixture {
  return new TestDataFixture(page);
}

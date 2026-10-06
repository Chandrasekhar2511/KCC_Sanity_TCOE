/**
 * Test Data
 * Centralized test data constants used across all tests
 * NO SENSITIVE DATA - all credentials come from environment variables
 */

export const TEST_DATA = {
  // Test Products
  products: {
    standard: {
      id: 'PROD-001',
      name: 'Standard Widget',
      basePrice: 1000,
      description: 'A standard product for testing',
    },
    premium: {
      id: 'PROD-002',
      name: 'Premium Widget',
      basePrice: 2500,
      description: 'A premium product for testing',
    },
    bulk: {
      id: 'PROD-003',
      name: 'Bulk Widget',
      basePrice: 500,
      description: 'Affordable bulk product',
    },
  },

  // Test Customers
  customers: {
    testCustomer1: {
      id: 'CUST-001',
      name: 'Test Customer One',
      email: 'test.customer1@kone.local',
      country: 'US',
      segment: 'enterprise',
    },
    testCustomer2: {
      id: 'CUST-002',
      name: 'Test Customer Two',
      email: 'test.customer2@kone.local',
      country: 'EU',
      segment: 'mid-market',
    },
  },

  // Calculation Test Scenarios
  calculations: {
    singleUnit: {
      productId: 'PROD-001',
      basePrice: 1000,
      quantity: 1,
      expectedSubtotal: 1000,
      expectedDiscount: 0,
      expectedTax: 150, // 15% tax
      expectedTotal: 1150,
    },
    multipleUnits: {
      productId: 'PROD-001',
      basePrice: 1000,
      quantity: 2,
      expectedSubtotal: 2000,
      expectedDiscount: 0,
      expectedTax: 300, // 15% tax on 2000
      expectedTotal: 2300,
    },
    volumeDiscount: {
      productId: 'PROD-003',
      basePrice: 500,
      quantity: 50,
      expectedSubtotal: 25000,
      expectedDiscountPercent: 15,
      expectedDiscountAmount: 3750,
      expectedTax: 3187.5, // 15% on discounted amount (25000 - 3750)
      expectedTotal: 21437.5,
    },
    largeOrder: {
      productId: 'PROD-003',
      basePrice: 500,
      quantity: 100,
      expectedSubtotal: 50000,
      expectedDiscountPercent: 15,
      expectedDiscountAmount: 7500,
      expectedTax: 6375, // 15% on discounted amount (50000 - 7500)
      expectedTotal: 42875,
    },
  },

  // Page Selectors (for reference - actual selectors in page objects)
  selectors: {
    commonPatterns: {
      buttonSubmit: '[data-testid="button-submit"]',
      buttonCancel: '[data-testid="button-cancel"]',
      userMenu: '[data-testid="user-menu"]',
      loadingIndicator: '[data-testid="loading"]',
      errorMessage: '[data-testid="error-message"]',
      successMessage: '[data-testid="success-message"]',
    },
  },

  // API Response Patterns (for mocking and assertion)
  api: {
    sapOrderEndpoint: '/api/sap/orders',
    crmContractEndpoint: '/api/crm/contracts',
    backendApiEndpoint: '/api/backend',
    orderStatusSuccess: 'success',
    orderStatusError: 'error',
    orderStatusPending: 'pending',
  },
};

/**
 * Get random test data identifier (for unique test data per run)
 * @returns Unique identifier
 */
export function getTestDataId(): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);
  return `test-${timestamp}-${random}`;
}

/**
 * Generate test order
 * @param productId Product ID
 * @param quantity Quantity
 * @returns Test order object
 */
export function generateTestOrder(productId: string = 'PROD-001', quantity: number = 1) {
  return {
    id: `ORDER-${getTestDataId()}`,
    productId,
    quantity,
    customerId: TEST_DATA.customers.testCustomer1.id,
    createdAt: new Date().toISOString(),
    status: 'draft',
  };
}

/**
 * Generate test contract
 * @param customerId Customer ID
 * @returns Test contract object
 */
export function generateTestContract(customerId: string = 'CUST-001') {
  return {
    id: `CONTRACT-${getTestDataId()}`,
    customerId,
    startDate: new Date().toISOString(),
    endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year from now
    status: 'draft',
    type: 'standard',
  };
}

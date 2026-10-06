# ENV1 Page Objects

**Environment:** Pre-production 1 (https://pre-konecarecontract.kone.com/)

## Overview

All page objects in this directory are **ENV1-specific**:
- ✅ Independent from ENV2 page objects
- ✅ Using ENV1 selectors and behavior
- ✅ Extend BasePage for common functionality
- ✅ Never imported by ENV2 tests

## File Structure

```
env1/
├── home.page.ts          ← HOME page: navigation, buttons, menu
├── orders.page.ts        ← ORDERS page: CRUD operations, search
├── contracts.page.ts     ← CONTRACTS page: activation, renewal
└── dashboard.page.ts     ← DASHBOARD page: stats, analytics
```

## Usage in Tests

```typescript
// ENV1 test file
import { HomePage } from '../../../pages/env1/home.page';
import { OrdersPage } from '../../../pages/env1/orders.page';

test('ENV1: Navigate to orders', async ({ page }) => {
  const homePage = new HomePage(page);
  await homePage.goto();
  
  const ordersPage = new OrdersPage(page);
  await ordersPage.clickCreateNewOrder();
});
```

## Selectors

Each page object maintains its own selectors object:
```typescript
private selectors = {
  pageTitle: '[data-testid="orders-page-title"]',
  createOrderButton: '[data-testid="btn-create-new-order"]',
  orderTable: '[data-testid="orders-table"]',
  // ... ENV1-specific selectors
};
```

## Common Methods (From BasePage)

All page objects inherit from `BasePage` which provides:
- `goto(path)` - Navigate to page
- `click(selector)` - Click element
- `fill(selector, text)` - Fill form field
- `getText(selector)` - Get element text
- `waitForElement(selector, timeout)` - Wait for element
- `isElementVisible(selector)` - Check visibility
- And 10+ more utility methods

## Adding New Page Objects

When adding a new page for ENV1:

1. Create file in `e2e/pages/env1/`
2. Import BasePage
3. Define selectors specific to ENV1
4. Implement methods for user actions
5. Export class

**Template:**
```typescript
import { Page } from '@playwright/test';
import { BasePage } from '../base.page';

export class MyPage extends BasePage {
  private selectors = {
    pageElement: '[data-testid="my-element"]',
  };

  constructor(page: Page) {
    super(page);
  }

  async goto(): Promise<void> {
    await super.goto('/my-page');
  }

  async clickElement(): Promise<void> {
    await super.click(this.selectors.pageElement);
  }
}
```

## Notes

⚠️ **DO NOT share** these page objects with ENV2  
✅ **DO create equivalent** page objects in `../env2/` for ENV2 tests  
✅ **DO use environment-specific selectors** even if pages look similar  

## See Also

- [Base Page](../base.page.ts) - Inherited common methods
- [ENV1 Specs](../../specs/env1/) - Test files using these pages
- [ENV2 Pages](../env2/) - Separate page objects for ENV2

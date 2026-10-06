# ENV2 Page Objects

**Environment:** Pre-production 2 (https://pre-konecarecontract2.kone.com/)

## Overview

All page objects in this directory are **ENV2-specific**:
- ✅ Completely independent from ENV1 page objects
- ✅ Using ENV2 selectors and behavior
- ✅ Extend BasePage for common functionality
- ✅ Never imported by ENV1 tests

## Important Note

Even if ENV2 pages appear identical to ENV1:
- **Create separate files** in this directory
- **Use ENV2-specific selectors** (may differ from ENV1)
- **Implement ENV2-specific methods** if behavior differs

## File Structure

```
env2/
├── home.page.ts          ← HOME page: navigation, buttons, menu
├── orders.page.ts        ← ORDERS page: CRUD operations, search
├── contracts.page.ts     ← CONTRACTS page: activation, renewal
└── dashboard.page.ts     ← DASHBOARD page: stats, analytics
```

## Usage in Tests

```typescript
// ENV2 test file
import { HomePage } from '../../../pages/env2/home.page';
import { OrdersPage } from '../../../pages/env2/orders.page';

test('ENV2: Navigate to orders', async ({ page }) => {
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
  // ... ENV2-specific selectors (may differ from ENV1)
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

When adding a new page for ENV2:

1. Create file in `e2e/pages/env2/`
2. Import BasePage
3. Define selectors **specific to ENV2** (verify they differ from ENV1 if needed)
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

## Comparing with ENV1

If you're creating ENV2 page objects:

1. **Reference** the ENV1 equivalent in `../env1/`
2. **Verify selectors** - adjust if ENV2 differs
3. **Check methods** - implement ENV2-specific behavior if needed
4. **Independent** - never import ENV1 code

**Do NOT do this:**
```typescript
// ❌ WRONG: Don't import from ENV1
import { HomePage as Env1HomePage } from '../env1/home.page';
```

**Do THIS instead:**
```typescript
// ✅ CORRECT: Implement independent ENV2 page
export class HomePage extends BasePage {
  // Your ENV2-specific implementation
}
```

## Notes

⚠️ **DO NOT import** ENV1 page objects  
✅ **DO create equivalent** page objects for all ENV1 pages  
✅ **DO verify selectors** - they may differ between environments  
✅ **DO implement ENV2 logic** independently  

## See Also

- [Base Page](../base.page.ts) - Inherited common methods
- [ENV2 Specs](../../specs/env2/) - Test files using these pages
- [ENV1 Pages](../env1/) - Separate page objects for ENV1

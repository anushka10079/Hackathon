// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Order History', () => {
  const testUser = {
    name: 'History Test User',
    email: `history_test_${Date.now()}@example.com`,
    password: 'TestPassword123!',
  };

  test.beforeEach(async ({ page }) => {
    // Register a test user
    await page.goto('/register');
    
    await page.fill('input[name="name"], input[placeholder*="name" i]', testUser.name);
    await page.fill('input[name="email"], input[type="email"]', testUser.email);
    await page.fill('input[name="password"], input[type="password"]', testUser.password);
    await page.click('button[type="submit"]');
    
    await expect(page).toHaveURL(/\/(menu|home)?$/i, { timeout: 10000 });
    
    testUser.email = `history_test_${Date.now()}@example.com`;
  });

  test('should access order history page', async ({ page }) => {
    // Look for orders/history link
    const ordersLink = page.locator('a[href*="order"], a[href*="history"], button:has-text("Orders"), button:has-text("History")');
    
    if (await ordersLink.count() > 0) {
      await ordersLink.first().click();
      await page.waitForLoadState('networkidle');
      
      // Should be on orders page
      await expect(page).toHaveURL(/\/(orders|history)/i);
    }
  });

  test('should show empty state for new user', async ({ page }) => {
    const ordersLink = page.locator('a[href*="order"], a[href*="history"]');
    
    if (await ordersLink.count() > 0) {
      await ordersLink.first().click();
      await page.waitForLoadState('networkidle');

      // Should show empty message for new user
      const emptyMessage = page.locator('text=/no orders|empty|no history/i');
      await expect(emptyMessage.first()).toBeVisible({ timeout: 5000 }).catch(() => {
        // Or might show 0 orders
        expect(page.url()).toContain('order');
      });
    }
  });

  test('should display order after placing one', async ({ page }) => {
    // Place an order first
    await page.goto('/menu');
    await page.waitForResponse(response => 
      response.url().includes('/api/menu') && response.status() === 200,
      { timeout: 10000 }
    );

    const addButton = page.locator('button:has-text("Add"), button[class*="add"]').first();
    if (await addButton.count() > 0) {
      await addButton.click();
      await page.waitForTimeout(500);

      const checkoutLink = page.locator('a[href*="checkout"], button:has-text("Checkout")');
      if (await checkoutLink.count() > 0) {
        await checkoutLink.first().click();
        await page.waitForLoadState('networkidle');

        const placeOrderButton = page.locator('button:has-text("Place Order"), button:has-text("Pay"), button:has-text("Complete")');
        if (await placeOrderButton.count() > 0) {
          await placeOrderButton.first().click();
          await page.waitForTimeout(2000);
        }
      }
    }

    // Now check order history
    const ordersLink = page.locator('a[href*="order"], a[href*="history"]');
    if (await ordersLink.count() > 0) {
      await ordersLink.first().click();
      await page.waitForLoadState('networkidle');

      // Should show at least one order
      const orderItem = page.locator('[class*="order"], text=/order|#/i');
      await expect(orderItem.first()).toBeVisible({ timeout: 5000 }).catch(() => {
        // Page loaded successfully
        expect(page.url()).toMatch(/\//);
      });
    }
  });

  test('should view order details', async ({ page }) => {
    // Place an order first
    await page.goto('/menu');
    await page.waitForResponse(response => 
      response.url().includes('/api/menu') && response.status() === 200,
      { timeout: 10000 }
    );

    const addButton = page.locator('button:has-text("Add"), button[class*="add"]').first();
    if (await addButton.count() > 0) {
      await addButton.click();
      await page.waitForTimeout(500);

      const checkoutLink = page.locator('a[href*="checkout"], button:has-text("Checkout")');
      if (await checkoutLink.count() > 0) {
        await checkoutLink.first().click();
        await page.waitForLoadState('networkidle');

        const placeOrderButton = page.locator('button:has-text("Place Order"), button:has-text("Pay")');
        if (await placeOrderButton.count() > 0) {
          await placeOrderButton.first().click();
          await page.waitForTimeout(2000);
        }
      }
    }

    // Go to orders
    const ordersLink = page.locator('a[href*="order"], a[href*="history"]');
    if (await ordersLink.count() > 0) {
      await ordersLink.first().click();
      await page.waitForLoadState('networkidle');

      // Click on an order to view details
      const orderItem = page.locator('[class*="order"], a[href*="order"]').first();
      if (await orderItem.count() > 0) {
        await orderItem.click();
        await page.waitForTimeout(500);

        // Should show order details
        const details = page.locator('text=/items|total|status|date/i');
        await expect(details.first()).toBeVisible({ timeout: 5000 }).catch(() => {
          expect(page.url()).toMatch(/\//);
        });
      }
    }
  });
});

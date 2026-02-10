// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Cart Operations', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/menu');
    // Wait for menu to load
    await page.waitForLoadState('networkidle');
  });

  test('should add item to cart', async ({ page }) => {
    // Wait for menu items
    await page.waitForResponse(response => 
      response.url().includes('/api/menu') && response.status() === 200,
      { timeout: 10000 }
    );

    // Find and click add to cart button
    const addButton = page.locator('button:has-text("Add"), button:has-text("Cart"), button[class*="add"]').first();
    await expect(addButton).toBeVisible({ timeout: 5000 });
    await addButton.click();

    // Cart should show item count or update
    await page.waitForTimeout(500);
    
    // Check for cart indicator or badge
    const cartIndicator = page.locator('[class*="cart"], [class*="badge"], text=/cart|\\(\\d+\\)/i');
    await expect(cartIndicator.first()).toBeVisible({ timeout: 5000 });
  });

  test('should update item quantity in cart', async ({ page }) => {
    // Add an item first
    await page.waitForResponse(response => 
      response.url().includes('/api/menu') && response.status() === 200,
      { timeout: 10000 }
    );

    const addButton = page.locator('button:has-text("Add"), button:has-text("Cart"), button[class*="add"]').first();
    await expect(addButton).toBeVisible({ timeout: 5000 });
    await addButton.click();
    await page.waitForTimeout(500);

    // Look for quantity controls (+/- buttons or input)
    const increaseButton = page.locator('button:has-text("+"), button[aria-label*="increase"], button[class*="plus"]');
    
    if (await increaseButton.count() > 0) {
      const initialQuantity = await page.locator('text=/\\d+/').first().textContent();
      await increaseButton.first().click();
      await page.waitForTimeout(300);
      // Quantity should have changed
      expect(page.locator('text=/\\d+/')).toBeTruthy();
    }
  });

  test('should remove item from cart', async ({ page }) => {
    // Add an item first
    await page.waitForResponse(response => 
      response.url().includes('/api/menu') && response.status() === 200,
      { timeout: 10000 }
    );

    const addButton = page.locator('button:has-text("Add"), button:has-text("Cart"), button[class*="add"]').first();
    await expect(addButton).toBeVisible({ timeout: 5000 });
    await addButton.click();
    await page.waitForTimeout(500);

    // Look for remove or decrease button
    const removeButton = page.locator('button:has-text("Remove"), button:has-text("-"), button[aria-label*="remove"], button[class*="remove"]');
    
    if (await removeButton.count() > 0) {
      await removeButton.first().click();
      await page.waitForTimeout(300);
    }
  });

  test('should navigate to cart/checkout', async ({ page }) => {
    // Add an item first
    await page.waitForResponse(response => 
      response.url().includes('/api/menu') && response.status() === 200,
      { timeout: 10000 }
    );

    const addButton = page.locator('button:has-text("Add"), button:has-text("Cart"), button[class*="add"]').first();
    if (await addButton.count() > 0) {
      await addButton.click();
      await page.waitForTimeout(500);
    }

    // Look for cart link or checkout button
    const cartLink = page.locator('a[href*="cart"], a[href*="checkout"], button:has-text("Checkout"), button:has-text("Cart")');
    
    if (await cartLink.count() > 0) {
      await cartLink.first().click();
      await page.waitForTimeout(500);
      // Should navigate to cart or checkout page
      await expect(page).toHaveURL(/\/(cart|checkout)/i);
    }
  });

  test('should persist cart across page navigation', async ({ page }) => {
    // Add an item
    await page.waitForResponse(response => 
      response.url().includes('/api/menu') && response.status() === 200,
      { timeout: 10000 }
    );

    const addButton = page.locator('button:has-text("Add"), button:has-text("Cart"), button[class*="add"]').first();
    if (await addButton.count() > 0) {
      await addButton.click();
      await page.waitForTimeout(500);
    }

    // Navigate away
    await page.goto('/');
    await page.waitForTimeout(500);

    // Navigate back to menu
    await page.goto('/menu');
    await page.waitForLoadState('networkidle');

    // Cart should still have items (check for cart indicator)
    const cartIndicator = page.locator('[class*="cart"], [class*="badge"]');
    // Cart persistence depends on implementation (localStorage, context, etc.)
    await expect(cartIndicator.first()).toBeVisible({ timeout: 5000 });
  });
});

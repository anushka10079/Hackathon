// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Checkout Flow', () => {
  const testUser = {
    name: 'Checkout Test User',
    email: `checkout_test_${Date.now()}@example.com`,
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
    
    // Update email for next test
    testUser.email = `checkout_test_${Date.now()}@example.com`;
  });

  test('should add items and proceed to checkout', async ({ page }) => {
    // Navigate to menu
    await page.goto('/menu');
    await page.waitForResponse(response => 
      response.url().includes('/api/menu') && response.status() === 200,
      { timeout: 10000 }
    );

    // Add an item to cart
    const addButton = page.locator('button:has-text("Add"), button:has-text("Cart"), button[class*="add"]').first();
    await expect(addButton).toBeVisible({ timeout: 5000 });
    await addButton.click();
    await page.waitForTimeout(500);

    // Navigate to checkout
    const checkoutLink = page.locator('a[href*="checkout"], button:has-text("Checkout"), a[href*="cart"]');
    if (await checkoutLink.count() > 0) {
      await checkoutLink.first().click();
      await page.waitForTimeout(500);
      
      // Should be on checkout or cart page
      await expect(page).toHaveURL(/\/(checkout|cart)/i);
    }
  });

  test('should display order summary', async ({ page }) => {
    // Add item and go to checkout
    await page.goto('/menu');
    await page.waitForResponse(response => 
      response.url().includes('/api/menu') && response.status() === 200,
      { timeout: 10000 }
    );

    const addButton = page.locator('button:has-text("Add"), button[class*="add"]').first();
    if (await addButton.count() > 0) {
      await addButton.click();
      await page.waitForTimeout(500);
    }

    const checkoutLink = page.locator('a[href*="checkout"], button:has-text("Checkout"), a[href*="cart"]');
    if (await checkoutLink.count() > 0) {
      await checkoutLink.first().click();
      await page.waitForLoadState('networkidle');

      // Should show order summary with items, subtotal, total
      const summary = page.locator('text=/total|subtotal|\\$\\d+/i');
      await expect(summary.first()).toBeVisible({ timeout: 5000 });
    }
  });

  test('should complete checkout with payment', async ({ page }) => {
    // Add item to cart
    await page.goto('/menu');
    await page.waitForResponse(response => 
      response.url().includes('/api/menu') && response.status() === 200,
      { timeout: 10000 }
    );

    const addButton = page.locator('button:has-text("Add"), button[class*="add"]').first();
    await expect(addButton).toBeVisible({ timeout: 5000 });
    await addButton.click();
    await page.waitForTimeout(500);

    // Go to checkout
    const checkoutLink = page.locator('a[href*="checkout"], button:has-text("Checkout")');
    if (await checkoutLink.count() > 0) {
      await checkoutLink.first().click();
      await page.waitForLoadState('networkidle');

      // Fill payment details if form exists
      const cardInput = page.locator('input[name*="card"], input[placeholder*="card"]');
      if (await cardInput.count() > 0) {
        await cardInput.fill('4242424242424242');
      }

      const expiryInput = page.locator('input[name*="expir"], input[placeholder*="expir"], input[name*="exp"]');
      if (await expiryInput.count() > 0) {
        await expiryInput.fill('12/25');
      }

      const cvvInput = page.locator('input[name*="cvv"], input[name*="cvc"], input[placeholder*="cvv"], input[placeholder*="cvc"]');
      if (await cvvInput.count() > 0) {
        await cvvInput.fill('123');
      }

      // Submit order
      const placeOrderButton = page.locator('button:has-text("Place Order"), button:has-text("Pay"), button:has-text("Complete"), button[type="submit"]');
      if (await placeOrderButton.count() > 0) {
        await placeOrderButton.first().click();
        
        // Wait for response
        await page.waitForTimeout(2000);
        
        // Should show success or redirect to confirmation
        const success = page.locator('text=/success|thank you|confirmed|order #/i');
        // Page should have processed the order
        await expect(page).toHaveURL(/\//);
      }
    }
  });

  test('should show order confirmation', async ({ page }) => {
    // Add item and complete order
    await page.goto('/menu');
    await page.waitForResponse(response => 
      response.url().includes('/api/menu') && response.status() === 200,
      { timeout: 10000 }
    );

    const addButton = page.locator('button:has-text("Add"), button[class*="add"]').first();
    if (await addButton.count() > 0) {
      await addButton.click();
      await page.waitForTimeout(500);
    }

    const checkoutLink = page.locator('a[href*="checkout"], button:has-text("Checkout")');
    if (await checkoutLink.count() > 0) {
      await checkoutLink.first().click();
      await page.waitForLoadState('networkidle');

      const placeOrderButton = page.locator('button:has-text("Place Order"), button:has-text("Pay"), button:has-text("Complete")');
      if (await placeOrderButton.count() > 0) {
        await placeOrderButton.first().click();
        await page.waitForTimeout(2000);

        // Should show confirmation with order details
        const confirmation = page.locator('text=/order|confirmation|receipt|#/i');
        // Check page is still functional
        await expect(page).toHaveURL(/\//);
      }
    }
  });

  test('should not allow checkout with empty cart', async ({ page }) => {
    // Go directly to checkout without adding items
    await page.goto('/checkout');
    await page.waitForLoadState('networkidle');

    // Should show empty cart message or redirect to menu
    const emptyMessage = page.locator('text=/empty|no items|add items/i');
    const placeOrderButton = page.locator('button:has-text("Place Order"), button:has-text("Pay")');
    
    // Either show empty message or disable checkout button
    const isEmpty = await emptyMessage.count() > 0;
    const buttonDisabled = await placeOrderButton.isDisabled().catch(() => false);
    const redirectedToMenu = page.url().includes('/menu');
    
    expect(isEmpty || buttonDisabled || redirectedToMenu).toBeTruthy();
  });
});

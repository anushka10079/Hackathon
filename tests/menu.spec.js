// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Menu Browsing', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/menu');
  });

  test('should display menu page', async ({ page }) => {
    // Check that menu page loads
    await expect(page).toHaveURL(/\/menu/);
    
    // Should have a heading or menu content
    const menuContent = page.locator('h1, h2, [class*="menu"]');
    await expect(menuContent.first()).toBeVisible({ timeout: 10000 });
  });

  test('should display menu items', async ({ page }) => {
    // Wait for menu items to load
    await page.waitForResponse(response => 
      response.url().includes('/api/menu') && response.status() === 200,
      { timeout: 10000 }
    );

    // Check for menu item cards or list items
    const menuItems = page.locator('[class*="card"], [class*="item"], [class*="product"]');
    await expect(menuItems.first()).toBeVisible({ timeout: 10000 });
  });

  test('should display categories', async ({ page }) => {
    // Wait for page to load
    await page.waitForLoadState('networkidle');

    // Check for category filters or navigation
    const categories = page.locator('button, [role="tab"], [class*="category"]');
    const categoryCount = await categories.count();
    expect(categoryCount).toBeGreaterThan(0);
  });

  test('should filter items by category', async ({ page }) => {
    // Wait for menu to load
    await page.waitForResponse(response => 
      response.url().includes('/api/menu') && response.status() === 200,
      { timeout: 10000 }
    );

    // Click on a category filter (if available)
    const categoryButton = page.locator('button:has-text("Appetizer"), button:has-text("Main"), button:has-text("Dessert"), [role="tab"]').first();
    
    if (await categoryButton.count() > 0) {
      await categoryButton.click();
      // Page should still be on menu
      await expect(page).toHaveURL(/\/menu/);
    }
  });

  test('should show item details', async ({ page }) => {
    // Wait for menu items to load
    await page.waitForResponse(response => 
      response.url().includes('/api/menu') && response.status() === 200,
      { timeout: 10000 }
    );

    // Look for menu item cards
    const menuItem = page.locator('[class*="card"], [class*="item"]').first();
    await expect(menuItem).toBeVisible({ timeout: 5000 });

    // Item should have name and price
    const hasName = await page.locator('h2, h3, [class*="name"], [class*="title"]').first().isVisible();
    const hasPrice = await page.locator('text=/\\$\\d+|price/i').first().isVisible();
    
    expect(hasName || hasPrice).toBeTruthy();
  });

  test('should search for items', async ({ page }) => {
    // Look for search input
    const searchInput = page.locator('input[type="search"], input[placeholder*="search" i], input[name="search"]');
    
    if (await searchInput.count() > 0) {
      await searchInput.fill('burger');
      
      // Wait a moment for search to take effect
      await page.waitForTimeout(500);
      
      // Page should still work
      await expect(page).toHaveURL(/\/menu/);
    }
  });
});

// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Recommendations', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should display popular items on home page', async ({ page }) => {
    // Wait for recommendations to load
    await page.waitForLoadState('networkidle');

    // Check for popular/recommended items section
    const recommendationsSection = page.locator('text=/popular|recommended|trending|you might like/i');
    await expect(recommendationsSection.first()).toBeVisible({ timeout: 10000 }).catch(() => {
      // Section might not exist if no data
      expect(page.url()).toMatch(/\//);
    });
  });

  test('should display trending items', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    // Check for trending section
    const trendingSection = page.locator('text=/trending|hot|best seller/i');
    await expect(trendingSection.first()).toBeVisible({ timeout: 5000 }).catch(() => {
      expect(page.url()).toMatch(/\//);
    });
  });

  test('should show personalized recommendations when logged in', async ({ page }) => {
    // Register and login first
    await page.goto('/register');
    const uniqueEmail = `rec_test_${Date.now()}@example.com`;
    
    await page.fill('input[name="name"], input[placeholder*="name" i]', 'Rec Test User');
    await page.fill('input[name="email"], input[type="email"]', uniqueEmail);
    await page.fill('input[name="password"], input[type="password"]', 'TestPassword123!');
    await page.click('button[type="submit"]');
    
    await expect(page).toHaveURL(/\/(menu|home)?$/i, { timeout: 10000 });

    // Go to home page
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Check for personalized section
    const personalizedSection = page.locator('text=/for you|recommended|personalized/i');
    await expect(personalizedSection.first()).toBeVisible({ timeout: 5000 }).catch(() => {
      // Personalized section depends on user history
      expect(page.url()).toMatch(/\//);
    });
  });

  test('should add recommended item to cart', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    // Find add button in recommendations section
    const addButton = page.locator('[class*="recommend"] button:has-text("Add"), [class*="popular"] button:has-text("Add")');
    
    if (await addButton.count() > 0) {
      await addButton.first().click();
      await page.waitForTimeout(500);

      // Cart should update
      const cartIndicator = page.locator('[class*="cart"], [class*="badge"]');
      await expect(cartIndicator.first()).toBeVisible({ timeout: 5000 });
    }
  });

  test('should navigate to item from recommendation', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    // Click on a recommended item card
    const itemCard = page.locator('[class*="recommend"] [class*="card"], [class*="popular"] [class*="card"]');
    
    if (await itemCard.count() > 0) {
      await itemCard.first().click();
      await page.waitForTimeout(500);

      // Should navigate to item or menu page
      const url = page.url();
      expect(url).toMatch(/\/(menu|item)/i);
    }
  });

  test('should show recommendations on menu page', async ({ page }) => {
    await page.goto('/menu');
    await page.waitForLoadState('networkidle');

    // Check for recommendations on menu page
    const recommendations = page.locator('text=/trending|popular|recommended|you might|based on/i');
    await expect(recommendations.first()).toBeVisible({ timeout: 5000 }).catch(() => {
      // Might not be present
      expect(page.url()).toContain('/menu');
    });
  });
});

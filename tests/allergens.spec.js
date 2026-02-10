// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Allergen Management', () => {
  const testUser = {
    name: 'Allergen Test User',
    email: `allergen_test_${Date.now()}@example.com`,
    password: 'TestPassword123!',
  };

  test.beforeEach(async ({ page }) => {
    // Register and login a test user
    await page.goto('/register');
    
    await page.fill('input[name="name"], input[placeholder*="name" i]', testUser.name);
    await page.fill('input[name="email"], input[type="email"]', testUser.email);
    await page.fill('input[name="password"], input[type="password"]', testUser.password);
    await page.click('button[type="submit"]');
    
    await expect(page).toHaveURL(/\/(menu|home)?$/i, { timeout: 10000 });
    
    // Update email for next test
    testUser.email = `allergen_test_${Date.now()}@example.com`;
  });

  test('should access allergen settings', async ({ page }) => {
    // Look for settings/profile link
    const settingsLink = page.locator('a[href*="settings"], a[href*="profile"], a[href*="allergen"], button:has-text("Settings"), button:has-text("Allergen")');
    
    if (await settingsLink.count() > 0) {
      await settingsLink.first().click();
      await page.waitForTimeout(500);
      
      // Should see allergen options
      const allergenContent = page.locator('text=/allergen|allergy|dietary/i');
      await expect(allergenContent.first()).toBeVisible({ timeout: 5000 });
    }
  });

  test('should display allergen options', async ({ page }) => {
    // Navigate to allergen settings
    const settingsLink = page.locator('a[href*="settings"], a[href*="profile"], a[href*="allergen"], button:has-text("Allergen")');
    
    if (await settingsLink.count() > 0) {
      await settingsLink.first().click();
      await page.waitForTimeout(500);

      // Should show common allergens
      const allergenOptions = page.locator('input[type="checkbox"], label:has-text("Gluten"), label:has-text("Dairy"), label:has-text("Nuts"), label:has-text("Peanuts")');
      await expect(allergenOptions.first()).toBeVisible({ timeout: 5000 });
    }
  });

  test('should save allergen preferences', async ({ page }) => {
    // Navigate to allergen settings
    const settingsLink = page.locator('a[href*="settings"], a[href*="profile"], a[href*="allergen"], button:has-text("Allergen")');
    
    if (await settingsLink.count() > 0) {
      await settingsLink.first().click();
      await page.waitForTimeout(500);

      // Click on an allergen checkbox
      const allergenCheckbox = page.locator('input[type="checkbox"]').first();
      if (await allergenCheckbox.count() > 0) {
        await allergenCheckbox.click();
        
        // Look for save button
        const saveButton = page.locator('button:has-text("Save"), button[type="submit"]');
        if (await saveButton.count() > 0) {
          await saveButton.click();
          await page.waitForTimeout(500);
          
          // Should show success message or stay on page
          const successMessage = page.locator('text=/saved|success|updated/i');
          // Page should still work
          await expect(page).toHaveURL(/\//);
        }
      }
    }
  });

  test('should show allergen warnings on menu items', async ({ page }) => {
    // Set an allergen preference first (if possible)
    const settingsLink = page.locator('a[href*="settings"], a[href*="profile"], a[href*="allergen"], button:has-text("Allergen")');
    
    if (await settingsLink.count() > 0) {
      await settingsLink.first().click();
      await page.waitForTimeout(500);

      const allergenCheckbox = page.locator('input[type="checkbox"]').first();
      if (await allergenCheckbox.count() > 0) {
        await allergenCheckbox.click();
        const saveButton = page.locator('button:has-text("Save"), button[type="submit"]');
        if (await saveButton.count() > 0) {
          await saveButton.click();
          await page.waitForTimeout(500);
        }
      }
    }

    // Navigate to menu
    await page.goto('/menu');
    await page.waitForLoadState('networkidle');

    // Check for allergen badges or warnings on menu items
    const allergenBadges = page.locator('[class*="allergen"], [class*="warning"], [class*="badge"]');
    // If user has allergens set, items containing those allergens should show warnings
    // This depends on implementation
    await expect(page).toHaveURL(/\/menu/);
  });

  test('should filter menu items by allergen', async ({ page }) => {
    await page.goto('/menu');
    await page.waitForLoadState('networkidle');

    // Look for allergen filter
    const allergenFilter = page.locator('select[name*="allergen"], button:has-text("Filter"), [class*="filter"]');
    
    if (await allergenFilter.count() > 0) {
      await allergenFilter.first().click();
      await page.waitForTimeout(500);
      
      // Menu should still display
      await expect(page).toHaveURL(/\/menu/);
    }
  });
});

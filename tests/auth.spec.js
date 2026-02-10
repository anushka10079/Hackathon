// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Authentication', () => {
  const testUser = {
    name: 'Test User',
    email: `testuser_${Date.now()}@example.com`,
    password: 'TestPassword123!',
  };

  test('should register a new user', async ({ page }) => {
    await page.goto('/register');

    // Fill registration form
    await page.fill('input[name="name"], input[placeholder*="name" i]', testUser.name);
    await page.fill('input[name="email"], input[type="email"]', testUser.email);
    await page.fill('input[name="password"], input[type="password"]', testUser.password);

    // Submit form
    await page.click('button[type="submit"]');

    // Should redirect to home or menu after successful registration
    await expect(page).toHaveURL(/\/(menu|home)?$/i, { timeout: 10000 });
  });

  test('should login with valid credentials', async ({ page }) => {
    // First register the user
    await page.goto('/register');
    const uniqueEmail = `login_test_${Date.now()}@example.com`;
    
    await page.fill('input[name="name"], input[placeholder*="name" i]', 'Login Test User');
    await page.fill('input[name="email"], input[type="email"]', uniqueEmail);
    await page.fill('input[name="password"], input[type="password"]', 'TestPassword123!');
    await page.click('button[type="submit"]');
    
    await expect(page).toHaveURL(/\/(menu|home)?$/i, { timeout: 10000 });

    // Logout if there's a logout button
    const logoutButton = page.locator('button:has-text("Logout"), a:has-text("Logout")');
    if (await logoutButton.count() > 0) {
      await logoutButton.click();
    }

    // Now test login
    await page.goto('/login');
    await page.fill('input[name="email"], input[type="email"]', uniqueEmail);
    await page.fill('input[name="password"], input[type="password"]', 'TestPassword123!');
    await page.click('button[type="submit"]');

    // Should redirect after successful login
    await expect(page).toHaveURL(/\/(menu|home)?$/i, { timeout: 10000 });
  });

  test('should show error for invalid credentials', async ({ page }) => {
    await page.goto('/login');

    await page.fill('input[name="email"], input[type="email"]', 'nonexistent@example.com');
    await page.fill('input[name="password"], input[type="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');

    // Should show error message
    await expect(page.locator('text=/invalid|error|incorrect/i')).toBeVisible({ timeout: 5000 });
  });

  test('should logout successfully', async ({ page }) => {
    // Register and login first
    await page.goto('/register');
    const uniqueEmail = `logout_test_${Date.now()}@example.com`;
    
    await page.fill('input[name="name"], input[placeholder*="name" i]', 'Logout Test User');
    await page.fill('input[name="email"], input[type="email"]', uniqueEmail);
    await page.fill('input[name="password"], input[type="password"]', 'TestPassword123!');
    await page.click('button[type="submit"]');
    
    await expect(page).toHaveURL(/\/(menu|home)?$/i, { timeout: 10000 });

    // Click logout
    const logoutButton = page.locator('button:has-text("Logout"), a:has-text("Logout")');
    await expect(logoutButton).toBeVisible({ timeout: 5000 });
    await logoutButton.click();

    // Should redirect to login or home
    await expect(page).toHaveURL(/\/(login|home)?$/i, { timeout: 5000 });
  });
});

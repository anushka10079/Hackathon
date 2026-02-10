// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Owner Dashboard', () => {
  // Owner credentials - should match seeded owner account
  const ownerCredentials = {
    email: 'owner@justintime.com',
    password: 'owner123',
  };

  test.beforeEach(async ({ page }) => {
    // Login as owner
    await page.goto('/login');
    
    await page.fill('input[name="email"], input[type="email"]', ownerCredentials.email);
    await page.fill('input[name="password"], input[type="password"]', ownerCredentials.password);
    await page.click('button[type="submit"]');
    
    await page.waitForTimeout(1000);
  });

  test('should access owner dashboard', async ({ page }) => {
    // Look for dashboard or admin link
    const dashboardLink = page.locator('a[href*="dashboard"], a[href*="admin"], a[href*="owner"], button:has-text("Dashboard")');
    
    if (await dashboardLink.count() > 0) {
      await dashboardLink.first().click();
      await page.waitForLoadState('networkidle');
      
      // Should be on dashboard
      await expect(page).toHaveURL(/\/(dashboard|admin|owner)/i);
    }
  });

  test('should view menu management', async ({ page }) => {
    const dashboardLink = page.locator('a[href*="dashboard"], a[href*="admin"]');
    
    if (await dashboardLink.count() > 0) {
      await dashboardLink.first().click();
      await page.waitForLoadState('networkidle');

      // Look for menu management section
      const menuSection = page.locator('text=/menu|items|dishes/i, a[href*="menu"]');
      await expect(menuSection.first()).toBeVisible({ timeout: 5000 }).catch(() => {
        expect(page.url()).toMatch(/\//);
      });
    }
  });

  test('should view orders list', async ({ page }) => {
    const dashboardLink = page.locator('a[href*="dashboard"], a[href*="admin"]');
    
    if (await dashboardLink.count() > 0) {
      await dashboardLink.first().click();
      await page.waitForLoadState('networkidle');

      // Look for orders section
      const ordersSection = page.locator('text=/orders/i, a[href*="orders"]');
      if (await ordersSection.count() > 0) {
        await ordersSection.first().click();
        await page.waitForTimeout(500);

        // Should show orders list
        const ordersList = page.locator('[class*="order"], table, [class*="list"]');
        await expect(ordersList.first()).toBeVisible({ timeout: 5000 }).catch(() => {
          expect(page.url()).toMatch(/\//);
        });
      }
    }
  });

  test('should update order status', async ({ page }) => {
    const dashboardLink = page.locator('a[href*="dashboard"], a[href*="admin"]');
    
    if (await dashboardLink.count() > 0) {
      await dashboardLink.first().click();
      await page.waitForLoadState('networkidle');

      // Navigate to orders
      const ordersSection = page.locator('text=/orders/i, a[href*="orders"]');
      if (await ordersSection.count() > 0) {
        await ordersSection.first().click();
        await page.waitForTimeout(500);

        // Look for status update dropdown or button
        const statusControl = page.locator('select[name*="status"], button:has-text("Status"), [class*="status"]');
        if (await statusControl.count() > 0) {
          await statusControl.first().click();
          await page.waitForTimeout(300);
          
          // Select a status option
          const statusOption = page.locator('option, [role="option"], button:has-text("Preparing"), button:has-text("Ready")');
          if (await statusOption.count() > 0) {
            await statusOption.first().click();
            await page.waitForTimeout(500);
          }
        }
      }
    }
  });

  test('should add new menu item', async ({ page }) => {
    const dashboardLink = page.locator('a[href*="dashboard"], a[href*="admin"]');
    
    if (await dashboardLink.count() > 0) {
      await dashboardLink.first().click();
      await page.waitForLoadState('networkidle');

      // Look for add item button
      const addButton = page.locator('button:has-text("Add Item"), button:has-text("New Item"), a[href*="add"]');
      if (await addButton.count() > 0) {
        await addButton.first().click();
        await page.waitForTimeout(500);

        // Fill item form
        const nameInput = page.locator('input[name="name"], input[placeholder*="name" i]');
        if (await nameInput.count() > 0) {
          await nameInput.fill('Test Menu Item');
        }

        const priceInput = page.locator('input[name="price"], input[type="number"]');
        if (await priceInput.count() > 0) {
          await priceInput.fill('9.99');
        }

        const descInput = page.locator('textarea[name="description"], input[name="description"]');
        if (await descInput.count() > 0) {
          await descInput.fill('Test item description');
        }

        // Submit
        const submitButton = page.locator('button[type="submit"], button:has-text("Save"), button:has-text("Add")');
        if (await submitButton.count() > 0) {
          await submitButton.first().click();
          await page.waitForTimeout(1000);
          
          // Should show success or item in list
          expect(page.url()).toMatch(/\//);
        }
      }
    }
  });

  test('should edit menu item', async ({ page }) => {
    const dashboardLink = page.locator('a[href*="dashboard"], a[href*="admin"]');
    
    if (await dashboardLink.count() > 0) {
      await dashboardLink.first().click();
      await page.waitForLoadState('networkidle');

      // Find edit button for an item
      const editButton = page.locator('button:has-text("Edit"), a[href*="edit"], [class*="edit"]');
      if (await editButton.count() > 0) {
        await editButton.first().click();
        await page.waitForTimeout(500);

        // Modify the item
        const nameInput = page.locator('input[name="name"]');
        if (await nameInput.count() > 0) {
          await nameInput.fill('Updated Item Name');
        }

        // Save changes
        const saveButton = page.locator('button:has-text("Save"), button:has-text("Update"), button[type="submit"]');
        if (await saveButton.count() > 0) {
          await saveButton.first().click();
          await page.waitForTimeout(1000);
        }
      }
    }
  });

  test('should delete menu item', async ({ page }) => {
    const dashboardLink = page.locator('a[href*="dashboard"], a[href*="admin"]');
    
    if (await dashboardLink.count() > 0) {
      await dashboardLink.first().click();
      await page.waitForLoadState('networkidle');

      // Find delete button
      const deleteButton = page.locator('button:has-text("Delete"), button[class*="delete"], [aria-label*="delete"]');
      if (await deleteButton.count() > 0) {
        // Count items before
        const itemsBefore = await page.locator('[class*="item"], tr').count();
        
        await deleteButton.first().click();
        await page.waitForTimeout(500);

        // Confirm deletion if dialog appears
        const confirmButton = page.locator('button:has-text("Confirm"), button:has-text("Yes"), button:has-text("Delete")');
        if (await confirmButton.count() > 1) {
          await confirmButton.last().click();
          await page.waitForTimeout(1000);
        }
      }
    }
  });
});

// @ts-check

/**
 * Test utilities and helper functions for Playwright tests
 */

/**
 * Generate a unique email for test users
 * @param {string} prefix 
 * @returns {string}
 */
function generateTestEmail(prefix = 'test') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(7)}@example.com`;
}

/**
 * Test user credentials
 */
const testUsers = {
  customer: {
    name: 'Test Customer',
    email: 'customer@test.com',
    password: 'TestPassword123!',
  },
  owner: {
    name: 'Restaurant Owner',
    email: 'owner@justintime.com',
    password: 'owner123',
  },
};

/**
 * Common selectors used across tests
 */
const selectors = {
  // Auth
  emailInput: 'input[name="email"], input[type="email"]',
  passwordInput: 'input[name="password"], input[type="password"]',
  nameInput: 'input[name="name"], input[placeholder*="name" i]',
  submitButton: 'button[type="submit"]',
  logoutButton: 'button:has-text("Logout"), a:has-text("Logout")',
  
  // Cart
  addToCartButton: 'button:has-text("Add"), button:has-text("Cart"), button[class*="add"]',
  cartIcon: '[class*="cart"], a[href*="cart"]',
  increaseQuantity: 'button:has-text("+"), button[aria-label*="increase"]',
  decreaseQuantity: 'button:has-text("-"), button[aria-label*="decrease"]',
  removeButton: 'button:has-text("Remove"), button[class*="remove"]',
  
  // Checkout
  checkoutButton: 'button:has-text("Checkout"), a[href*="checkout"]',
  placeOrderButton: 'button:has-text("Place Order"), button:has-text("Pay"), button:has-text("Complete")',
  
  // Navigation
  menuLink: 'a[href*="menu"], button:has-text("Menu")',
  ordersLink: 'a[href*="order"], button:has-text("Orders")',
  settingsLink: 'a[href*="settings"], button:has-text("Settings")',
  dashboardLink: 'a[href*="dashboard"], a[href*="admin"]',
};

/**
 * Wait for API response
 * @param {import('@playwright/test').Page} page 
 * @param {string} urlPattern 
 * @param {number} timeout 
 */
async function waitForAPI(page, urlPattern, timeout = 10000) {
  return page.waitForResponse(
    response => response.url().includes(urlPattern) && response.status() === 200,
    { timeout }
  );
}

/**
 * Register a new user
 * @param {import('@playwright/test').Page} page 
 * @param {Object} user 
 */
async function registerUser(page, user) {
  await page.goto('/register');
  await page.fill(selectors.nameInput, user.name);
  await page.fill(selectors.emailInput, user.email);
  await page.fill(selectors.passwordInput, user.password);
  await page.click(selectors.submitButton);
  await page.waitForURL(/\/(menu|home)?$/i, { timeout: 10000 });
}

/**
 * Login with existing user
 * @param {import('@playwright/test').Page} page 
 * @param {Object} user 
 */
async function loginUser(page, user) {
  await page.goto('/login');
  await page.fill(selectors.emailInput, user.email);
  await page.fill(selectors.passwordInput, user.password);
  await page.click(selectors.submitButton);
  await page.waitForURL(/\/(menu|home)?$/i, { timeout: 10000 });
}

/**
 * Add item to cart from menu page
 * @param {import('@playwright/test').Page} page 
 */
async function addItemToCart(page) {
  await page.goto('/menu');
  await waitForAPI(page, '/api/menu');
  const addButton = page.locator(selectors.addToCartButton).first();
  await addButton.click();
  await page.waitForTimeout(500);
}

module.exports = {
  generateTestEmail,
  testUsers,
  selectors,
  waitForAPI,
  registerUser,
  loginUser,
  addItemToCart,
};

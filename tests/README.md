# Playwright E2E Tests

This directory contains end-to-end tests using Playwright for the JustInTime Restaurant application.

## Test Files

- `auth.spec.js` - Authentication tests (register, login, logout)
- `menu.spec.js` - Menu browsing and display tests
- `cart.spec.js` - Shopping cart operations
- `allergens.spec.js` - Allergen management and warnings
- `checkout.spec.js` - Complete checkout flow with payment
- `orders.spec.js` - Order history viewing
- `owner-dashboard.spec.js` - Owner/admin dashboard tests
- `recommendations.spec.js` - Recommendations system tests

## Setup

### Install Playwright browsers

```bash
npx playwright install
```

If you encounter SSL certificate issues, try:

```bash
# Windows PowerShell
$env:NODE_TLS_REJECT_UNAUTHORIZED="0"
npx playwright install chromium
```

## Running Tests

Make sure both the server and client are running before running tests.

### Run all tests

```bash
npm test
```

### Run tests with UI (interactive mode)

```bash
npm run test:ui
```

### Run tests in headed mode (see browser)

```bash
npm run test:headed
```

### Run tests in debug mode

```bash
npm run test:debug
```

### Run specific test file

```bash
npx playwright test tests/auth.spec.js
```

### Run tests matching a pattern

```bash
npx playwright test -g "should login"
```

## Test Configuration

The `playwright.config.js` file configures:

- Base URL: `http://localhost:5173` (Vite dev server)
- Automatic server startup (both backend and frontend)
- Chromium browser by default
- Screenshots on failure
- Trace on first retry

## Writing New Tests

Use the helper utilities in `utils/test-helpers.js`:

```javascript
const { test, expect } = require('@playwright/test');
const { registerUser, loginUser, addItemToCart, selectors } = require('./utils/test-helpers');

test('my test', async ({ page }) => {
  // Use helpers
  await registerUser(page, {
    name: 'Test User',
    email: 'test@example.com',
    password: 'Password123!'
  });
  
  // Use selectors
  await page.click(selectors.menuLink);
});
```

## Test Reports

After running tests, view the HTML report:

```bash
npx playwright show-report
```

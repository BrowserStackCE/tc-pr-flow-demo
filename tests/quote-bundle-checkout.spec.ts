import { test, expect } from '@playwright/test';

// Credentials and app URL come from the environment (never hard-coded).
const EMAIL = process.env.EMAIL!;
const PASSWORD = process.env.PASSWORD!;
const BASE_URL = process.env.BASE_URL!;

// Expected figures from the PRD / test case (default inputs, standard cover).
const AUTO_PREMIUM = 198.13;
const HOME_PREMIUM = 162.26;
const BUNDLE_DISCOUNT = 0.1;

const money = (n: number) =>
  '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

test('Sign in, complete 5-step Auto + Home quote, verify bundle discount and continue to checkout TC-5217', async ({ page }) => {
  test.skip(!EMAIL || !PASSWORD || !BASE_URL, 'EMAIL, PASSWORD and BASE_URL must be set');

  // Step 1: sign-in page, Email & Password tab
  await page.goto(`${BASE_URL}/auth/sign-in`);
  await page.getByRole('tab', { name: 'Email & Password' }).click();
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByLabel('Password')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Forgot password?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();

  // Step 2: sign in
  await page.getByLabel('Email').fill(EMAIL);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page).toHaveURL(/\/quote-calculator/);

  // Step 3: About you
  await page.getByLabel('First name').fill('Alex');
  await page.getByLabel('Last name').fill('Taylor');
  await page.getByLabel('Age').fill('35');
  await page.getByLabel('ZIP code').fill('94105');
  await page.getByText('Single', { exact: true }).click();
  await page.getByRole('button', { name: 'Continue' }).click();

  // Step 4: Coverage - Auto and Home only
  await page.getByText('Auto', { exact: true }).first().click();
  await page.getByText('Home', { exact: true }).first().click();
  await expect(page.getByText('Bundle multiple policies to save up to 15%.')).toBeVisible();
  await page.getByRole('button', { name: 'Continue to Details' }).click();

  // Step 5: Details - Auto and Home only
  await expect(page.getByText('Life', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Business', { exact: true })).toHaveCount(0);
  await page.getByLabel('Vehicle year').fill('2020');
  await page.getByLabel('Make').selectOption('Toyota');
  await page.getByLabel('Annual mileage').fill('12000');
  await page.getByLabel('Home value').fill('350000');
  await page.getByLabel('Year built').fill('1995');
  await page.getByLabel('Square footage').fill('2000');
  await page.getByRole('button', { name: 'Continue' }).click();

  // Step 6: Preferences
  await page.getByText('$1,000', { exact: false }).first().click();
  await page.getByText('Monthly', { exact: true }).first().click();
  await expect(page.getByText('Alex Taylor')).toBeVisible();
  await expect(page.getByText('94105')).toBeVisible();

  // Step 7: Calculate quote
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Calculate quote' }).click();

  // Step 8: verify subtotal, bundle discount, totals (expected side computed, not copied)
  const subtotal = AUTO_PREMIUM + HOME_PREMIUM;
  const monthly = Math.round(subtotal * (1 - BUNDLE_DISCOUNT) * 100) / 100;
  const yearly = Math.round(monthly * 12 * 100) / 100;
  await expect(page.getByText(money(AUTO_PREMIUM))).toBeVisible();
  await expect(page.getByText(money(HOME_PREMIUM))).toBeVisible();
  await expect(page.getByText(money(subtotal))).toBeVisible();
  await expect(page.getByText('10%').first()).toBeVisible();
  await expect(page.getByText(money(monthly)).first()).toBeVisible();
  await expect(page.getByText(money(yearly)).first()).toBeVisible();

  // Step 9: continue to checkout
  await page.getByRole('button', { name: 'Continue to checkout' }).click();
  await expect(page).toHaveURL(/\/checkout\/\d+/);

  // Step 10: checkout summary
  await expect(page.getByText(money(monthly)).first()).toBeVisible();
  await expect(page.getByText('Auto').first()).toBeVisible();
  await expect(page.getByText('Home').first()).toBeVisible();
  await expect(
    page.frameLocator('iframe').first().getByText(/First month payment/)
  ).toBeVisible({ timeout: 30_000 });
});

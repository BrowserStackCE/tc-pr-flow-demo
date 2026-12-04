import { test, expect } from '@playwright/test';

const EMAIL = process.env.EMAIL;
const PASSWORD = process.env.PASSWORD;
const BASE_URL = process.env.BASE_URL;

const money = (text: string) => Number(text.replace(/[^0-9.]/g, ''));

test('sign in, build an Auto + Home quote, verify bundle discount, continue to checkout', async ({ page }) => {
  test.skip(!EMAIL || !PASSWORD || !BASE_URL, 'EMAIL, PASSWORD and BASE_URL must be set');

  // 1. Open / and click Get a quote
  await page.goto(BASE_URL!);
  await page.getByRole('link', { name: 'Get a quote' }).first().click();
  await expect(page).toHaveURL(/\/auth\/sign-in/);

  // 2. Email & Password tab and its controls
  await page.getByRole('tab', { name: 'Email & Password' }).click();
  await expect(page.getByRole('tab', { name: 'Email & Password' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('textbox', { name: 'Email' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Password' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Show password' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Forgot password?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sign up' })).toBeVisible();

  // 3. Sign in
  await page.getByRole('textbox', { name: 'Email' }).fill(EMAIL!);
  await page.getByRole('textbox', { name: 'Password' }).fill(PASSWORD!);
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page).toHaveURL(/\/quote-calculator/);

  // 4. About you
  await page.getByLabel('First name').fill('Test');
  await page.getByLabel('Last name').fill('User');
  await page.getByLabel('Age').fill('30');
  await page.getByLabel('ZIP code').fill('10001');
  await page.getByLabel('Marital status').selectOption({ label: 'Single' });
  await page.getByRole('button', { name: 'Continue' }).click();

  // 5. Coverage: Auto + Home
  await page.getByText('Auto', { exact: true }).click();
  await page.getByText('Home', { exact: true }).click();
  await expect(page.getByText('Bundle multiple policies to save up to 15%.')).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();

  // 6. Details (Auto)
  await page.getByRole('spinbutton', { name: 'Vehicle year' }).fill('2020');
  await page.getByRole('combobox', { name: 'Vehicle make' }).selectOption('Toyota');
  await page.getByRole('combobox', { name: 'Driving record' }).selectOption({ label: 'Clean — no violations' });
  await page.getByRole('combobox', { name: 'Coverage level' }).first().selectOption({ label: 'Standard (collision + comprehensive)' });

  // 7. Details (Home)
  await page.getByRole('spinbutton', { name: 'Estimated home value' }).fill('350000');
  await page.getByRole('spinbutton', { name: 'Year built' }).fill('2005');
  await page.getByRole('spinbutton', { name: 'Square footage' }).fill('1800');
  await page.getByRole('combobox', { name: 'Coverage level' }).last().selectOption('Standard');
  await expect(page.getByRole('heading', { name: 'Auto insurance' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Home insurance' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Life insurance' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Business insurance' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Continue' }).click();

  // 8. Preferences ($1,000 deductible and Monthly are the defaults; select them explicitly)
  await page.getByRole('combobox', { name: 'Deductible amount' }).selectOption({ label: '$1,000 (standard)' });
  await page.getByRole('radio', { name: /^Monthly/ }).check();
  await expect(page.getByRole('definition').filter({ hasText: 'Test User' })).toBeVisible();
  await expect(page.getByRole('definition').filter({ hasText: '10001' })).toBeVisible();
  await expect(page.getByRole('definition').filter({ hasText: 'auto, home' })).toBeVisible();
  await expect(page.getByRole('definition').filter({ hasText: '$1,000.00' })).toBeVisible();

  // 9. Calculate quote
  await page.getByRole('button', { name: 'Calculate quote' }).click();

  // Per-policy breakdown and estimate disclaimer
  await expect(page.getByRole('heading', { name: 'Auto Insurance' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Home Insurance' })).toBeVisible();
  await expect(page.getByText('This is an estimated quote for demonstration purposes only.')).toBeVisible();

  // 10. Verify amounts: subtotal = Auto + Home, 10% bundle discount, monthly and yearly totals
  const autoPremium = money(await page.getByRole('heading', { name: 'Auto Insurance' }).locator('xpath=following-sibling::*[1]').innerText());
  const homePremium = money(await page.getByRole('heading', { name: 'Home Insurance' }).locator('xpath=following-sibling::*[1]').innerText());
  const priceValue = (term: string) =>
    page.locator('dt', { hasText: new RegExp(`^${term}`) }).locator('xpath=following-sibling::dd[1]');
  const subtotal = money(await priceValue('Subtotal').innerText());
  const discount = money(await priceValue('Bundle discount').innerText());
  const totalText = await priceValue('Total').innerText();
  const [monthlyText, yearlyText] = totalText.split('·');
  const monthly = money(monthlyText);
  const yearly = money(yearlyText);
  expect(subtotal).toBeCloseTo(autoPremium + homePremium, 1);
  expect(discount).toBeCloseTo(subtotal * 0.1, 1);
  expect(monthly).toBeCloseTo(subtotal - discount, 1);
  expect(yearly).toBeCloseTo(monthly * 12, 0);

  // 11. Actions
  for (const name of ['Continue to checkout', 'Print quote', 'Start over', 'Recalculate']) {
    await expect(page.getByRole('button', { name })).toBeEnabled();
  }

  // 12-14. Checkout
  await page.getByRole('button', { name: 'Continue to checkout' }).click();
  await expect(page).toHaveURL(/\/checkout\/\d+/);

  // 13. Checkout page is consistent with the quote from step 9
  const main = page.getByRole('main');
  await expect(main.getByText(/^Quote #\d+ for Test User$/)).toBeVisible();
  await expect(main.getByText('Amount due today')).toBeVisible();
  await expect(main.getByText(`$${monthly.toFixed(2)}`, { exact: true })).toBeVisible();
  await expect(main.getByText('Auto Insurance')).toBeVisible();
  await expect(main.getByText(`$${autoPremium.toFixed(2)}/mo`, { exact: true })).toBeVisible();
  await expect(main.getByText('Home Insurance')).toBeVisible();
  await expect(main.getByText(`$${homePremium.toFixed(2)}/mo`, { exact: true })).toBeVisible();
  await expect(main.getByText('$1,000.00', { exact: true })).toBeVisible();
  await expect(main.getByText('10%', { exact: true })).toBeVisible();

  // 14. Embedded Stripe Checkout is present (TEST MODE); no payment is submitted
  await expect(page.locator('iframe[src*="js.stripe.com"]').first()).toBeAttached();
}
);

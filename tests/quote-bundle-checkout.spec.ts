import { test, expect } from '@playwright/test';

// TC-5217: Sign in, complete 5-step Auto + Home quote, verify bundle discount and continue to checkout.
// Login comes from the EMAIL and PASSWORD environment values; never hard-coded.
const BASE_URL = process.env.BASE_URL ?? 'https://insurancestack.vercel.app';
const EMAIL = process.env.EMAIL ?? '';
const PASSWORD = process.env.PASSWORD ?? '';

test.describe('TC-5217 Auto + Home quote with bundle discount', () => {
  test.beforeAll(() => {
    if (!EMAIL || !PASSWORD) {
      throw new Error('EMAIL and PASSWORD environment values are required');
    }
  });

  test('sign in, complete 5-step Auto + Home quote, verify bundle discount and continue to checkout', async ({ page }) => {
    test.setTimeout(120_000);

    // Step 1: sign-in page, Email & Password tab
    await page.goto(`${BASE_URL}/auth/sign-in`);
    await page.getByRole('tab', { name: 'Email & Password' }).click();
    await expect(page.getByRole('textbox', { name: 'Email' })).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Password' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Show password' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Forgot password?' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toBeVisible();

    // Step 2: sign in, land on the calculator, avatar menu shows the email
    await page.getByRole('textbox', { name: 'Email' }).fill(EMAIL);
    await page.getByRole('textbox', { name: 'Password' }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Sign In', exact: true }).click();
    await expect(page).toHaveURL(/\/quote-calculator/);
    await page.getByRole('button', { name: 'TE' }).click();
    await expect(page.getByRole('menu').getByText(EMAIL)).toBeVisible();
    await page.keyboard.press('Escape');

    // Step 3: About you
    await page.locator('#firstName').fill('Jane');
    await page.locator('#lastName').fill('Tester');
    await page.locator('#age').fill('35');
    await page.locator('#zipCode').fill('94105');
    await page.locator('#maritalStatus').selectOption('Single');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('heading', { name: 'What do you want to protect?' })).toBeVisible();

    // Step 4: Coverage - Auto and Home only
    const auto = page.getByRole('button', { name: /^Auto Liability/ });
    const home = page.getByRole('button', { name: /^Home Dwelling/ });
    const life = page.getByRole('button', { name: /^Life Term/ });
    const business = page.getByRole('button', { name: /^Business General/ });
    await auto.click();
    await home.click();
    await expect(auto).toHaveClass(/border-amber-400/);
    await expect(home).toHaveClass(/border-amber-400/);
    await expect(life).not.toHaveClass(/border-amber-400/);
    await expect(business).not.toHaveClass(/border-amber-400/);
    await expect(page.getByText('Bundle multiple policies to save up to 15%.')).toBeVisible();
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('heading', { name: 'Auto insurance' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Home insurance' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Life insurance' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Business insurance' })).toHaveCount(0);

    // Step 5: Details (Auto and Home, standard coverage)
    await page.locator('#vehicleYear').fill('2023');
    await page.locator('#vehicleMake').selectOption('Toyota');
    await page.locator('#annualMileage').fill('12000');
    await page.locator('#drivingRecord').selectOption('clean');
    await page.locator('#autoCoverageLevel').selectOption('standard');
    await page.locator('#homeValue').fill('350000');
    await page.locator('#yearBuilt').fill('2005');
    await page.locator('#squareFootage').fill('1800');
    await page.locator('#homeCoverageLevel').selectOption('standard');
    await page.getByRole('button', { name: 'Continue' }).click();

    // Step 6: Preferences - $1,000 deductible, Monthly; live summary
    await expect(page.getByRole('heading', { name: 'Deductible & payment preferences' })).toBeVisible();
    await page.locator('#deductible').selectOption('1000');
    await page.getByRole('radio', { name: /^Monthly/ }).check();
    const summary = page.locator('main').filter({ hasText: 'Quote summary' });
    await expect(summary.getByText('Jane Tester')).toBeVisible();
    await expect(summary.getByText('94105')).toBeVisible();
    await expect(summary.getByText('auto, home')).toBeVisible();
    await expect(summary.getByText('$1,000.00')).toBeVisible();

    // Step 7: Calculate quote (the app goes from Preferences straight to Calculate quote)
    await page.getByRole('button', { name: 'Calculate quote' }).click();
    await expect(page.getByRole('heading', { name: 'Your personalized quote' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Coverage breakdown' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Auto Insurance' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Home Insurance' })).toBeVisible();
    await expect(page.getByText('Newer vehicle')).toBeVisible();

    // Step 8: Totals from the test case (PRD sample values for default inputs)
    await expect(page.getByText('$198.13/mo')).toBeVisible();
    await expect(page.getByText('$162.26/mo')).toBeVisible();
    await expect(page.getByText('$360.39/mo')).toBeVisible();
    await expect(page.getByText('Bundle discount (10%)')).toBeVisible();
    await expect(page.getByText('$324.35/mo · $3,892.20/yr')).toBeVisible();
    await expect(page.getByText(/This is an estimated quote for demonstration purposes only/)).toBeVisible();

    // Step 9: Continue to checkout
    await page.getByRole('button', { name: 'Continue to checkout' }).click();
    await expect(page.getByText('Preparing checkout')).toBeVisible();
    await expect(page).toHaveURL(/\/checkout\/\d+/, { timeout: 30_000 });

    // Step 10: Checkout summary
    await expect(page.getByRole('heading', { name: 'Complete your payment' })).toBeVisible();
    await expect(page.getByText(/Quote #\d+ for Jane Tester/)).toBeVisible();
    await expect(page.getByText('Amount due today')).toBeVisible();
    await expect(page.getByText('$324.35', { exact: true })).toBeVisible();
    await expect(page.getByText('First month premium')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Coverage' })).toBeVisible();
    await expect(page.getByText(/Auto Insurance/)).toBeVisible();
    await expect(page.getByText(/Home Insurance/)).toBeVisible();
    await expect(page.getByText(/Deductible \$1,000\.00/)).toBeVisible();
    await expect(page.getByText(/Bundle discount 10%/)).toBeVisible();

    // Embedded Stripe Checkout (TEST MODE) lives in a Stripe-hosted frame
    await expect
      .poll(
        async () => {
          for (const frame of page.frames()) {
            if (frame.url().includes('embedded-checkout-inner')) {
              return (await frame.locator('body').innerText()).replace(/\s+/g, ' ');
            }
          }
          return '';
        },
        { timeout: 45_000 },
      )
      .toMatch(/TEST MODE.*Insurance Stack Premium.*Auto, Home — First month payment.*Email.*Card/);
  });
});

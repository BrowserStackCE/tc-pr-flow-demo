import { test, expect } from '@playwright/test';

// Credentials come from the environment (EMAIL, PASSWORD); never hard-code them.
const EMAIL = process.env.EMAIL;
const PASSWORD = process.env.PASSWORD;
const BASE_URL = process.env.BASE_URL ?? 'https://insurancestack.vercel.app';

// Parses "$1,234.56" / "-$34.86/mo" style text into a number of dollars.
const money = (text: string): number => {
  const m = text.replace(/,/g, '').match(/\$(\d+(?:\.\d+)?)/);
  if (!m) throw new Error(`No dollar amount in "${text}"`);
  return parseFloat(m[1]);
};

test('TC-E2E-001: sign in, build an Auto + Home quote with bundle discount, and continue to checkout', async ({ page }) => {
  test.setTimeout(120_000);
  expect(EMAIL, 'EMAIL env var must be set').toBeTruthy();
  expect(PASSWORD, 'PASSWORD env var must be set').toBeTruthy();

  const person = { first: 'Jane', last: 'Smith', age: '35', zip: '90210' };

  // Step 1: open "/" and click "Get a quote" -> redirected to sign-in
  await page.goto(`${BASE_URL}/`);
  await expect(page.getByText('This is a demo project. No real insurance is being sold.').first()).toBeVisible();
  await page.getByRole('banner').getByRole('link', { name: 'Get a quote' }).click();
  await expect(page).toHaveURL(/\/auth\/sign-in/);

  // Step 2: sign-in options, then Email & Password tab
  await expect(page.getByRole('button', { name: 'Sign in with GitHub' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Email', exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Email & Password' }).click();
  await expect(page.getByRole('textbox', { name: 'Email' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Password' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Show password' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Forgot password?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sign up' })).toBeVisible();

  // Step 3: sign in -> /quote-calculator, avatar menu shows email, Account settings, Sign out
  await page.getByRole('textbox', { name: 'Email' }).fill(EMAIL!);
  await page.getByRole('textbox', { name: 'Password' }).fill(PASSWORD!);
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page).toHaveURL(/\/quote-calculator/);
  await page.getByRole('banner').getByRole('button', { name: /^[A-Z]{1,3}$/ }).click();
  const menu = page.getByRole('menu');
  await expect(menu).toContainText(EMAIL!);
  await expect(menu.getByRole('menuitem', { name: 'Account settings' })).toBeVisible();
  await expect(menu.getByRole('menuitem', { name: 'Sign out' })).toBeVisible();
  await page.keyboard.press('Escape');

  // Step 4: About you
  await expect(page.getByRole('heading', { name: 'Tell us about yourself' })).toBeVisible();
  await page.getByRole('textbox', { name: 'First name *' }).fill(person.first);
  await page.getByRole('textbox', { name: 'Last name *' }).fill(person.last);
  await page.getByRole('spinbutton', { name: 'Age *' }).fill(person.age);
  await page.getByRole('textbox', { name: 'ZIP code *' }).fill(person.zip);
  await page.getByRole('combobox', { name: 'Marital status' }).selectOption('Single');
  await page.getByRole('button', { name: 'Continue' }).click();

  // Step 5: Coverage - Auto and Home only
  await expect(page.getByRole('heading', { name: 'What do you want to protect?' })).toBeVisible();
  const autoCard = page.getByRole('button', { name: /^Auto/ });
  const homeCard = page.getByRole('button', { name: /^Home/ });
  const lifeCard = page.getByRole('button', { name: /^Life/ });
  const businessCard = page.getByRole('button', { name: /^Business/ });
  await autoCard.click();
  await homeCard.click();
  // Selected cards carry the amber ring styling; unselected ones do not.
  await expect(autoCard).toHaveClass(/ring-amber-400/);
  await expect(homeCard).toHaveClass(/ring-amber-400/);
  await expect(lifeCard).not.toHaveClass(/ring-amber-400/);
  await expect(businessCard).not.toHaveClass(/ring-amber-400/);
  await expect(page.getByText('Bundle multiple policies to save up to 15%.')).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();

  // Step 6: Details (Auto)
  await expect(page.getByRole('heading', { name: 'Coverage details' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Auto insurance' })).toBeVisible();
  await page.getByRole('spinbutton', { name: 'Vehicle year *' }).fill('2023');
  await page.getByRole('combobox', { name: 'Vehicle make *' }).selectOption('Toyota');
  await page.getByRole('spinbutton', { name: 'Annual mileage' }).fill('12000');
  await page.getByRole('combobox', { name: 'Driving record' }).selectOption({ label: 'Clean — no violations' });
  await page.getByRole('combobox', { name: 'Coverage level' }).first().selectOption({ label: 'Standard (collision + comprehensive)' });

  // Step 7: Details (Home) - only Auto and Home sections are shown
  await expect(page.getByRole('heading', { name: 'Home insurance' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Life insurance' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Business insurance' })).toHaveCount(0);
  await page.getByRole('spinbutton', { name: 'Estimated home value *' }).fill('350000');
  await page.getByRole('spinbutton', { name: 'Year built' }).fill('2005');
  await page.getByRole('spinbutton', { name: 'Square footage *' }).fill('1800');
  await page.getByRole('combobox', { name: 'Coverage level' }).last().selectOption('Standard');
  await page.getByRole('button', { name: 'Continue' }).click();

  // Step 8: Preferences - deductible $1,000, Monthly, live summary
  await expect(page.getByRole('heading', { name: 'Deductible & payment preferences' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Deductible amount' }).selectOption({ label: '$1,000 (standard)' });
  await page.getByRole('radio', { name: /^Monthly/ }).check();
  const summary = page.getByRole('main');
  await expect(summary).toContainText(`${person.first} ${person.last}`);
  await expect(summary).toContainText(person.zip);
  await expect(summary).toContainText(/auto, home/i);
  await expect(summary).toContainText('$1,000');

  // Step 9: Calculate quote -> premium, per-policy breakdown, rating factor, bundle discount, disclaimer
  await page.getByRole('button', { name: 'Calculate quote' }).click();
  await expect(page.getByRole('heading', { name: 'Your personalized quote' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Coverage breakdown' })).toBeVisible();
  const autoSection = page.getByRole('heading', { name: 'Auto Insurance', level: 4 });
  const homeSection = page.getByRole('heading', { name: 'Home Insurance', level: 4 });
  await expect(autoSection).toBeVisible();
  await expect(homeSection).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'Newer vehicle' })).toContainText('+12%');
  await expect(page.getByText('10% bundle discount applied')).toBeVisible();
  await expect(page.getByText(/estimated quote for demonstration purposes only/)).toBeVisible();

  // Step 10: verify the quote maths from independently computed values
  const priceText = await page.getByRole('main').innerText();
  const autoMonthly = money(priceText.match(/Auto Insurance\s+(\$[\d,.]+)\/mo/)![1]);
  const homeMonthly = money(priceText.match(/Home Insurance\s+(\$[\d,.]+)\/mo/)![1]);
  const subtotalShown = money(priceText.match(/Subtotal\s+(\$[\d,.]+)\/mo/)![1]);
  const discountShown = money(priceText.match(/Bundle discount \(10%\)\s+-(\$[\d,.]+)\/mo/)![1]);
  const totalText = priceText.match(/Total\s+(\$[\d,.]+\/mo · \$[\d,.]+\/yr)/)![1];
  const [monthlyShown, yearlyShown] = totalText.split('·').map(money);

  const expectedSubtotal = autoMonthly + homeMonthly;
  const expectedDiscount = expectedSubtotal * 0.1;
  const expectedMonthly = expectedSubtotal - expectedDiscount;
  expect(subtotalShown).toBeCloseTo(expectedSubtotal, 1);
  expect(discountShown).toBeCloseTo(expectedDiscount, 1);
  expect(monthlyShown).toBeCloseTo(expectedMonthly, 1);
  expect(yearlyShown).toBeCloseTo(monthlyShown * 12, 1);
  for (const name of ['Continue to checkout', 'Print quote', 'Start over', 'Recalculate']) {
    await expect(page.getByRole('button', { name })).toBeVisible();
  }

  // Step 11: Continue to checkout -> quote persisted, navigates to /checkout/{quoteId}
  await page.getByRole('button', { name: 'Continue to checkout' }).click();
  await expect(page).toHaveURL(/\/checkout\/\d+/);
  const quoteId = page.url().match(/\/checkout\/(\d+)/)![1];

  // Step 12: checkout page matches the quote (do not submit payment)
  await expect(page.getByRole('heading', { name: 'Complete your payment' })).toBeVisible();
  await expect(page.getByText(`Quote #${quoteId} for ${person.first} ${person.last}`)).toBeVisible();
  await expect(page.getByText('First month premium')).toBeVisible();
  const main = page.getByRole('main');
  await expect(main).toContainText(`$${monthlyShown.toFixed(2)}`);
  await expect(main.getByRole('listitem').filter({ hasText: 'Auto Insurance' })).toContainText(`$${autoMonthly.toFixed(2)}/mo`);
  await expect(main.getByRole('listitem').filter({ hasText: 'Home Insurance' })).toContainText(`$${homeMonthly.toFixed(2)}/mo`);
  await expect(main).toContainText(/Deductible\s*\$1,000\.00/);
  await expect(main).toContainText(/Bundle discount\s*10%/);

  // Step 13: embedded Stripe Checkout (TEST MODE) loads - no payment submitted
  await expect.poll(() => page.frames().some((f) => /embedded-checkout-inner/.test(f.url())), { timeout: 30_000 }).toBe(true);
  const stripeFrame = page.frames().find((f) => /embedded-checkout-inner/.test(f.url()))!;
  await expect(stripeFrame.getByText('Test Mode', { exact: false }).first()).toBeVisible({ timeout: 30_000 });
  await expect(stripeFrame.getByRole('heading', { name: 'Insurance Stack Premium' })).toBeVisible();
  await expect(stripeFrame.getByText('Auto, Home — First month payment')).toBeVisible();
  await expect(stripeFrame.getByRole('textbox', { name: 'Email' })).toBeVisible();
  await expect(stripeFrame.getByRole('heading', { name: 'Payment method' })).toBeVisible();
  await expect(stripeFrame.getByText('Card', { exact: true })).toBeVisible();
});

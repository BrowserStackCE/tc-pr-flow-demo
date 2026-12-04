# E2E: Sign in, build an Auto + Home quote, verify bundle discount, continue to checkout

**Source:** PRD.md (sections 5.2, 5.3, 5.4, 6)
**Type:** End-to-end, primary journey

## Preconditions
- Insurance Stack web app is reachable; the demo-disclaimer banner is visible.
- A registered user exists. Credentials come from `.env` (`EMAIL`, `PASSWORD`); never hard-code or commit them.
- User is signed out and starts on `/`.
- Stripe is in TEST MODE; no real payment is made.

## Steps and expected results

| # | Step | Expected result |
|---|------|-----------------|
| 1 | Open `/` and click **Get a quote** in the header. | User is taken to the sign-in flow (`/auth/sign-in`) because the calculator requires authentication. |
| 2 | On `/auth/sign-in`, select the **Email & Password** tab. Verify email, password (with show/hide toggle), "Forgot password?" link, **Sign In** button and "Sign up" link are present. | Tab is active and all listed controls are visible. |
| 3 | Enter `EMAIL` and `PASSWORD`, click **Sign In**. | User is redirected to `/quote-calculator`. Header shows the avatar (initials); its menu shows the user's email with **Account settings** and **Sign out**. |
| 4 | Step 1 **About you**: enter First name, Last name, Age, ZIP code; choose a Marital status (e.g. Single). Click **Continue**. | Progress indicator shows step 1 complete; wizard advances to **Coverage**. |
| 5 | Step 2 **Coverage**: select **Auto** and **Home** cards only. Note the copy "Bundle multiple policies to save up to 15%." Click **Continue**. | Auto and Home are shown as selected; Life and Business are not. Wizard advances to **Details**. |
| 6 | Step 3 **Details** (Auto): choose vehicle year and make (e.g. Toyota), leave mileage as default, driving record **Clean**, coverage level **Standard**. | Auto fields accept input; required (*) fields are filled. |
| 7 | Step 3 **Details** (Home): set estimated home value `350000`, year built, square footage, coverage level **Standard**. Click **Continue**. | Only Auto and Home sections are shown (no Life/Business). Wizard advances to **Preferences**. |
| 8 | Step 4 **Preferences**: choose deductible **$1,000** (standard) and payment frequency **Monthly**. Review the live quote summary. Click **Continue**. | Summary shows the applicant name, ZIP, coverage types "Auto, Home" and deductible $1,000. Wizard advances to **Your quote**. |
| 9 | Step 5 **Your quote**: click **Calculate quote**. | An estimated premium is shown with a per-policy breakdown (Auto and Home) including rating factors (e.g. vehicle age factor), a subtotal, a **bundle discount**, and the total per month and per year, plus the estimate disclaimer. |
| 10 | Verify the amounts. | Subtotal = Auto premium + Home premium. Bundle discount = 10% of subtotal (two policies). Total/month = subtotal − discount. Total/year = monthly total × 12. (PRD sample: $198.13 + $162.26 = $360.39; −10% = $324.35/mo; $3,892.20/yr. Exact figures depend on inputs.) |
| 11 | Verify actions available: **Continue to checkout**, Print quote, Start over, Recalculate. | All four actions are visible and enabled. |
| 12 | Click **Continue to checkout**. | "Preparing checkout…" is shown, then the user lands on `/checkout/{quoteId}` (e.g. `/checkout/109`) with a quote number assigned. |
| 13 | Review the checkout page. | Page shows the quote number, customer name, amount due today (first-month premium), coverage line items for Auto and Home, deductible, and the bundle discount, consistent with the quote from step 9. |
| 14 | Review the embedded Stripe Checkout (TEST MODE). Do **not** submit payment. | Stripe form is shown for "Insurance Stack Premium — Auto, Home — First month payment" with an email field, card entry and express checkout options. Amount matches the amount due today. |

## Postconditions
- A quote record exists with the assigned quote number; no payment is taken.
- User remains signed in.

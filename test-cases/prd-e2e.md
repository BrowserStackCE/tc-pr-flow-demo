# TC-E2E-001: Sign in, build an Auto + Home quote with bundle discount, and continue to checkout

**Source:** PRD.md (FR-7 to FR-13, sections 5.3, 5.4, 6)
**Type:** End-to-end, primary journey
**Priority:** High

## Preconditions

1. Insurance Stack web app is reachable and the demo-disclaimer banner is visible.
2. A registered user exists; credentials are supplied via `.env` (`EMAIL`, `PASSWORD`). Never commit them.
3. The browser is signed out (no active session).
4. Stripe is in TEST MODE; no real card is used and no payment is submitted.

## Steps and Expected Results

| # | Step | Expected result |
|---|------|-----------------|
| 1 | Open `/` and click "Get a quote" in the header. | User is directed to `/auth/sign-in` (the quote calculator requires sign-in). |
| 2 | On the sign-in page, verify the options, then select the **Email & Password** tab. | GitHub, Google, Email (passwordless) and Email & Password tabs are shown. The Email & Password tab shows email, password (with show/hide toggle), "Forgot password?" link, "Sign In" button and "Sign up" link. |
| 3 | Enter `EMAIL` and `PASSWORD` from `.env` and click **Sign In**. | Sign-in succeeds and the user is redirected to `/quote-calculator`. The header shows the avatar with initials; its menu shows the user's email, **Account settings** and **Sign out**. |
| 4 | **Step 1 – About you:** enter First name, Last name, Age, ZIP code (all required), select a Marital status (e.g. Single), click **Continue**. | Progress indicator shows step 1 complete and advances to step 2. |
| 5 | **Step 2 – Coverage:** select the **Auto** and **Home** cards only, then click **Continue**. | Both cards show as selected; the copy "Bundle multiple policies to save up to 15%." is visible. Advances to step 3. |
| 6 | **Step 3 – Details (Auto):** set vehicle year, make (e.g. Toyota), annual mileage, driving record = Clean, coverage level = Standard. | Auto fields accept input; required fields (*) are filled. |
| 7 | **Step 3 – Details (Home):** set estimated home value = $350,000, year built, square footage, coverage level = Standard, then click **Continue**. | Only Auto and Home detail sections are shown (no Life/Business). Advances to step 4. |
| 8 | **Step 4 – Preferences:** select deductible $1,000 (standard) and payment frequency Monthly. Review the live quote summary. | Summary shows applicant name, ZIP, coverage types "Auto, Home" and deductible $1,000. Click **Continue** to advance to step 5. |
| 9 | **Step 5 – Your quote:** click **Calculate quote**. | An estimated premium is shown with a per-policy breakdown for Auto and Home, including rating factors (e.g. vehicle age factor), a subtotal, a **bundle discount**, total per month and per year, and the estimates-only disclaimer. |
| 10 | Verify the quote maths. | Bundle discount is 10% of the subtotal (two policies). Total/month = subtotal minus discount; total/year = total/month x 12. (Reference sample: $198.13 + $162.26 = $360.39, -10% = $324.35/mo, $3,892.20/yr; inputs differing from the sample give different amounts, but the same relationships hold.) Actions **Continue to checkout**, Print quote, Start over and Recalculate are available. |
| 11 | Click **Continue to checkout**. | "Preparing checkout…" is shown, the quote is persisted with a quote number, and the browser navigates to `/checkout/{quoteId}`. |
| 12 | Review the checkout page. | Page shows the quote number, customer name, amount due today (first-month premium), Auto and Home line items, deductible ($1,000) and the bundle discount; these match the quote from step 9/10. |
| 13 | Review the embedded Stripe Checkout (do NOT submit payment). | Stripe TEST MODE checkout loads with product "Insurance Stack Premium — Auto, Home — First month payment", an email field, card entry and express checkout, and the currency toggle (INR/USD). |

## Postconditions

- A quote record exists for the signed-in user. No payment is made.

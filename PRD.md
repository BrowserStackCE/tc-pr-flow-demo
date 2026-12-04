# Product Requirements Document — Insurance Stack

## 1. Overview
Insurance Stack is a web platform that brings **auto, home, life and business** insurance together in one place. Users browse products, sign in, build a personalised quote through a multi-step calculator, and pay the first month's premium through an embedded Stripe checkout (test mode).

**Tagline:** "Coverage that stacks in your favor."
**Social proof (marketing claims):** 50K+ policyholders, $2B+ claims paid, 4.9 rating, 24/7 support.

## 2. Goals
- Let visitors get a personalised insurance estimate in under two minutes.
- Encourage multi-policy bundling ("stack savings").
- Convert an accepted quote into a first-month payment.

## 3. Target Users
| Persona | Need |
|---|---|
| Individual / household shopper | Compare and bundle auto, home and life cover |
| Small business owner | General liability and property protection |
| Returning policyholder | Sign in, manage account |

## 4. Information Architecture
| Route | Purpose |
|---|---|
| `/` | Marketing landing page (hero, products, how it works, why us, contact/footer) |
| `/auth/sign-in` | Authentication |
| `/quote-calculator` | 5-step quote wizard (requires sign-in; sign-in redirects here) |
| `/checkout/{quoteId}` | Payment page (e.g. `/checkout/109`) |

**Global header:** demo-disclaimer banner, logo, nav (Products, How it works, Why us, Contact — in-page anchors), "Get a quote" CTA, and, when signed in, an avatar menu showing the user's email with **Account settings** and **Sign out**.

**Footer columns:** Products (Auto, Home, Life, Business), Company (About us, Claims, Careers), Legal (Privacy policy, Terms of service). *(Claims/Careers link to the contact anchor; Privacy/Terms are placeholder `#` links.)*

## 5. Functional Requirements

### 5.1 Landing page
- FR-1 Hero with headline, "Get your free quote" (→ quote calculator) and "Explore products" (→ products section).
- FR-2 Stats strip: 50K+, $2B+, 4.9, 24/7.
- FR-3 "Protection for every layer of life" product cards: Auto, Home, Life, Business.
- FR-4 "Why Insurance Stack": Stacked coverage, Claims in days not weeks, Transparent pricing, Dedicated advisors.
- FR-5 "Covered in three simple steps": Tell us about you → Compare tailored options → Get covered instantly.
- FR-6 Closing CTA "Ready to build your stack?" with "Start your free quote" (→ sign-in).

### 5.2 Authentication
- FR-7 Sign-in page offers: GitHub OAuth, Google OAuth, passwordless **Email** (send email), and **Email & Password** tabs.
- FR-8 Email & Password tab: email, password with show/hide toggle, "Forgot password?" link, "Sign In" button; "Sign up" link for new accounts.
- FR-9 Successful sign-in redirects to `/quote-calculator`.
- FR-10 Signed-in state shows avatar (initials) and email in header menu; Sign out available.

### 5.3 Quote calculator (5 steps, with progress indicator and Back/Continue)
1. **About you** — First name*, Last name*, Age*, ZIP code*, Marital status (Single/Married/Divorced/Widowed).
2. **Coverage** — multi-select cards: Auto, Home, Life, Business. Copy: "Bundle multiple policies to save up to 15%."
3. **Details** — per selected policy:
   - Auto: vehicle year*, make* (Toyota, Honda, Ford, Chevrolet, Tesla, BMW, Mercedes-Benz, Other), annual mileage, driving record (Clean / Minor / Major), coverage level (Liability only / Standard / Comprehensive).
   - Home: estimated home value*, year built, square footage*, coverage level.
   - (Life and Business fields not exercised in exploration.)
4. **Preferences** — deductible ($500, $1,000 standard, $1,500 = 5% savings, $2,500 = 8% savings); payment frequency (Monthly, or Annual = save 5%); live quote summary (applicant, ZIP, coverage types, deductible).
5. **Your quote** — "Calculate quote" produces estimated premium, per-policy breakdown with rating factors (e.g. "Newer vehicle +12%"), subtotal, **bundle discount** (10% for 2 policies observed), total per month and per year, disclaimer. Actions: **Continue to checkout**, Print quote, Start over, Recalculate.

Observed sample: Auto standard $198.13 + Home standard ($350,000) $162.26 = $360.39 subtotal, −10% = **$324.35/mo ($3,892.20/yr)**.

### 5.4 Checkout
- FR-11 "Continue to checkout" persists the quote (assigned a quote number, e.g. #109) and shows "Preparing checkout…".
- FR-12 Checkout page shows quote number, customer name, amount due today (first month premium), coverage line items, deductible and bundle discount.
- FR-13 Embedded **Stripe Checkout** (TEST MODE), product "Insurance Stack Premium — Auto, Home — First month payment"; email field, card entry, express checkout; currency toggle (INR/USD) with a 4% conversion fee for non-USD; redirect on completion.

## 6. Business Rules
- Bundle discount applies when multiple coverage types are selected (10% observed for two; marketing says up to 15%).
- Higher deductible reduces premium (5% / 8% savings tiers); annual payment gives an additional 5% discount.
- Vehicle age and home value are rating factors.
- Quotes are estimates only; no coverage is bound until application and policy documents.

## 7. Non-Functional Requirements
- Responsive web app (Next.js-style app hosted on Vercel *(inferred)*).
- Stripe test keys only; no real payment. Demo banner visible on every page.
- Accessibility: labelled form fields, progress `nav` landmark, tab roles on sign-in — to be verified with an a11y audit.

## 8. Observations / Open Questions
- Required fields (marked `*`) in the details step appeared **pre-populated with defaults** (e.g. home value $350,000), so the wizard advanced without user input; confirm intended defaults vs. missing validation.
- Footer Privacy policy / Terms links are placeholders; Claims and Careers point to the contact anchor.
- Contact section behaviour and Account settings content were not explored.
- Life and Business detail forms, "Print quote", "Recalculate", annual-payment pricing, OAuth and passwordless sign-in were not exercised.
- Payment submission was intentionally not performed.

## 9. Success Metrics (proposed)
- Quote completion rate (step 1 → step 5).
- Quote → checkout conversion.
- Average policies per quote (bundle rate).
- Sign-in success rate by method.

## 10. Test Data
Credentials are supplied via `.env` (`EMAIL`, `PASSWORD`); never commit them.

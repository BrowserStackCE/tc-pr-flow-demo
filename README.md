# Mumbai Meetup — Insurance Stack E2E Tests

End-to-end tests for **Insurance Stack**, a web platform for auto, home, life and business insurance (landing page, sign-in, 5-step quote calculator and Stripe test-mode checkout). See [PRD.md](PRD.md) for the full product requirements.

Tests are written with [Playwright](https://playwright.dev/) and can be run locally or on BrowserStack via the `browserstack-node-sdk`. Percy (`@percy/playwright`) is available for visual testing.

## Project structure

```
.
├── tests/
│   ├── example.spec.ts      # Playwright sample test
│   └── sign-in.spec.ts      # Sign-in page: auth options and tabs
├── playwright.config.ts     # Playwright config (chromium, firefox, webkit)
├── browserstack.yml         # BrowserStack SDK config (platforms, reporting, Local)
├── PRD.md / PRD.pdf         # Product requirements
└── package.json
```

## Prerequisites

- Node.js 18+ and npm
- A BrowserStack account (only for cloud runs)

## Setup

```bash
npm install
npx playwright install
```

### Environment variables

Create a `.env` file (git-ignored — never commit credentials):

```
EMAIL=<test user email>
PASSWORD=<test user password>
```

Optional:

| Variable | Purpose | Default |
|---|---|---|
| `BASE_URL` | Application under test (tests use relative URLs such as `/auth/sign-in`, so set `baseURL` in `playwright.config.ts` or use the app's URL) | — |
| `BROWSERSTACK_USERNAME` | BrowserStack username | — |
| `BROWSERSTACK_ACCESS_KEY` | BrowserStack access key | — |

Load them into your shell before running tests:

```bash
set -a; source .env; set +a
```

## Running tests locally

```bash
npx playwright test                          # all tests, all browsers
npx playwright test --project=chromium       # a single browser
npx playwright test tests/sign-in.spec.ts    # a single file
npx playwright test --ui                     # interactive UI mode
npx playwright show-report                   # open the HTML report
```

## Running on BrowserStack

Set `BROWSERSTACK_USERNAME` and `BROWSERSTACK_ACCESS_KEY` (or fill them in `browserstack.yml`), then:

```bash
npx browserstack-node-sdk playwright test
```

Platforms (desktop Chrome/Edge and a Samsung Galaxy S22 Ultra), build name, parallels and BrowserStack Local are configured in `browserstack.yml`. Results appear on the [BrowserStack Automate dashboard](https://automation.browserstack.com).

## Test Companion workflow

Tests in this repo are created and maintained with BrowserStack **Test Companion** in the IDE:

1. **Requirements** — [PRD.md](PRD.md) describes the product, functional requirements and open questions; it is the source for test ideas.
2. **Test cases** — Test Companion drafts test cases from the PRD (or by exploring the app) and reviews them in the Test Cases panel. Approved cases are added to BrowserStack Test Management (project "Mumbai Connect Dec 4", folder `automation`).
3. **Automation** — Test Companion turns a test case into a Playwright spec under `tests/`, grounding locators in the real page (role/label/id based) and asserting on specific element text and state. Test case IDs are kept in test titles (e.g. `... T006`) to link specs back to cases.
4. **Run and fix** — Test Companion runs the spec, analyses failures, fixes locators or flows, and re-runs until green. The same specs run on BrowserStack via `browserstack-node-sdk`.
5. **Report** — Results appear in the Playwright HTML report and the BrowserStack Automate / Test Reporting dashboard.

Typical prompts: "Generate test cases for the quote calculator from PRD.md", "Automate TC-123", "Fix the failing sign-in test".

## Current coverage

- **Sign-in page** (`tests/sign-in.spec.ts`): GitHub/Google buttons, Email and Email & Password tabs, password show/hide, "Forgot password?" and "Sign up" links.

## Notes

- Checkout uses Stripe **test mode** only; no real payments are made.
- CI runs retry twice and use a single worker (`CI` env var).

# Salesforce Lead Management - Playwright Test Suite

End-to-end test suite for Salesforce Lightning Experience, covering Lead lifecycle operations and Lead-to-Opportunity conversion flows. Built with Playwright and TypeScript.

## Table of Contents

- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Environment Variables](#environment-variables)
- [Installation](#installation)
- [Authentication](#authentication)
- [Running Tests](#running-tests)
- [Test Coverage](#test-coverage)
- [Architecture](#architecture)
- [Page Objects](#page-objects)
- [Data Builders](#data-builders)
- [Fixtures](#fixtures)
- [Network Response Assertions](#network-response-assertions)
- [Troubleshooting](#troubleshooting)

---

## Project Structure

```
├── playwright.config.ts              # Playwright configuration (browsers, timeouts, tracing)
├── playwright.global-setup.ts        # Global setup — authenticates each browser before tests run
├── tsconfig.json
├── package.json
│
├── src/
│   ├── framework/
│   │   ├── api/
│   │   │   └── clients/
│   │   │       └── gmail.client.ts   # Gmail API client for MFA verification codes
│   │   ├── auth/
│   │   │   └── salesforce-auth.ts    # Salesforce login + MFA handling + storage state
│   │   ├── core/
│   │   │   └── config/
│   │   │       └── env.ts            # Environment variable helpers
│   │   └── data/
│   │       └── builders/
│   │           └── lead.builder.ts   # Test data builder for Lead records
│   │
│   ├── interfaces/
│   │   └── salesforce.interface.ts   # Shared TypeScript types for Salesforce payloads
│   │
│   └── pages/
│       ├── base.page.ts              # Base page class — shared Lightning utilities
│       ├── sales-app.page.ts         # Sales app navigation (App Launcher, Leads tab)
│       ├── leads-list.page.ts        # Leads list view (new, click, wait, assert)
│       ├── lead-details.page.ts      # Lead detail page (verify fields, edit, convert, delete)
│       └── components/
│           ├── lead-form.component.ts          # Lead creation/edit form
│           └── lead-convert-modal.component.ts # Lead conversion dialog
│
├── tests/
│   ├── assessment.spec.ts            # Test specifications
│   ├── fixtures/
│   │   └── assessment.fixture.ts     # Custom Playwright fixtures (page objects)
│   └── helpers/
│       └── assessment-helpers.ts     # Network response wait functions + payload extractors
│
└── playwright/
    └── .auth/                        # Browser-specific storage state files (gitignored)
```

## Prerequisites

- **Node.js** >= 18
- **npm** >= 9
- A Gmail account configured with OAuth2 credentials (used to retrieve Salesforce MFA verification codes)
- Access to the target Salesforce org

## Environment Variables

Create a `.env` file in the project root. You can copy `.env.example` as a starting point:

```bash
cp .env.example .env
```

Then fill in your actual values:

```env
# Salesforce credentials
SALESFORCE_USERNAME=your-salesforce-username@example.com
SALESFORCE_PASSWORD=your-salesforce-password
SALESFORCE_LOGIN_URL=https://your-org.develop.my.salesforce.com
SALESFORCE_BASE_URL=https://your-org.develop.lightning.force.com

# Gmail OAuth2 credentials (used for Salesforce MFA verification codes)
GMAIL_CLIENT_ID=your-google-oauth2-client-id
GMAIL_CLIENT_SECRET=your-google-oauth2-client-secret
GMAIL_REDIRECT_URI=your-google-oauth2-redirect-uri
GMAIL_REFRESH_TOKEN=your-google-oauth2-refresh-token
GMAIL_USER_ID=me
```

| Variable | Required | Description |
|---|---|---|
| `SALESFORCE_USERNAME` | Yes | Salesforce login username |
| `SALESFORCE_PASSWORD` | Yes | Salesforce login password |
| `SALESFORCE_LOGIN_URL` | Yes | Salesforce My Domain login URL (classic domain) |
| `SALESFORCE_BASE_URL` | Yes | Salesforce Lightning Experience base URL |
| `GMAIL_CLIENT_ID` | Yes | Google OAuth2 client ID |
| `GMAIL_CLIENT_SECRET` | Yes | Google OAuth2 client secret |
| `GMAIL_REDIRECT_URI` | Yes | Google OAuth2 redirect URI |
| `GMAIL_REFRESH_TOKEN` | Yes | Google OAuth2 refresh token with Gmail read/modify scope |
| `GMAIL_USER_ID` | No | Gmail user ID. Defaults to `me` |

These credentials are used by the `GmailClient` to poll for Salesforce verification emails during MFA challenges.

## Installation

```bash
npm install
npx playwright install --with-deps
```

## Authentication

Authentication is handled automatically. Here's what happens behind the scenes:

1. **Global setup** runs before any test. For each configured browser (Chromium, Firefox, WebKit), it checks whether a storage state file already exists at `playwright/.auth/<browser>.json`.
2. If no storage state exists, it launches the browser, navigates to the Salesforce login page, enters credentials, and handles MFA by polling Gmail for a verification code.
3. The authenticated session is saved as a storage state file.
4. Each test reuses that stored session — no repeated logins unless the session expires.

If a session becomes stale, delete the corresponding file under `playwright/.auth/` and run the tests again. The global setup will re-authenticate.

## Running Tests

Run against a single browser:

```bash
npm run test:chromium
npm run test:firefox
npm run test:webkit
```

Run all browsers sequentially:

```bash
npm run test:sequential
```

Run a specific test by name:

```bash
npx playwright test --project=chromium --grep "Lead Creation"
npx playwright test --project=chromium --grep "Opportunity Conversion"
```

Open the HTML report after a run:

```bash
npx playwright show-report
```

### Configuration Highlights

| Setting | Value | Notes |
|---|---|---|
| Timeout | 120 seconds | Salesforce pages can be slow to load |
| Expect timeout | 10 seconds | For individual assertions |
| Workers | 1 | Sequential execution — single shared Salesforce session (see [Scaling & Parallelization](#scaling--parallelization)) |
| Parallel | On | `fullyParallel: true` — ready for parallel execution when workers are increased |
| Trace | Always on | Available in the HTML report for every test |
| Video | On failure | Recorded only when a test fails |
| Screenshot | On failure | Captured only when a test fails |
| Viewport | 2700 x 1200 | Wide viewport to avoid responsive layout issues in Salesforce Lightning |

## Test Coverage

### Lead Creation & Management

Creates a new Lead with randomized data, verifies the detail page, edits the Lead status, then cleans up by deleting it.

Steps:
1. Navigate to the Sales app and open the Leads tab
2. Create a new Lead with all fields populated (name, phone, email, company, etc.)
3. Intercept the `createRecord` network response and validate the returned Lead ID matches the Salesforce 18-character ID format (`00Q...`)
4. Verify all Lead details are displayed correctly on the detail page
5. Edit the Lead status from "Working - Contacted" to "Closed - Converted"
6. Verify the status update is reflected
7. Delete the Lead and confirm it's removed from the list

### Lead to Opportunity Conversion

Creates a Lead and converts it into an Account and Opportunity, verifying both the API responses and the resulting UI state.

Steps:
1. Navigate to the Sales app, create a new Lead
2. Open the Convert dialog, fill in the Account and Opportunity names
3. Intercept two network responses during conversion:
   - `convertLead` — confirms the conversion API call succeeded (HTTP 200)
   - `RecordLayoutBroker.getRecordAndLayout` — the post-conversion payload containing the new Opportunity and Account records
4. Extract and assert that both `Opportunity.Id` and `Account.Id` exist in the response payload
5. Verify the conversion success dialog appears
6. Navigate back to the Leads list, open the converted Lead
7. Verify the Account name and Opportunity are visible on the detail page
8. Clean up by deleting the converted Lead

## Architecture

### Page Objects

Each Salesforce page or UI component is represented by a class under `src/pages/`. Locators are defined once in the constructor, and public methods expose user-facing actions.

| Class | File | Responsibility |
|---|---|---|
| `SalesAppPage` | `sales-app.page.ts` | App Launcher, Sales app navigation, Leads tab |
| `LeadsListPage` | `leads-list.page.ts` | Leads list view — create new, find by name, assert visibility |
| `LeadDetailsPage` | `lead-details.page.ts` | Lead detail page — verify fields, phone numbers, status, edit, convert, delete |
| `LeadFormComponent` | `components/lead-form.component.ts` | The Lead creation/edit form — fill fields, select dropdowns, save |
| `LeadConvertModal` | `components/lead-convert-modal.component.ts` | Conversion dialog — fill Account/Opportunity names, click Convert, handle success |

All page objects extend `BasePage` (`base.page.ts`), which provides the shared `page` reference and a `waitForLightningReady()` utility for handling Salesforce Lightning spinners. This avoids duplicating the `page` property across every class and gives a single place to add cross-cutting page utilities as the framework grows.

Components (form, modal) are separated from full pages because they appear as overlays on different pages and aren't bound to a single URL.

### Scaling & Parallelization

The config has `fullyParallel: true` but `workers: 1`. This means Playwright is *ready* for parallelism — the constraint is the single shared Salesforce session, not the framework.

To scale to multiple workers:

1. **Isolated orgs per worker** — each worker would need its own Salesforce sandbox or scratch org so test data doesn't collide across workers.
2. **Per-worker credentials** — `SALESFORCE_USERNAME`, `SALESFORCE_PASSWORD`, and `SALESFORCE_BASE_URL` would become arrays or use `testInfo.parallelIndex` to select a credential set.
3. **Per-worker storage state** — the global setup already generates per-browser state files. This pattern extends naturally to per-worker state files by including the worker index in the filename.
4. **Increase workers** — once isolation is in place, bump `workers` to the number of available orgs.

### Data Builders

The `LeadDataBuilder` class generates randomized Lead data using faker. This keeps test data creation consistent and avoids scattered `faker.*` calls in test files.

```typescript
const lead = new LeadDataBuilder().build();
// lead.firstName, lead.lastName, lead.company, lead.email, etc.
```

### Fixtures

Custom Playwright fixtures are defined in `tests/fixtures/assessment.fixture.ts` using `test.extend()`. Each page object is instantiated once per test and injected via destructuring:

```typescript
test('Lead Creation & Management', async ({
  page, salesApp, leadsList, leadForm, leadDetails,
}, testInfo) => {
  // page objects are ready to use
});
```

Available fixtures: `salesApp`, `leadsList`, `leadForm`, `leadDetails`, `leadConvertModal`.

### Network Response Assertions

The framework intercepts Salesforce Aura framework network calls to validate backend behavior alongside UI checks. Helper functions in `tests/helpers/assessment-helpers.ts` set up `page.waitForResponse()` promises that resolve when specific endpoints return HTTP 200:

- `waitForLeadCreateResponse` — listens for the `createRecord` POST
- `waitForLeadConvertResponse` — listens for the `convertLead` POST
- `waitForLeadConvertRecordLayoutResponse` — listens for the `RecordLayoutBroker.getRecordAndLayout` POST

Response payloads are then parsed to extract Salesforce record IDs using `findRecordByEntityName()` and `extractSalesforceRecordId()`, which recursively traverse the Aura response structure.

## Troubleshooting

**Tests fail at login with "Problem Verifying Your Identity"**
Salesforce is rate-limiting verification code delivery. Wait a few minutes and try again, or check if the Gmail inbox has unread verification emails that haven't been consumed.

**Tests fail with a timeout on the landing page**
The stored session may have expired. Delete the relevant file under `playwright/.auth/` and re-run. The global setup will re-authenticate.

**Gmail polling times out**
Verify that the `.env` file has valid OAuth2 credentials and that the Gmail account has access to the inbox receiving Salesforce verification emails. The polling window is 60 seconds with a 3-second interval.

**Salesforce UI elements not found**
Salesforce Lightning rendering can be slow. The framework uses a 2700x1200 viewport to prevent responsive layout shifts that hide elements. If elements still aren't found, check if Salesforce has updated its DOM structure.

**"Cannot find module" errors**
This project uses ES modules (`"type": "module"` in `package.json`). All imports use `.js` extensions in the import path, even for `.ts` files. This is required by the NodeNext module resolution strategy.

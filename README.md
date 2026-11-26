# ✈ BlazeDemo Travel Automation

[![Test Automation](https://github.com/1NileshChahal/blazedemo-travel-automation/actions/workflows/tests.yml/badge.svg)](https://github.com/1NileshChahal/blazedemo-travel-automation/actions/workflows/tests.yml)

End-to-end **UI, API and performance test automation** plus a **booking → email workflow** for [BlazeDemo](https://blazedemo.com), a public flight-booking practice site provided by BlazeMeter for automation testing.

Built with **Playwright + TypeScript** (Page Object Model), **Postman/Newman** and **Apache JMeter**.

> BlazeDemo is a public demo site and is not my product. This repository contains the automation I wrote against it.

---

## What's inside

### 1. Automated UI test suite (`tests/`)
| Suite | What it verifies |
|---|---|
| `01-home.spec.ts` | Page title & heading, full list of departure/destination cities, search button state |
| `02-flight-search.spec.ts` | **Data-driven** search across 4 routes: correct heading, table headers, flight number / airline / time / price format for every result |
| `03-booking-e2e.spec.ts` | **Full booking journey** for multiple passengers and card types: search → pick cheapest flight → fill passenger & payment form → purchase → validate confirmation (ID, status, amount, masked card, auth code) |

- Runs on **Chromium and Firefox** in parallel (22 tests)
- Screenshots, video and trace are captured automatically on failure
- HTML report produced after every run
- **GitHub Actions CI** runs UI, API and performance tests on every push (see the Actions tab)

### 2. Booking → Email workflow (`workflow/book-and-email.ts`)
A real automation, not only a test. In one command it:
1. Opens BlazeDemo in a browser and searches the requested route
2. Compares all prices and **books the cheapest flight**
3. Fills passenger and payment details and completes the purchase
4. Scrapes the confirmation (ID, amount, status, auth code…)
5. **Sends a styled HTML confirmation email** to the passenger
6. Logs the booking to `output/bookings.csv` and saves a screenshot plus a copy of the email

Email delivery:
- **No setup needed.** By default, the workflow uses a free [Ethereal](https://ethereal.email) test inbox and prints a link where you can open the delivered email.
- **Real inbox.** Set SMTP environment variables (for example, a Gmail app password) and it sends a real email.

### 3. API testing with Postman + Newman (`api-tests/postman/`)
`BlazeDemo-API-Tests.postman_collection.json` is a **chained** HTTP test suite (5 requests, 32 assertions):

| Request | Key checks |
|---|---|
| 01 Home page | 200, page title, welcome text, 7 cities in each dropdown |
| 02 Search flights | Route heading, parses **every** flight, validates prices/airlines, **stores the cheapest flight** in variables |
| 03 Choose flight | Uses the extracted flight/price/airline; checks reservation, total cost, all form fields, card types |
| 04 Purchase | Confirmation ID, `PendingCapture` status, USD amount, **masked card number**, auth code; saves the confirmation ID |
| 05 Negative | Unknown page returns **404** |

Collection-level tests on every request check that the **response time is under the SLA** (`maxResponseMs`) and that the Content-Type is correct.

- **In Postman:** Import → select both files in `api-tests/postman/` → choose the *BlazeDemo* environment → Run collection.
- **From the CLI (Newman):** `npm run test:api` produces a console summary and an HTML report at `api-tests/reports/api-report.html`.

### 4. Performance testing with JMeter (`performance-tests/jmeter/`)
`BlazeDemo-Booking-LoadTest.jmx` simulates concurrent users booking flights end to end:
- **Thread group:** 10 users, 20 s ramp-up, 2 iterations each (all configurable)
- **CSV data set:** `routes.csv` gives each user a different route
- **Transaction controller:** measures the full "Book a flight" journey as one transaction
- **Regex extractors:** carry flight, price, airline and confirmation ID between requests
- **Response assertions** on every step and a **duration assertion** (SLA of 5 s)
- Random think time (0.5–1.5 s) to model real users, plus a cookie manager and header manager

Run in non-GUI mode with the HTML dashboard (needs Java and JMeter, with `JMETER_HOME` set or `jmeter` on PATH):
```bash
npm run test:perf                                  # default load
npm run test:perf -- -Jusers=20 -Jramp=30 -Jloops=3 # custom load
```
The dashboard is written to `performance-tests/jmeter/results/html-report/index.html`.

Sample result (10 users × 2 loops): **80 requests, 0 % errors, average 486 ms, max 1.5 s.**

> Load levels are deliberately small: BlazeDemo is a shared public practice site.

---

## Project structure
```
pages/                 Page Objects (HomePage, ReservePage, PurchasePage, ConfirmationPage)
tests/                 Playwright UI test specs
test-data/             Passengers (dummy data, public test cards) and routes
workflow/              Booking → email automation script
api-tests/postman/     Postman collection & environment (run with Newman)
performance-tests/     JMeter load test plan, CSV data, runner script
output/                Generated bookings.csv, email copies, screenshots (git-ignored)
.github/workflows/     CI pipeline: UI, API and performance jobs
```

## Getting started
```bash
npm install
npx playwright install chromium firefox
```

### Run the tests
```bash
npm test                 # all tests, both browsers
npm run test:chromium    # Chromium only
npm run test:headed      # watch the browser run
npm run report           # open the HTML report
```

### Run the booking → email workflow
```bash
npm run workflow                                          # Paris → London, passenger 0
npm run workflow -- --from Boston --to Rome --passenger 1 # custom route/passenger
```

Sample output:
```
[1/5] Searching flights Boston → Rome
[2/5] Found 5 flights, prices: $472.56, $432.98, $200.98, $765.32, $233.98
[2/5] Selected cheapest: Aer Lingus #9696 at $200.98
[3/5] Filling passenger details for Rohan Mehta
[3/5] Booked! Confirmation #1795704310525 (PendingCapture), screenshot saved
[4/5] Sending confirmation email to rohan.mehta@example.com
[4/5] Email sent to Ethereal test inbox
      Open the email: https://ethereal.email/message/...
[5/5] Logged to output/bookings.csv; email copy at output/email-1795704310525.html
✔ Workflow complete
```

To send to a real inbox (PowerShell example):
```powershell
$env:SMTP_HOST="smtp.gmail.com"; $env:SMTP_PORT="465"
$env:SMTP_USER="you@gmail.com"; $env:SMTP_PASS="<gmail app password>"
$env:EMAIL_TO="you@gmail.com"
npm run workflow
```

## Notes on test design
- **Page Object Model** keeps selectors in one place, so tests read like user stories.
- **Data-driven tests** generate one test per route and per passenger from `test-data/`.
- `test.step()` groups the booking journey into readable steps in the report.
- BlazeDemo is a mock backend and always returns a fixed sample card on the confirmation page. The test therefore checks that the card is *masked* (`xxxx…1234` format) rather than checking for exact digits. This is a deliberate decision, documented in the spec.

## Tech
Playwright Test · TypeScript · Postman · Newman · Apache JMeter · Node.js · Nodemailer

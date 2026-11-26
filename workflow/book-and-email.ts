/**
 * Booking → Email automation workflow
 *
 * 1. Opens BlazeDemo in a real browser (Playwright)
 * 2. Searches the requested route and books the CHEAPEST flight
 * 3. Extracts the confirmation details from the page
 * 4. Sends a styled HTML booking-confirmation email to the passenger
 *      - real SMTP if SMTP_HOST/SMTP_USER/SMTP_PASS are set (e.g. Gmail app password)
 *      - otherwise a free Ethereal test inbox (prints a clickable preview link)
 * 5. Appends the booking to output/bookings.csv and saves the email + a screenshot
 *
 * Usage:  npm run workflow -- --from Boston --to Rome --passenger 0
 */
import { chromium } from '@playwright/test';
import nodemailer from 'nodemailer';
import fs from 'node:fs';
import path from 'node:path';
import { HomePage } from '../pages/HomePage';
import { ReservePage, FlightOption } from '../pages/ReservePage';
import { PurchasePage } from '../pages/PurchasePage';
import { ConfirmationPage, BookingConfirmation } from '../pages/ConfirmationPage';
import { passengers, Passenger } from '../test-data/passengers';

const OUT = path.resolve(__dirname, '..', 'output');

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

function log(step: string, msg: string) {
  console.log(`\x1b[36m[${step}]\x1b[0m ${msg}`);
}

async function bookFlight(from: string, to: string, passenger: Passenger) {
  const browser = await chromium.launch({ headless: process.env.HEADED ? false : true });
  const page = await browser.newPage({ baseURL: 'https://blazedemo.com' });
  try {
    const home = new HomePage(page);
    const reserve = new ReservePage(page);
    const purchase = new PurchasePage(page);
    const confirmation = new ConfirmationPage(page);

    log('1/5', `Searching flights ${from} → ${to}`);
    await home.open();
    await home.searchFlights(from, to);

    const all = await reserve.getFlights();
    log('2/5', `Found ${all.length} flights, prices: ${all.map((f) => '$' + f.price).join(', ')}`);
    const flight = await reserve.chooseCheapestFlight();
    log('2/5', `Selected cheapest: ${flight.airline} #${flight.flightNumber} at $${flight.price}`);

    log('3/5', `Filling passenger details for ${passenger.name}`);
    await purchase.fillPassengerDetails(passenger);
    await purchase.purchase();
    await page.waitForURL(/confirmation\.php/);

    const details = await confirmation.getConfirmation();
    fs.mkdirSync(OUT, { recursive: true });
    const shot = path.join(OUT, `confirmation-${details.id}.png`);
    await page.screenshot({ path: shot, fullPage: true });
    log('3/5', `Booked! Confirmation #${details.id} (${details.status}), screenshot saved`);
    return { flight, details, screenshot: shot };
  } finally {
    await browser.close();
  }
}

function buildEmail(p: Passenger, from: string, to: string, f: FlightOption, d: BookingConfirmation) {
  const row = (k: string, v: string) =>
    `<tr><td style="padding:8px 12px;color:#64748b">${k}</td><td style="padding:8px 12px;font-weight:600;color:#0f172a">${v}</td></tr>`;
  return `<!doctype html><html><body style="margin:0;background:#f1f5f9;font-family:Segoe UI,Arial,sans-serif">
  <div style="max-width:560px;margin:24px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.08)">
    <div style="background:#1e3a8a;color:#fff;padding:24px">
      <div style="font-size:13px;opacity:.8">BOOKING CONFIRMED</div>
      <div style="font-size:26px;font-weight:700;margin-top:4px">${from} ✈ ${to}</div>
    </div>
    <div style="padding:24px">
      <p style="margin-top:0">Hi ${p.name},</p>
      <p>Your flight has been booked successfully. Here are your details:</p>
      <table style="width:100%;border-collapse:collapse;background:#f8fafc;border-radius:8px">
        ${row('Confirmation #', d.id)}
        ${row('Airline', f.airline)}
        ${row('Flight #', f.flightNumber)}
        ${row('Departs', `${from} at ${f.departs}`)}
        ${row('Arrives', `${to} at ${f.arrives}`)}
        ${row('Amount charged', d.amount)}
        ${row('Card', d.cardNumber)}
        ${row('Status', d.status)}
        ${row('Auth code', d.authCode)}
        ${row('Booked on', d.date)}
      </table>
      <p style="color:#64748b;font-size:12px;margin-top:24px">This email was generated automatically by a Playwright booking workflow against the public BlazeDemo practice site. No real flight was booked.</p>
    </div>
  </div></body></html>`;
}

async function getTransport() {
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    return {
      mode: 'smtp' as const,
      transport: nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_PORT === '465',
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      }),
    };
  }
  const account = await nodemailer.createTestAccount();
  return {
    mode: 'ethereal' as const,
    transport: nodemailer.createTransport({
      host: account.smtp.host,
      port: account.smtp.port,
      secure: account.smtp.secure,
      auth: { user: account.user, pass: account.pass },
    }),
  };
}

function appendCsv(row: Record<string, string>) {
  const file = path.join(OUT, 'bookings.csv');
  const headers = Object.keys(row);
  const esc = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
  if (!fs.existsSync(file)) fs.writeFileSync(file, headers.join(',') + '\n');
  fs.appendFileSync(file, headers.map((h) => esc(row[h])).join(',') + '\n');
  return file;
}

async function main() {
  const from = arg('from', 'Paris');
  const to = arg('to', 'London');
  const passenger = passengers[Number(arg('passenger', '0'))] ?? passengers[0];
  const recipient = process.env.EMAIL_TO || passenger.email;

  const { flight, details } = await bookFlight(from, to, passenger);

  log('4/5', `Sending confirmation email to ${recipient}`);
  const html = buildEmail(passenger, from, to, flight, details);
  const emailFile = path.join(OUT, `email-${details.id}.html`);
  fs.writeFileSync(emailFile, html);

  let previewUrl = '';
  try {
    const { mode, transport } = await getTransport();
    const info = await transport.sendMail({
      from: process.env.EMAIL_FROM || '"Travel Booking Bot" <bookings@example.com>',
      to: recipient,
      subject: `✈ Booking confirmed: ${from} → ${to} (#${details.id})`,
      html,
    });
    previewUrl = (nodemailer.getTestMessageUrl(info) as string) || '';
    log('4/5', mode === 'smtp' ? `Email sent via SMTP (id ${info.messageId})` : `Email sent to Ethereal test inbox`);
    if (previewUrl) console.log(`      \x1b[32mOpen the email: ${previewUrl}\x1b[0m`);
  } catch (err) {
    log('4/5', `\x1b[33mEmail could not be sent (${(err as Error).message}). Saved locally instead.\x1b[0m`);
  }

  const csv = appendCsv({
    bookedAt: new Date().toISOString(),
    confirmationId: details.id,
    passenger: passenger.name,
    email: recipient,
    route: `${from} → ${to}`,
    airline: flight.airline,
    flight: flight.flightNumber,
    price: String(flight.price),
    amount: details.amount,
    status: details.status,
    emailPreview: previewUrl,
  });
  log('5/5', `Logged to ${path.relative(process.cwd(), csv)}; email copy at ${path.relative(process.cwd(), emailFile)}`);
  console.log('\n\x1b[32m✔ Workflow complete\x1b[0m');
}

main().catch((err) => {
  console.error('\x1b[31m✖ Workflow failed:\x1b[0m', err);
  process.exit(1);
});

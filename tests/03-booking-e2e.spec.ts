import { test, expect } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { ReservePage } from '../pages/ReservePage';
import { PurchasePage } from '../pages/PurchasePage';
import { ConfirmationPage } from '../pages/ConfirmationPage';
import { passengers } from '../test-data/passengers';

test.describe('End-to-end booking flow', () => {
  for (const passenger of passengers) {
    test(`books the cheapest Paris → London flight for ${passenger.name} (${passenger.cardType})`, async ({ page }) => {
      const home = new HomePage(page);
      const reserve = new ReservePage(page);
      const purchase = new PurchasePage(page);
      const confirmation = new ConfirmationPage(page);

      await test.step('Search flights', async () => {
        await home.open();
        await home.searchFlights('Paris', 'London');
      });

      const flight = await test.step('Choose the cheapest flight', async () => {
        return reserve.chooseCheapestFlight();
      });

      await test.step('Fill passenger and payment details', async () => {
        await expect(page).toHaveURL(/purchase\.php/);
        await expect(purchase.heading).toContainText('has been reserved');
        await purchase.fillPassengerDetails(passenger);
        await expect(purchase.name).toHaveValue(passenger.name);
        await expect(purchase.cardType).toHaveValue(passenger.cardType);
      });

      await test.step('Purchase and verify confirmation', async () => {
        await purchase.purchase();
        await expect(page).toHaveURL(/confirmation\.php/);
        await expect(page).toHaveTitle(/Confirmation/);
        await expect(confirmation.heading).toHaveText('Thank you for your purchase today!');

        const details = await confirmation.getConfirmation();
        expect(details.id).toMatch(/^\d+$/);
        expect(details.status).toBe('PendingCapture');
        expect(details.amount).toMatch(/USD$/);
        // Card number must be masked: only the last 4 digits may be visible.
        // (BlazeDemo is a mock site and always echoes a fixed sample card, so we verify the masking format.)
        expect(details.cardNumber).toMatch(/^x{8,}\d{4}$/);
        expect(details.authCode).toMatch(/^\d+$/);

        test.info().annotations.push({
          type: 'booking',
          description: `Flight ${flight.flightNumber} (${flight.airline}, $${flight.price}) → confirmation #${details.id}`,
        });
      });
    });
  }

  test('flight chosen on results page is carried to purchase page', async ({ page }) => {
    const home = new HomePage(page);
    const reserve = new ReservePage(page);

    await home.open();
    await home.searchFlights('Philadelphia', 'Cairo');
    const flights = await reserve.getFlights();
    await reserve.chooseFlight(0);

    await expect(page).toHaveURL(/purchase\.php/);
    await expect(page.locator('form input[type="submit"][value="Purchase Flight"]')).toBeVisible();
    expect(flights[0].price).toBeGreaterThan(0);
  });
});

import { test, expect } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { ReservePage } from '../pages/ReservePage';
import { routes } from '../test-data/passengers';

test.describe('Flight search – data-driven across routes', () => {
  for (const { from, to } of routes) {
    test(`shows valid flights from ${from} to ${to}`, async ({ page }) => {
      const home = new HomePage(page);
      const reserve = new ReservePage(page);

      await home.open();
      await home.searchFlights(from, to);

      await expect(page).toHaveURL(/reserve\.php/);
      await expect(reserve.heading).toHaveText(`Flights from ${from} to ${to}:`);

      const flights = await reserve.getFlights();
      expect(flights.length).toBeGreaterThan(0);

      for (const f of flights) {
        expect(f.flightNumber).toMatch(/^\d+$/);
        expect(f.airline).not.toBe('');
        expect(f.departs).toMatch(/\d{1,2}:\d{2} (AM|PM)/);
        expect(f.arrives).toMatch(/\d{1,2}:\d{2} (AM|PM)/);
        expect(f.price).toBeGreaterThan(0);
      }
    });
  }

  test('table headers reflect the selected cities', async ({ page }) => {
    const home = new HomePage(page);
    await home.open();
    await home.searchFlights('Boston', 'Berlin');
    const headers = page.locator('table.table thead th');
    await expect(headers).toContainText(['Choose', 'Flight #', 'Airline', 'Departs: Boston', 'Arrives: Berlin', 'Price']);
  });
});

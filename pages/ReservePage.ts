import { Page, Locator } from '@playwright/test';

export interface FlightOption {
  flightNumber: string;
  airline: string;
  departs: string;
  arrives: string;
  price: number;
}

/** Page Object: flight results page (reserve.php) */
export class ReservePage {
  readonly page: Page;
  readonly heading: Locator;
  readonly rows: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.locator('h3');
    this.rows = page.locator('table.table tbody tr');
  }

  /** Reads every flight listed in the results table. */
  async getFlights(): Promise<FlightOption[]> {
    const count = await this.rows.count();
    const flights: FlightOption[] = [];
    for (let i = 0; i < count; i++) {
      const cells = this.rows.nth(i).locator('td');
      flights.push({
        flightNumber: (await cells.nth(1).innerText()).trim(),
        airline: (await cells.nth(2).innerText()).trim(),
        departs: (await cells.nth(3).innerText()).trim(),
        arrives: (await cells.nth(4).innerText()).trim(),
        price: Number((await cells.nth(5).innerText()).replace(/[^0-9.]/g, '')),
      });
    }
    return flights;
  }

  async chooseFlight(index: number) {
    await this.rows.nth(index).locator('input[type="submit"]').click();
  }

  /** Picks the cheapest flight in the list and returns its details. */
  async chooseCheapestFlight(): Promise<FlightOption> {
    const flights = await this.getFlights();
    let cheapest = 0;
    flights.forEach((f, i) => {
      if (f.price < flights[cheapest].price) cheapest = i;
    });
    await this.chooseFlight(cheapest);
    return flights[cheapest];
  }
}

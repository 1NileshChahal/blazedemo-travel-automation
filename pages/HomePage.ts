import { Page, Locator } from '@playwright/test';

/** Page Object: flight search page (blazedemo.com/) */
export class HomePage {
  readonly page: Page;
  readonly departureSelect: Locator;
  readonly destinationSelect: Locator;
  readonly findFlightsButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.departureSelect = page.locator('select[name="fromPort"]');
    this.destinationSelect = page.locator('select[name="toPort"]');
    this.findFlightsButton = page.locator('input[type="submit"][value="Find Flights"]');
  }

  async open() {
    await this.page.goto('/');
  }

  async searchFlights(from: string, to: string) {
    await this.departureSelect.selectOption(from);
    await this.destinationSelect.selectOption(to);
    await this.findFlightsButton.click();
  }

  async departureCities(): Promise<string[]> {
    return this.departureSelect.locator('option').allTextContents();
  }

  async destinationCities(): Promise<string[]> {
    return this.destinationSelect.locator('option').allTextContents();
  }
}

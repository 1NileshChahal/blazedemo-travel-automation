import { Page, Locator } from '@playwright/test';

export interface BookingConfirmation {
  id: string;
  status: string;
  amount: string;
  cardNumber: string;
  expiration: string;
  authCode: string;
  date: string;
}

/** Page Object: purchase confirmation page (confirmation.php) */
export class ConfirmationPage {
  readonly page: Page;
  readonly heading: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.locator('h1');
  }

  private async valueOf(label: string): Promise<string> {
    const row = this.page.locator('table tr', { has: this.page.locator('td', { hasText: new RegExp(`^${label}$`) }) });
    return (await row.locator('td').nth(1).innerText()).replace(/\s+/g, ' ').trim();
  }

  /** Extracts all booking details from the confirmation table. */
  async getConfirmation(): Promise<BookingConfirmation> {
    return {
      id: await this.valueOf('Id'),
      status: await this.valueOf('Status'),
      amount: await this.valueOf('Amount'),
      cardNumber: await this.valueOf('Card Number'),
      expiration: await this.valueOf('Expiration'),
      authCode: await this.valueOf('Auth Code'),
      date: await this.valueOf('Date'),
    };
  }
}

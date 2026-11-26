import { Page, Locator } from '@playwright/test';
import type { Passenger } from '../test-data/passengers';

/** Page Object: passenger & payment form (purchase.php) */
export class PurchasePage {
  readonly page: Page;
  readonly heading: Locator;
  readonly name: Locator;
  readonly address: Locator;
  readonly city: Locator;
  readonly state: Locator;
  readonly zipCode: Locator;
  readonly cardType: Locator;
  readonly cardNumber: Locator;
  readonly cardMonth: Locator;
  readonly cardYear: Locator;
  readonly nameOnCard: Locator;
  readonly rememberMe: Locator;
  readonly purchaseButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.locator('h2');
    this.name = page.locator('#inputName');
    this.address = page.locator('#address');
    this.city = page.locator('#city');
    this.state = page.locator('#state');
    this.zipCode = page.locator('#zipCode');
    this.cardType = page.locator('#cardType');
    this.cardNumber = page.locator('#creditCardNumber');
    this.cardMonth = page.locator('#creditCardMonth');
    this.cardYear = page.locator('#creditCardYear');
    this.nameOnCard = page.locator('#nameOnCard');
    this.rememberMe = page.locator('#rememberMe');
    this.purchaseButton = page.locator('input[type="submit"][value="Purchase Flight"]');
  }

  async fillPassengerDetails(p: Passenger) {
    await this.name.fill(p.name);
    await this.address.fill(p.address);
    await this.city.fill(p.city);
    await this.state.fill(p.state);
    await this.zipCode.fill(p.zipCode);
    await this.cardType.selectOption(p.cardType);
    await this.cardNumber.fill(p.cardNumber);
    await this.cardMonth.fill(p.cardMonth);
    await this.cardYear.fill(p.cardYear);
    await this.nameOnCard.fill(p.nameOnCard);
    if (p.rememberMe) await this.rememberMe.check();
  }

  async purchase() {
    await this.purchaseButton.click();
  }
}

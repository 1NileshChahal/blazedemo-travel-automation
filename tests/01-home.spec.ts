import { test, expect } from '@playwright/test';
import { HomePage } from '../pages/HomePage';

test.describe('Home page – flight search form', () => {
  test('loads with correct title and welcome heading', async ({ page }) => {
    const home = new HomePage(page);
    await home.open();
    await expect(page).toHaveTitle(/BlazeDemo/);
    await expect(page.locator('h1')).toContainText('Welcome to the Simple Travel Agency!');
  });

  test('lists all expected departure and destination cities', async ({ page }) => {
    const home = new HomePage(page);
    await home.open();
    expect(await home.departureCities()).toEqual([
      'Paris', 'Philadelphia', 'Boston', 'Portland', 'San Diego', 'Mexico City', 'São Paolo',
    ]);
    expect(await home.destinationCities()).toEqual([
      'Buenos Aires', 'Rome', 'London', 'Berlin', 'New York', 'Dublin', 'Cairo',
    ]);
  });

  test('Find Flights button is visible and enabled', async ({ page }) => {
    const home = new HomePage(page);
    await home.open();
    await expect(home.findFlightsButton).toBeVisible();
    await expect(home.findFlightsButton).toBeEnabled();
  });
});

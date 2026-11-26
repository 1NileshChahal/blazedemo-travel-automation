export interface Passenger {
  name: string;
  email: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  cardType: 'visa' | 'amex' | 'dinersclub';
  cardNumber: string;
  cardMonth: string;
  cardYear: string;
  nameOnCard: string;
  rememberMe?: boolean;
}

// Dummy test data only — standard public test card numbers, no real people.
export const passengers: Passenger[] = [
  {
    name: 'Asha Verma',
    email: 'asha.verma@example.com',
    address: '12 MG Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    zipCode: '560001',
    cardType: 'visa',
    cardNumber: '4111111111111111',
    cardMonth: '12',
    cardYear: '2028',
    nameOnCard: 'Asha Verma',
    rememberMe: true,
  },
  {
    name: 'Rohan Mehta',
    email: 'rohan.mehta@example.com',
    address: '45 Park Street',
    city: 'Kolkata',
    state: 'West Bengal',
    zipCode: '700016',
    cardType: 'amex',
    cardNumber: '378282246310005',
    cardMonth: '06',
    cardYear: '2029',
    nameOnCard: 'Rohan Mehta',
  },
];

export const routes = [
  { from: 'Paris', to: 'London' },
  { from: 'Boston', to: 'Rome' },
  { from: 'Mexico City', to: 'Dublin' },
  { from: 'São Paolo', to: 'New York' },
];

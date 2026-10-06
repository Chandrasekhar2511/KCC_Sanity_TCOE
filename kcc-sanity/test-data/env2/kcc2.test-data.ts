export interface Kcc2LocationInput {
  description: string;
  streetAddress: string;
  city: string;
}

export interface Kcc2ElevatorInput {
  manufacturer: string;
  installationYear: string;
  landingDoors: string;
  ratedSpeed: string;
  ratedLoad: string;
  additionalCarDoors: string;
}

export interface Kcc2EscalatorInput {
  manufacturer: string;
  installationYear: string;
  rise: string;
  length: string;
}

export interface Kcc2OfferInput {
  contractStartMonthsFromNow: number;
  validityPeriod: string;
  sapSystem: string;
}

export const kcc2LocationInput: Kcc2LocationInput = {
  description: 'test',
  streetAddress: 'test',
  city: 'test',
};

export const kcc2ElevatorInput: Kcc2ElevatorInput = {
  manufacturer: 'KONE',
  installationYear: '2020',
  landingDoors: '10',
  ratedSpeed: '2',
  ratedLoad: '2',
  additionalCarDoors: '2',
};

export const kcc2EscalatorInput: Kcc2EscalatorInput = {
  manufacturer: 'KONE',
  installationYear: '2020',
  rise: '10000',
  length: '10000',
};

export const kcc2OfferInput: Kcc2OfferInput = {
  contractStartMonthsFromNow: 3,
  validityPeriod: '3 Year',
  sapSystem: 'Acceptance System',
};
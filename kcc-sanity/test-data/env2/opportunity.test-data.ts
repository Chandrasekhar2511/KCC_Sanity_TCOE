export type OpportunityBusinessType = 'newBusiness' | 'renewal' | 'amendment';

export interface OpportunityTypeDefaults {
  sfType: 'New Business' | 'Renewal' | 'Amendment';
  stageName: string;
  closeDateOffsetDays: number;
  amount: number;
  leadSource: string;
}

export interface OpportunityCreateDefaults {
  namePrefix: string;
  description: string;
  currencyIsoCode?: string;
  nextStep: string;
  fallbackFieldDefaults: Record<string, string | number | boolean>;
}

export interface MandatoryOpportunityInput {
  recordTypeName: string;
  opportunityNamePrefix: string;
  businessType: string;
  quantity: number;
  opportunityCategory: string;
  amount: number;
  accountName: string;
  siteCountry: string;
  fundingSector: string;
}

export interface OpportunityTestData {
  minimalRequiredFields: Array<'Name' | 'StageName' | 'CloseDate'>;
  recommendedOptionalFields: Array<
    'Type' | 'Amount' | 'Description' | 'LeadSource' | 'NextStep' | 'CurrencyIsoCode' | 'AccountId'
  >;
  typeMapping: Record<OpportunityBusinessType, OpportunityTypeDefaults>;
  defaults: OpportunityCreateDefaults;
}

export const opportunityTestData: OpportunityTestData = {
  minimalRequiredFields: ['Name', 'StageName', 'CloseDate'],
  recommendedOptionalFields: ['Type', 'Amount', 'Description', 'LeadSource', 'NextStep', 'CurrencyIsoCode', 'AccountId'],
  typeMapping: {
    newBusiness: {
      sfType: 'New Business',
      stageName: 'Prospecting',
      closeDateOffsetDays: 30,
      amount: 25000,
      leadSource: 'Automated Test',
    },
    renewal: {
      sfType: 'Renewal',
      stageName: 'Qualification',
      closeDateOffsetDays: 14,
      amount: 12000,
      leadSource: 'Automated Test',
    },
    amendment: {
      sfType: 'Amendment',
      stageName: 'Proposal/Price Quote',
      closeDateOffsetDays: 7,
      amount: 3500,
      leadSource: 'Automated Test',
    },
  },
  defaults: {
    namePrefix: 'AUTO-OPP',
    description: 'Synthetic opportunity created by Playwright API integration tests',
    currencyIsoCode: 'USD',
    nextStep: 'API verification',
    fallbackFieldDefaults: {
      ForecastCategoryName: 'Pipeline',
      LeadSource: 'Automated Test',
      NextStep: 'API retry fallback',
    },
  },
};

export const mandatoryOpportunityInput: MandatoryOpportunityInput = {
  recordTypeName: 'Maintenance Opportunity',
  opportunityNamePrefix: 'Test_auto_',
  businessType: 'Maintenance (SEB)',
  quantity: 1,
  opportunityCategory: 'New KONE Equipment',
  amount: 100,
  accountName: 'The University of Birmingham',
  siteCountry: 'Great Britain',
  fundingSector: 'Private',
};

export function buildOpportunityNameWithCurrentDateTime(prefix: string): string {
  const now = new Date();
  const stamp = [
    now.getUTCFullYear(),
    String(now.getUTCMonth() + 1).padStart(2, '0'),
    String(now.getUTCDate()).padStart(2, '0'),
    String(now.getUTCHours()).padStart(2, '0'),
    String(now.getUTCMinutes()).padStart(2, '0'),
    String(now.getUTCSeconds()).padStart(2, '0'),
  ].join('');

  return `${prefix}${stamp}`;
}

export function getCloseDateOneYearFromNowIso(): string {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 1);
  return formatDateIso(date);
}

export function getServiceStartDateTwoMonthsFromNowWeekdayIso(): string {
  const date = new Date();
  date.setMonth(date.getMonth() + 2);

  // If weekend, move forward to next Monday.
  const day = date.getDay();
  if (day === 6) {
    date.setDate(date.getDate() + 2);
  } else if (day === 0) {
    date.setDate(date.getDate() + 1);
  }

  return formatDateIso(date);
}

function formatDateIso(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

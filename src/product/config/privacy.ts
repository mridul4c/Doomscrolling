/**
 * Regions where usage and crash data is collected only after the user opts in (the EU/EEA, the
 * United Kingdom and Switzerland). Everywhere else it is on until the user turns it off in Settings.
 * ISO 3166-1 alpha-2 codes. Ask a lawyer before shortening this list.
 */
export const ANALYTICS_OPT_IN_REGIONS: readonly string[] = [
  // EU
  'AT',
  'BE',
  'BG',
  'HR',
  'CY',
  'CZ',
  'DK',
  'EE',
  'FI',
  'FR',
  'DE',
  'GR',
  'HU',
  'IE',
  'IT',
  'LV',
  'LT',
  'LU',
  'MT',
  'NL',
  'PL',
  'PT',
  'RO',
  'SK',
  'SI',
  'ES',
  'SE',
  // rest of the EEA, the UK and Switzerland
  'IS',
  'LI',
  'NO',
  'GB',
  'CH',
];

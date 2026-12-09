export const CURRENCIES = {
  KES: { label: 'Kenyan shilling', symbol: 'KSh', minorUnits: 2 },
  USD: { label: 'US dollar', symbol: '$', minorUnits: 2 },
  GBP: { label: 'Pound sterling', symbol: '£', minorUnits: 2 },
  EUR: { label: 'Euro', symbol: '€', minorUnits: 2 },
} as const;
export type CurrencyCode = keyof typeof CURRENCIES;

export function formatMoney(amountMinor: number, currency: CurrencyCode, locale = 'en-KE') {
  if (!Number.isSafeInteger(amountMinor)) throw new Error('Money must be stored as integer minor units');
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amountMinor / 100);
}

export function assertSameCurrency(a: CurrencyCode, b: CurrencyCode) {
  if (a !== b) throw new Error(`Cannot combine ${a} and ${b} without an explicit exchange-rate conversion.`);
}

import type { Locale } from './types';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(value: string | number): string {
  return String(value).replace(/\d/g, (digit) => BN_DIGITS[Number(digit)] ?? digit);
}

/**
 * Formats integer poisha (100 poisha = 1 BDT) into clean ৳ notation.
 * Never uses floating point math for monetary storage.
 */
export function formatBDT(poisha: number, locale: Locale = 'en'): string {
  const safePoisha = Math.round(poisha);
  const isNegative = safePoisha < 0;
  const absPoisha = Math.abs(safePoisha);
  const taka = Math.floor(absPoisha / 100);
  const remPoisha = absPoisha % 100;

  const formattedInt = taka.toLocaleString('en-IN');
  const raw = remPoisha > 0 ? `${formattedInt}.${String(remPoisha).padStart(2, '0')}` : formattedInt;
  const localized = locale === 'bn' ? toBanglaDigits(raw) : raw;
  return `${isNegative ? '-' : ''}৳${localized}`;
}

export function calculateDiscountPercent(pricePoisha: number, compareAtPoisha: number | null): number {
  if (!compareAtPoisha || compareAtPoisha <= pricePoisha) return 0;
  return Math.round(((compareAtPoisha - pricePoisha) * 100) / compareAtPoisha);
}

export function formatWeightGrams(grams: number, locale: Locale = 'en'): string {
  if (grams >= 1000) {
    const kg = (grams / 1000).toFixed(grams % 1000 === 0 ? 0 : 2).replace(/\.?0+$/, '');
    return locale === 'bn' ? `${toBanglaDigits(kg)} কেজি` : `${kg} kg`;
  }
  return locale === 'bn' ? `${toBanglaDigits(grams)} গ্রাম` : `${grams} g`;
}

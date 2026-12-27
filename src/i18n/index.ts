import { createContext, useContext } from 'react';
import { LOCALE_META, Locale } from '../types/calcomp';
import { de } from './de';
import { en } from './en';
import { fr } from './fr';
import { sv } from './sv';
import { TranslationDictionary } from './types';

export const DICTIONARIES: Record<Locale, TranslationDictionary> = {
  en,
  fr,
  de,
  sv,
};

export const SUPPORTED_LOCALES: Locale[] = ['en', 'fr', 'de', 'sv'];

export function detectBrowserLocale(): Locale {
  if (typeof navigator === 'undefined') return 'en';
  const raw = (navigator.language || navigator.languages?.[0] || 'en')
    .toLowerCase()
    .slice(0, 2);
  if (raw === 'fr' || raw === 'de' || raw === 'sv' || raw === 'en') {
    return raw;
  }
  return 'en';
}

export function formatLocaleDate(isoDate: string, locale: Locale): string {
  const intl = LOCALE_META[locale].intl;
  const parsed = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat(intl, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(parsed);
}

export function formatLocaleNumber(
  value: number,
  locale: Locale,
  maximumFractionDigits = 1
): string {
  const intl = LOCALE_META[locale].intl;
  return new Intl.NumberFormat(intl, {
    maximumFractionDigits,
  }).format(value);
}

export function formatCurrency(
  amount: number,
  currency: 'USD' | 'EUR' | 'SEK',
  locale: Locale
): string {
  const intl = LOCALE_META[locale].intl;
  return new Intl.NumberFormat(intl, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export interface I18nContextValue {
  locale: Locale;
  t: TranslationDictionary;
  setLocale: (next: Locale) => void;
  formatDate: (isoDate: string) => string;
  formatNumber: (value: number, decimals?: number) => string;
}

export const I18nContext = createContext<I18nContextValue>({
  locale: 'en',
  t: en,
  setLocale: () => {},
  formatDate: (d) => d,
  formatNumber: (n) => String(n),
});

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}

export type { TranslationDictionary };

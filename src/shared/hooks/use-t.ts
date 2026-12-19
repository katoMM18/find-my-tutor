'use client';

import { useContext } from 'react';

import { DEFAULT_LOCALE } from '@/shared/const/i18n.const';
import { i18n } from '@/shared/lib/i18n';
import { I18nContext } from '@/shared/providers/i18n-provider';
import { type PluralForms, type TemplateValues } from '@/shared/types/i18n';
import { parsePriceRange } from '@/shared/utils/lesson';
import { humanizeSubjectKey, secondLanguageOf } from '@/shared/utils/subjects';

export const useT = () => {
  const context = useContext(I18nContext);
  const locale = context?.locale ?? DEFAULT_LOCALE;
  const t = context?.t ?? i18n.dictionary(DEFAULT_LOCALE);

  return {
    t,
    locale,
    intl: i18n.intlLocale(locale),
    fmt: (template: string, values?: TemplateValues) => i18n.format(template, values),
    plural: (forms: PluralForms, count: number, values?: TemplateValues) => i18n.plural(forms, count, values),
    subject: (name: string) => {
      const language = secondLanguageOf(name);
      if (language) return `${t.subjects.SecondLanguage ?? 'Second foreign language'} (${t.languages[language] ?? language})`;
      return t.subjects[name] ?? humanizeSubjectKey(name);
    },
    // "50-100" -> "50-100 ₾ / თვე", "0-50" -> "50 ₾-მდე თვეში", "300-" -> "300 ₾-დან თვეში".
    priceRange: (value: string) => {
      const { minPrice, maxPrice } = parsePriceRange(value);
      if (minPrice !== undefined && maxPrice !== undefined) return i18n.format(t.lessons.priceBetween, { min: minPrice, max: maxPrice });
      if (minPrice !== undefined) return i18n.format(t.lessons.priceFrom, { price: minPrice });
      return i18n.format(t.lessons.upTo, { price: maxPrice ?? value });
    },
    date: (value: Date | string) => i18n.formatDate(value, locale),
    dateTime: (value: Date | string) => i18n.formatDateTime(value, locale),
    relative: (value: Date | string) => i18n.formatRelative(value, locale),
  };
};

'use client';

import { useEffect } from 'react';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../lib/i18n/config';

interface I18nProviderProps {
  children: React.ReactNode;
  locale: string;
}

const LOCALE_STORAGE_KEY = 'preferred-locale';

export function I18nProvider({ children, locale }: I18nProviderProps) {
  useEffect(() => {
    // Change language if different from current
    if (i18n.language !== locale) {
      i18n.changeLanguage(locale);
    }

    // Save locale preference to localStorage for persistence
    if (typeof window !== 'undefined') {
      localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    }
  }, [locale]);

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}

import enMessages from '../messages/en.json';
import frMessages from '../messages/fr.json';

type Locale = 'en' | 'fr';

const translations = {
  en: enMessages,
  fr: frMessages,
};

export function getTranslatedMetadata(
  key: string,
  locale: Locale = 'en'
): string {
  const messages = translations[locale];
  const keys = key.split('.');
  let value: any = messages;

  for (const k of keys) {
    value = value?.[k];
    if (value === undefined) {
      // Fallback to English if translation not found
      if (locale !== 'en') {
        return getTranslatedMetadata(key, 'en');
      }
      return key;
    }
  }

  return typeof value === 'string' ? value : key;
}

export function getPageMetadata(
  page:
    | 'about'
    | 'cart'
    | 'terms'
    | 'rules'
    | 'privacy'
    | 'help'
    | 'licenses'
    | 'products',
  locale: Locale = 'en'
) {
  const keywordsString = getTranslatedMetadata(
    `metadata.${page}.keywords`,
    locale
  );
  return {
    title: getTranslatedMetadata(`metadata.${page}.title`, locale),
    description: getTranslatedMetadata(`metadata.${page}.description`, locale),
    keywords: keywordsString
      .split(',')
      .map(k => k.trim())
      .filter(k => k.length > 0),
  };
}

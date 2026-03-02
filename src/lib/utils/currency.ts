/**
 * Currency Formatting Utilities
 *
 * Provides consistent currency formatting across the application
 * with proper SSR support and fallbacks.
 */

/**
 * Format currency amount with proper locale support
 * @param amount - The amount to format
 * @param currency - The currency code (default: 'XAF')
 * @param locale - The locale for formatting (default: 'en-US')
 * @returns Formatted currency string
 */
export const formatCurrency = (
  amount: number,
  currency: string = 'XAF',
  locale: string = 'en-US'
): string => {
  // Check if we're in browser environment
  if (typeof window === 'undefined') {
    // Server-side fallback
    const symbol = getCurrencySymbol(currency);
    return `${amount.toLocaleString()} ${symbol}`;
  }

  // Client-side formatting with proper locale support
  try {
    if (currency === 'XAF') {
      return `${amount.toLocaleString('fr-FR', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      })} FCFA`;
    }

    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch (error) {
    // Fallback formatting
    const symbol = getCurrencySymbol(currency);
    return `${amount.toLocaleString()} ${symbol}`;
  }
};

/**
 * Get currency symbol for a given currency code
 * @param currency - The currency code
 * @returns Currency symbol
 */
export const getCurrencySymbol = (currency: string): string => {
  const symbols: Record<string, string> = {
    USD: '$',
    EUR: '€',
    GBP: '£',
    JPY: '¥',
    CAD: 'C$',
    AUD: 'A$',
    CHF: 'CHF',
    CNY: '¥',
    XAF: 'FCFA',
    NGN: '₦',
    KES: 'KSh',
    GHS: '₵',
    ZAR: 'R',
    INR: '₹',
    BRL: 'R$',
  };

  return symbols[currency] || currency;
};

/**
 * Format currency with compact notation (e.g., 1K, 1M)
 * @param amount - The amount to format
 * @param currency - The currency code
 * @param locale - The locale for formatting
 * @returns Formatted currency string with compact notation
 */
export const formatCurrencyCompact = (
  amount: number,
  currency: string = 'XAF',
  locale: string = 'en-US'
): string => {
  if (typeof window === 'undefined') {
    const symbol = getCurrencySymbol(currency);
    return `${formatCompactNumber(amount)} ${symbol}`;
  }

  try {
    if (currency === 'XAF') {
      return `${formatCompactNumber(amount)} FCFA`;
    }

    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currency,
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(amount);
  } catch (error) {
    const symbol = getCurrencySymbol(currency);
    return `${formatCompactNumber(amount)} ${symbol}`;
  }
};

/**
 * Format number with compact notation
 * @param num - The number to format
 * @returns Compact formatted number string
 */
export const formatCompactNumber = (num: number): string => {
  if (num >= 1e9) {
    return (num / 1e9).toFixed(1) + 'B';
  }
  if (num >= 1e6) {
    return (num / 1e6).toFixed(1) + 'M';
  }
  if (num >= 1e3) {
    return (num / 1e3).toFixed(1) + 'K';
  }
  return num.toString();
};

/**
 * Parse currency string back to number
 * @param currencyString - The formatted currency string
 * @returns Parsed number or null if parsing fails
 */
export const parseCurrency = (currencyString: string): number | null => {
  try {
    // Remove currency symbols and spaces
    const cleaned = currencyString.replace(/[^\d.,-]/g, '').replace(',', '');

    const parsed = parseFloat(cleaned);
    return isNaN(parsed) ? null : parsed;
  } catch {
    return null;
  }
};

/**
 * Convert currency amount with exchange rate
 * @param amount - The amount to convert
 * @param exchangeRate - The exchange rate
 * @param fromCurrency - Source currency
 * @param toCurrency - Target currency
 * @returns Conversion result
 */
export const convertCurrency = (
  amount: number,
  exchangeRate: number,
  fromCurrency: string,
  toCurrency: string
): {
  originalAmount: number;
  convertedAmount: number;
  exchangeRate: number;
  fromCurrency: string;
  toCurrency: string;
} => {
  const convertedAmount = Math.round(amount * exchangeRate * 100) / 100;

  return {
    originalAmount: amount,
    convertedAmount,
    exchangeRate,
    fromCurrency,
    toCurrency,
  };
};

/**
 * Get supported currencies list
 * @returns Array of supported currency codes
 */
export const getSupportedCurrencies = (): string[] => {
  return [
    'USD',
    'EUR',
    'GBP',
    'JPY',
    'CAD',
    'AUD',
    'CHF',
    'CNY',
    'XAF', // Central African Franc (Cameroon)
    'NGN', // Nigerian Naira
    'KES', // Kenyan Shilling
    'GHS', // Ghanaian Cedi
    'ZAR', // South African Rand
    'INR', // Indian Rupee
    'BRL', // Brazilian Real
  ];
};

/**
 * Validate currency code
 * @param currency - The currency code to validate
 * @returns True if currency is supported
 */
export const isValidCurrency = (currency: string): boolean => {
  return getSupportedCurrencies().includes(currency.toUpperCase());
};

/**
 * Get default currency for the application
 * @returns Default currency code
 */
export const getDefaultCurrency = (): string => {
  return 'XAF';
};

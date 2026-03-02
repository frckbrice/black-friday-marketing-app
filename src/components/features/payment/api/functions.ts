import { PaymentMethod, PaymentStatus } from '@/types';

// Import utilities from centralized location
import { formatCurrency } from '../../../../lib/utils/index';

/**
 * Get payment method icon
 */
export const getPaymentMethodIcon = (method: PaymentMethod): string => {
  switch (method) {
    case 'ORANGE_MONEY':
    case 'MTN_MOMO':
      return '📱';
    case 'CREDIT_CARD':
      return '💳';
    case 'PAYPAL':
      return '🅿️';
    case 'STRIPE':
      return '💳';
    default:
      return '💳';
  }
};

/**
 * Get payment method display name
 */
export const getPaymentMethodDisplayName = (method: PaymentMethod): string => {
  switch (method) {
    case 'ORANGE_MONEY':
    case 'MTN_MOMO':
      return 'Mobile Money';
    case 'CREDIT_CARD':
      return 'Credit Card';
    case 'PAYPAL':
      return 'PayPal';
    case 'STRIPE':
      return 'Stripe';
    default:
      return 'Unknown';
  }
};

/**
 * Get payment status icon
 */
export const getPaymentStatusIcon = (status: PaymentStatus): string => {
  switch (status) {
    case 'PENDING':
      return '⏳';
    case 'PROCESSING':
      return '🔄';
    case 'COMPLETED':
      return '✅';
    case 'FAILED':
      return '❌';
    case 'CANCELLED':
      return '🚫';
    case 'REFUNDED':
      return '💰';
    case 'PARTIALLY_REFUNDED':
      return '💸';
    default:
      return '❓';
  }
};

/**
 * Get payment status color
 */
export const getPaymentStatusColor = (status: PaymentStatus): string => {
  switch (status) {
    case 'PENDING':
      return 'text-yellow-600';
    case 'PROCESSING':
      return 'text-blue-600';
    case 'COMPLETED':
      return 'text-green-600';
    case 'FAILED':
      return 'text-red-600';
    case 'CANCELLED':
      return 'text-gray-600';
    case 'REFUNDED':
      return 'text-purple-600';
    case 'PARTIALLY_REFUNDED':
      return 'text-indigo-600';
    default:
      return 'text-gray-600';
  }
};

/**
 * Get payment status badge variant
 */
export const getPaymentStatusBadgeVariant = (
  status: PaymentStatus
): 'default' | 'secondary' | 'destructive' | 'outline' => {
  switch (status) {
    case 'PENDING':
      return 'secondary';
    case 'PROCESSING':
      return 'default';
    case 'COMPLETED':
      return 'default';
    case 'FAILED':
      return 'destructive';
    case 'CANCELLED':
      return 'outline';
    case 'REFUNDED':
      return 'outline';
    case 'PARTIALLY_REFUNDED':
      return 'outline';
    default:
      return 'outline';
  }
};

/**
 * Check if payment is successful
 */
export const isPaymentSuccessful = (status: PaymentStatus): boolean => {
  return status === 'COMPLETED';
};

/**
 * Check if payment is pending
 */
export const isPaymentPending = (status: PaymentStatus): boolean => {
  return ['PENDING', 'PROCESSING'].includes(status);
};

/**
 * Check if payment failed
 */
export const isPaymentFailed = (status: PaymentStatus): boolean => {
  return ['FAILED', 'CANCELLED'].includes(status);
};

/**
 * Check if payment can be refunded
 */
export const canRefundPayment = (status: PaymentStatus): boolean => {
  return status === 'COMPLETED';
};

/**
 * Check if payment can be retried
 */
export const canRetryPayment = (status: PaymentStatus): boolean => {
  return status === 'FAILED';
};

// ===== PAYMENT-SPECIFIC UTILITY FUNCTIONS =====

/**
 * Generate transaction ID
 */
export const generateTransactionId = (): string => {
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `TXN${timestamp}${random}`;
};

/**
 * Generate payment reference
 */
export const generatePaymentReference = (): string => {
  const timestamp = Date.now().toString().slice(-10);
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `PAY${timestamp}${random}`;
};

/**
 * Calculate exchange rate
 */
export const calculateExchangeRate = (
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  rates: Record<string, number>
): number => {
  if (fromCurrency === toCurrency) return amount;

  const fromRate = rates[fromCurrency] || 1;
  const toRate = rates[toCurrency] || 1;

  return (amount / fromRate) * toRate;
};

/**
 * Convert currency amount
 */
export const convertCurrency = (
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  rates: Record<string, number>
): number => {
  return calculateExchangeRate(amount, fromCurrency, toCurrency, rates);
};

/**
 * Format currency with exchange rate
 */
export const formatCurrencyWithRate = (
  amount: number,
  currency: string,
  rates: Record<string, number>,
  baseCurrency: string = 'XAF'
): string => {
  const convertedAmount = convertCurrency(
    amount,
    currency,
    baseCurrency,
    rates
  );
  return formatCurrency(convertedAmount, baseCurrency);
};

/**
 * Validate card number (Luhn algorithm)
 */
export const validateCardNumber = (cardNumber: string): boolean => {
  const cleaned = cardNumber.replace(/\D/g, '');
  if (cleaned.length < 13 || cleaned.length > 19) return false;

  let sum = 0;
  let isEven = false;

  for (let i = cleaned.length - 1; i >= 0; i--) {
    let digit = parseInt(cleaned[i]);

    if (isEven) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    isEven = !isEven;
  }

  return sum % 10 === 0;
};

/**
 * Get card type from number
 */
export const getCardType = (cardNumber: string): string => {
  const cleaned = cardNumber.replace(/\D/g, '');

  if (cleaned.startsWith('4')) return 'Visa';
  if (cleaned.startsWith('5') || cleaned.startsWith('2')) return 'Mastercard';
  if (cleaned.startsWith('3')) return 'American Express';
  if (cleaned.startsWith('6')) return 'Discover';

  return 'Unknown';
};

/**
 * Format card number for display
 */
export const formatCardNumber = (cardNumber: string): string => {
  const cleaned = cardNumber.replace(/\D/g, '');
  const groups = cleaned.match(/.{1,4}/g) || [];
  return groups.join(' ');
};

/**
 * Mask card number
 */
export const maskCardNumber = (cardNumber: string): string => {
  const cleaned = cardNumber.replace(/\D/g, '');
  if (cleaned.length < 8) return cardNumber;

  const firstFour = cleaned.slice(0, 4);
  const lastFour = cleaned.slice(-4);
  const middle = '*'.repeat(cleaned.length - 8);

  return `${firstFour}${middle}${lastFour}`;
};

/**
 * Validate CVV
 */
export const validateCVV = (cvv: string, cardType: string): boolean => {
  const cleaned = cvv.replace(/\D/g, '');

  if (cardType === 'American Express') {
    return cleaned.length === 4;
  }

  return cleaned.length === 3;
};

/**
 * Validate expiry date
 */
export const validateExpiryDate = (expiryDate: string): boolean => {
  const cleaned = expiryDate.replace(/\D/g, '');
  if (cleaned.length !== 4) return false;

  const month = parseInt(cleaned.slice(0, 2));
  const year = parseInt(cleaned.slice(2, 4)) + 2000;

  if (month < 1 || month > 12) return false;

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  if (year < currentYear) return false;
  if (year === currentYear && month < currentMonth) return false;

  return true;
};

/**
 * Format expiry date
 */
export const formatExpiryDate = (expiryDate: string): string => {
  const cleaned = expiryDate.replace(/\D/g, '');
  if (cleaned.length >= 2) {
    return cleaned.slice(0, 2) + '/' + cleaned.slice(2, 4);
  }
  return cleaned;
};

/**
 * Calculate payment fees
 */
export const calculatePaymentFees = (
  amount: number,
  paymentMethod: PaymentMethod
): number => {
  const feeRates: Record<PaymentMethod, number> = {
    MTN_MOMO: 0.02, // 2%
    ORANGE_MONEY: 0.02, // 2%
    CREDIT_CARD: 0.035, // 3.5%
    PAYPAL: 0.034, // 3.4%
    STRIPE: 0.029, // 2.9%
    CASH_ON_DELIVERY: 0.05, // 5%
  };

  const rate = feeRates[paymentMethod] || 0.03; // Default 3%
  return Math.round(amount * rate);
};

/**
 * Calculate total payment amount with fees
 */
export const calculateTotalPaymentAmount = (
  amount: number,
  paymentMethod: PaymentMethod
): number => {
  const fees = calculatePaymentFees(amount, paymentMethod);
  return amount + fees;
};

/**
 * Get payment method fees
 */
export const getPaymentMethodFees = (paymentMethod: PaymentMethod): string => {
  const feeRates: Record<PaymentMethod, number> = {
    MTN_MOMO: 0.02,
    ORANGE_MONEY: 0.02,
    CREDIT_CARD: 0.035,
    PAYPAL: 0.034,
    STRIPE: 0.029,
    CASH_ON_DELIVERY: 0.05,
  };

  const rate = feeRates[paymentMethod] || 0.03;
  return `${(rate * 100).toFixed(1)}%`;
};

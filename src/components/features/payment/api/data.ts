// Payment method configuration
export const PAYMENT_METHODS = {
  ORANGE_MONEY: {
    id: 'ORANGE_MONEY',
    name: 'Orange Money',
    icon: '🟠',
    color: '#FF6B35',
    supportedCurrencies: ['XOF', 'XAF', 'EUR'],
    fees: {
      percentage: 2.5,
      minimum: 100,
      maximum: 10000,
    },
    limits: {
      daily: 500000,
      monthly: 2000000,
      perTransaction: 100000,
    },
  },
  MTN_MOMO: {
    id: 'MTN_MOMO',
    name: 'MTN Mobile Money',
    icon: '🟡',
    color: '#FFCC02',
    supportedCurrencies: ['XOF', 'XAF', 'EUR'],
    fees: {
      percentage: 2.0,
      minimum: 50,
      maximum: 5000,
    },
    limits: {
      daily: 300000,
      monthly: 1500000,
      perTransaction: 75000,
    },
  },
  STRIPE: {
    id: 'STRIPE',
    name: 'Card Payment',
    icon: '💳',
    color: '#635BFF',
    supportedCurrencies: ['EUR', 'USD', 'XOF', 'XAF'],
    fees: {
      percentage: 2.9,
      minimum: 30,
      maximum: null,
    },
    limits: {
      daily: 50000,
      monthly: 200000,
      perTransaction: 25000,
    },
  },
} as const;

// Payment status configurations
export const PAYMENT_STATUS_CONFIG = {
  PENDING: {
    label: 'Pending',
    color: 'orange',
    icon: '⏳',
    description: 'Payment is being processed',
  },
  SUCCESS: {
    label: 'Success',
    color: 'green',
    icon: '✅',
    description: 'Payment completed successfully',
  },
  FAILED: {
    label: 'Failed',
    color: 'red',
    icon: '❌',
    description: 'Payment failed or was declined',
  },
  CANCELLED: {
    label: 'Cancelled',
    color: 'gray',
    icon: '🚫',
    description: 'Payment was cancelled',
  },
  REFUNDED: {
    label: 'Refunded',
    color: 'blue',
    icon: '↩️',
    description: 'Payment was refunded',
  },
} as const;

// Currency configurations
export const CURRENCY_CONFIG = {
  XOF: {
    code: 'XOF',
    symbol: 'F CFA',
    name: 'West African CFA Franc',
    decimals: 0,
    position: 'after',
  },
  XAF: {
    code: 'XAF',
    symbol: 'FCFA',
    name: 'Central African CFA Franc',
    decimals: 0,
    position: 'after',
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    name: 'Euro',
    decimals: 2,
    position: 'before',
  },
  USD: {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    decimals: 2,
    position: 'before',
  },
} as const;

// Mock exchange rates (in production, this should come from a real API)
export const MOCK_EXCHANGE_RATES = {
  XOF: {
    EUR: 0.00152,
    USD: 0.00163,
    XAF: 1.0,
  },
  XAF: {
    EUR: 0.00152,
    USD: 0.00163,
    XOF: 1.0,
  },
  EUR: {
    XOF: 655.957,
    XAF: 655.957,
    USD: 1.07,
  },
  USD: {
    XOF: 612.85,
    XAF: 612.85,
    EUR: 0.93,
  },
} as const;

// Payment timeout configurations
export const PAYMENT_TIMEOUTS = {
  ORANGE_MONEY: 300000, // 5 minutes
  MTN_MOMO: 300000, // 5 minutes
  STRIPE: 600000, // 10 minutes
} as const;

// Payment polling intervals
export const POLLING_INTERVALS = {
  initial: 2000, // 2 seconds
  normal: 5000, // 5 seconds
  slow: 10000, // 10 seconds
  timeout: 30000, // 30 seconds
} as const;

// Mock payment records for development
export const MOCK_PAYMENT_RECORDS = [
  {
    id: 'pay_1',
    transactionId: 'txn_orange_001',
    userId: 'user_1',
    amount: 50000,
    currency: 'XAF',
    method: 'ORANGE_MONEY',
    status: 'SUCCESS',
    gameId: 'game_1',
    productId: null,
    description: 'Game ticket purchase',
    timestamp: Date.now() - 86400000, // 1 day ago
    completedAt: Date.now() - 86399000,
  },
  {
    id: 'pay_2',
    transactionId: 'txn_mtn_002',
    userId: 'user_1',
    amount: 25000,
    currency: 'XAF',
    method: 'MTN_MOMO',
    status: 'PENDING',
    gameId: 'game_2',
    productId: null,
    description: 'Game ticket purchase',
    timestamp: Date.now() - 3600000, // 1 hour ago
    completedAt: null,
  },
] as const;

// Utility functions for payment data
export const getPaymentMethodInfo = (methodId: string) => {
  return PAYMENT_METHODS[methodId as keyof typeof PAYMENT_METHODS] || null;
};

export const getPaymentStatusInfo = (status: string) => {
  return (
    PAYMENT_STATUS_CONFIG[status as keyof typeof PAYMENT_STATUS_CONFIG] || null
  );
};

export const getCurrencyInfo = (currencyCode: string) => {
  return CURRENCY_CONFIG[currencyCode as keyof typeof CURRENCY_CONFIG] || null;
};

export const formatPaymentAmount = (
  amount: number,
  currency: string
): string => {
  const currencyInfo = getCurrencyInfo(currency);
  if (!currencyInfo) return `${amount}`;

  const formattedAmount =
    currencyInfo.decimals > 0
      ? (amount / Math.pow(10, currencyInfo.decimals)).toFixed(
          currencyInfo.decimals
        )
      : amount.toString();

  return currencyInfo.position === 'before'
    ? `${currencyInfo.symbol}${formattedAmount}`
    : `${formattedAmount} ${currencyInfo.symbol}`;
};

export const calculatePaymentFeesById = (
  amount: number,
  methodId: string
): number => {
  const method = getPaymentMethodInfo(methodId);
  if (!method) return 0;

  const percentageFee: number = (amount * method.fees.percentage) / 100;
  const fee: number = Math.max(method.fees.minimum, percentageFee);

  return method.fees.maximum ? Math.min(fee, method.fees.maximum) : fee;
};

export const isPaymentMethodSupported = (
  methodId: string,
  currency: string
): boolean => {
  const method = getPaymentMethodInfo(methodId);
  return method
    ? method.supportedCurrencies.includes(currency as 'XAF' | 'XOF' | 'EUR')
    : false;
};

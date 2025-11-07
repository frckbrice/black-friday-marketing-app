import * as crypto from 'crypto';
import { validateForm } from './client-utils';
import { logSecurityEvent } from './middleware';

// Secure payment data interface
export interface SecurePaymentData {
  amount: number;
  currency: string;
  userId: string;
  gameId?: string;
  productId?: string; // For marketplace products
  orderId?: string; // For order payments
  paymentMethod: 'MTN_MOMO' | 'ORANGE_MONEY'; // Updated payment methods
  phoneNumber: string; // Added phone number for mobile money
  paymentType: 'GAME' | 'PRODUCT' | 'ORDER'; // To distinguish between payment types
  metadata?: Record<string, string>;
}

// Payment validation result
export interface PaymentValidationResult {
  isValid: boolean;
  errors: string[];
  sanitizedData?: SecurePaymentData;
  riskScore?: number;
}

// Validate payment data
export function validatePaymentData(
  data: unknown,
  userId: string
): PaymentValidationResult {
  const errors: string[] = [];
  let riskScore = 0;

  // Type guard to ensure data is an object
  if (!data || typeof data !== 'object') {
    return {
      isValid: false,
      errors: ['Invalid payment data format'],
      riskScore: 100,
    };
  }

  const paymentData = data as Record<string, any>;

  // Basic validation - flexible for both games and products
  const validationFields: Record<string, string> = {
    amount: 'price',
    currency: 'productName',
    paymentMethod: 'productName',
    phoneNumber: 'phoneNumber',
    paymentType: 'productName',
  };

  // Add gameId, productId, or orderId validation based on payment type
  if (paymentData.paymentType === 'GAME' || paymentData.gameId) {
    validationFields.gameId = 'productName';
  }
  if (paymentData.paymentType === 'PRODUCT' || paymentData.productId) {
    validationFields.productId = 'productName';
  }
  if (paymentData.paymentType === 'ORDER' || paymentData.orderId) {
    validationFields.orderId = 'productName';
  }

  const formValidation = validateForm(paymentData, validationFields);

  if (!formValidation.isValid) {
    Object.values(formValidation.errors)
      .flat()
      .forEach(error => {
        errors.push(error);
      });
  }

  // Additional payment-specific validation
  const amount = Number(paymentData.amount);
  if (isNaN(amount) || amount <= 0) {
    errors.push('Invalid payment amount');
    riskScore += 30;
  }

  if (amount > 10000) {
    // $10,000 limit
    errors.push('Payment amount exceeds maximum limit');
    riskScore += 50;
  }

  // Validate currency code
  const validCurrencies = ['USD', 'EUR', 'GBP', 'CAD', 'XAF', 'XOF']; // Add supported currencies
  if (!validCurrencies.includes(paymentData.currency)) {
    errors.push('Unsupported currency');
    riskScore += 20;
  }

  // Validate payment method
  const validMethods = ['MTN_MOMO', 'ORANGE_MONEY'];
  if (!validMethods.includes(paymentData.paymentMethod)) {
    errors.push('Invalid payment method');
    riskScore += 40;
  }

  // User validation
  if (!userId || userId !== paymentData.userId) {
    errors.push('User authentication mismatch');
    riskScore += 100; // High risk
  }

  // Risk assessment
  if (paymentData.metadata && Object.keys(paymentData.metadata).length > 10) {
    riskScore += 10; // Too much metadata could be suspicious
  }

  const sanitizedData: SecurePaymentData = {
    amount: Number(paymentData.amount),
    currency: String(paymentData.currency).toUpperCase(),
    userId: String(paymentData.userId),
    paymentMethod: String(paymentData.paymentMethod).toUpperCase() as any,
    phoneNumber: String(paymentData.phoneNumber),
    paymentType: (paymentData.paymentType ||
      (paymentData.gameId
        ? 'GAME'
        : paymentData.orderId
          ? 'ORDER'
          : 'PRODUCT')) as 'GAME' | 'PRODUCT' | 'ORDER',
    metadata: paymentData.metadata
      ? sanitizeMetadata(paymentData.metadata)
      : undefined,
  };

  // Add gameId, productId, or orderId based on payment type
  if (paymentData.gameId) {
    sanitizedData.gameId = String(paymentData.gameId);
  }
  if (paymentData.productId) {
    sanitizedData.productId = String(paymentData.productId);
  }
  if (paymentData.orderId) {
    sanitizedData.orderId = String(paymentData.orderId);
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitizedData: errors.length === 0 ? sanitizedData : undefined,
    riskScore,
  };
}

// Sanitize payment metadata
function sanitizeMetadata(metadata: unknown): Record<string, string> {
  const sanitized: Record<string, string> = {};
  const allowedKeys = [
    'orderReference',
    'customerNote',
    'productSku',
    'campaignId',
  ];

  if (typeof metadata !== 'object' || metadata === null) return {};

  for (const [key, value] of Object.entries(metadata)) {
    if (allowedKeys.includes(key) && typeof value === 'string') {
      sanitized[key] = String(value).slice(0, 100); // Limit length
    }
  }

  return sanitized;
}

// Generate secure payment reference
export function generatePaymentReference(
  userId: string,
  itemId: string, // Can be gameId or productId
  amount: number
): string {
  const timestamp = Date.now();
  const randomBytes = crypto.randomBytes(4).toString('hex');
  const hash = crypto
    .createHash('sha256')
    .update(`${userId}-${itemId}-${amount}-${timestamp}`)
    .digest('hex')
    .slice(0, 8);

  return `PAY-${hash}-${randomBytes}`.toUpperCase();
}

// Verify payment signature/webhook
export function verifyPaymentSignature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  try {
    const computedSignature = crypto
      .createHmac('sha256', secret)
      .update(payload, 'utf8')
      .digest('hex');

    // Time-safe comparison
    return crypto.timingSafeEqual(
      Buffer.from(signature, 'hex'),
      Buffer.from(computedSignature, 'hex')
    );
  } catch (error) {
    logSecurityEvent(
      'payment_signature_verification_failed',
      {
        error: String(error),
        signatureLength: signature?.length || 0,
      },
      'error'
    );
    return false;
  }
}

// Detect fraudulent payment patterns
export function detectPaymentFraud(
  paymentData: SecurePaymentData,
  userHistory: {
    recentPayments: number;
    totalSpent24h: number;
    failedAttempts: number;
    accountAge: number; // days
  }
): {
  isFraudulent: boolean;
  riskFactors: string[];
  riskScore: number;
} {
  const riskFactors: string[] = [];
  let riskScore = 0;

  // Velocity checks
  if (userHistory.recentPayments > 5) {
    riskFactors.push('High payment frequency');
    riskScore += 25;
  }

  if (userHistory.totalSpent24h > 1000) {
    riskFactors.push('High spending in 24h');
    riskScore += 30;
  }

  if (userHistory.failedAttempts > 3) {
    riskFactors.push('Multiple failed payment attempts');
    riskScore += 40;
  }

  // Account age check
  if (userHistory.accountAge < 1) {
    riskFactors.push('New account');
    riskScore += 20;
  }

  // Amount-based checks
  if (paymentData.amount > 500) {
    riskFactors.push('High-value transaction');
    riskScore += 15;
  }

  // Pattern detection
  if (paymentData.amount % 1 === 0 && paymentData.amount > 100) {
    // Round numbers over $100 can be suspicious
    riskScore += 5;
  }

  return {
    isFraudulent: riskScore >= 70,
    riskFactors,
    riskScore,
  };
}

// Secure payment processing wrapper
export async function processSecurePayment(
  paymentData: SecurePaymentData,
  userContext: {
    ip: string;
    userAgent: string;
    userId: string;
    sessionId?: string;
  }
): Promise<{
  success: boolean;
  paymentId?: string;
  error?: string;
  requiresVerification?: boolean;
}> {
  try {
    // Log payment attempt
    logSecurityEvent('payment_attempt', {
      userId: userContext.userId,
      amount: paymentData.amount,
      currency: paymentData.currency,
      method: paymentData.paymentMethod,
      ip: userContext.ip,
      userAgent: userContext.userAgent,
    });

    // Generate unique payment ID
    const itemId =
      paymentData.gameId || paymentData.orderId || paymentData.productId || '';
    const paymentId = generatePaymentReference(
      paymentData.userId,
      itemId,
      paymentData.amount
    );

    // Process payment based on method
    let paymentResult;

    switch (paymentData.paymentMethod) {
      case 'MTN_MOMO':
        paymentResult = await processMTNPayment(paymentData, paymentId);
        break;
      case 'ORANGE_MONEY':
        paymentResult = await processOrangePayment(paymentData, paymentId);
        break;
      default:
        throw new Error('Unsupported payment method');
    }

    if (!paymentResult.success) {
      throw new Error(paymentResult.error || 'Payment processing failed');
    }

    // Log successful payment
    logSecurityEvent(
      'payment_success',
      {
        paymentId,
        userId: userContext.userId,
        amount: paymentData.amount,
      },
      'info'
    );

    return {
      success: true,
      paymentId,
    };
  } catch (error) {
    // Log failed payment
    logSecurityEvent(
      'payment_failed',
      {
        userId: userContext.userId,
        error: String(error),
        amount: paymentData.amount,
        ip: userContext.ip,
      },
      'error'
    );

    return {
      success: false,
      error: 'Payment processing failed',
    };
  }
}

// Encrypt sensitive payment data for storage
export function encryptPaymentData(data: string, key?: string): string {
  const encryptionKey = key || process.env.PAYMENT_ENCRYPTION_KEY;
  if (!encryptionKey) {
    throw new Error('Encryption key not configured');
  }

  // Create a 32-byte key and IV
  const keyBuffer = crypto.createHash('sha256').update(encryptionKey).digest();
  const iv = crypto.randomBytes(16);

  const cipher = crypto.createCipheriv('aes-256-cbc', keyBuffer, iv);
  let encrypted = cipher.update(data, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  // Return IV + encrypted data
  return iv.toString('hex') + ':' + encrypted;
}

// Decrypt sensitive payment data
export function decryptPaymentData(
  encryptedData: string,
  key?: string
): string {
  const decryptionKey = key || process.env.PAYMENT_ENCRYPTION_KEY;
  if (!decryptionKey) {
    throw new Error('Decryption key not configured');
  }

  // Split IV and encrypted data
  const [ivHex, encrypted] = encryptedData.split(':');
  const iv = Buffer.from(ivHex, 'hex');

  // Create a 32-byte key
  const keyBuffer = crypto.createHash('sha256').update(decryptionKey).digest();

  const decipher = crypto.createDecipheriv('aes-256-cbc', keyBuffer, iv);
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}

// Validate payment webhook authenticity
export function validatePaymentWebhook(
  body: unknown,
  headers: Record<string, string>,
  expectedSource: string
): boolean {
  // Implementation depends on payment provider
  switch (expectedSource) {
    case 'NOKASH': {
      // Validate NOKASH webhook signature
      const nokashSignature = headers['x-nokash-signature'];
      return nokashSignature
        ? verifyPaymentSignature(
            JSON.stringify(body),
            nokashSignature,
            process.env.NOKASH_WEBHOOK_SECRET || ''
          )
        : false;
    }

    case 'STRIPE': {
      // Validate Stripe webhook signature
      const stripeSignature = headers['stripe-signature'];
      return stripeSignature
        ? verifyPaymentSignature(
            JSON.stringify(body),
            stripeSignature,
            process.env.STRIPE_WEBHOOK_SECRET || ''
          )
        : false;
    }

    default:
      return false;
  }
}

// Payment processing functions
async function processMTNPayment(
  paymentData: SecurePaymentData,
  paymentId: string
): Promise<{ success: boolean; error?: string; transactionId?: string }> {
  try {
    // Call MTN Mobile Money API via NOKASH
    const response = await fetch('/api/payment/initiate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: paymentData.amount,
        currency: paymentData.currency,
        phoneNumber: paymentData.phoneNumber,
        paymentMethod: 'MTN_MOMO',
        gameId: paymentData.gameId,
        productId: paymentData.productId,
        orderId: paymentData.orderId,
        paymentType: paymentData.paymentType,
        userId: paymentData.userId,
        paymentId,
      }),
    });

    const result = await response.json();

    if (result.success) {
      return {
        success: true,
        transactionId: result.transactionId,
      };
    } else {
      return {
        success: false,
        error: result.error || 'MTN payment failed',
      };
    }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'MTN payment processing failed',
    };
  }
}

async function processOrangePayment(
  paymentData: SecurePaymentData,
  paymentId: string
): Promise<{ success: boolean; error?: string; transactionId?: string }> {
  try {
    // Call Orange Money API via NOKASH
    const response = await fetch('/api/payment/initiate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: paymentData.amount,
        currency: paymentData.currency,
        phoneNumber: paymentData.phoneNumber,
        paymentMethod: 'ORANGE_MONEY',
        gameId: paymentData.gameId,
        productId: paymentData.productId,
        orderId: paymentData.orderId,
        paymentType: paymentData.paymentType,
        userId: paymentData.userId,
        paymentId,
      }),
    });

    const result = await response.json();

    if (result.success) {
      return {
        success: true,
        transactionId: result.transactionId,
      };
    } else {
      return {
        success: false,
        error: result.error || 'Orange Money payment failed',
      };
    }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Orange payment processing failed',
    };
  }
}

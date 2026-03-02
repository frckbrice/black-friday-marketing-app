import { apiLogger } from '@/lib/utils/api-logger';
import { NextRequest, NextResponse } from 'next/server';
import { logger } from '../../../../lib/utils/logger';

interface SMSRequest {
  phoneNumber: string;
  message?: string;
  type?: 'verification' | 'notification' | 'ticket';
  ticketId?: string;
  userId?: string;
}

interface SMSResult {
  success: boolean;
  messageId: string;
  message: string;
  provider: string;
  cost?: number;
}

// SMS Provider implementations

// Orange Cameroon SMS API
async function sendViaOrangeCameroon(
  phoneNumber: string,
  message: string
): Promise<SMSResult> {
  const orangeUrl = process.env.ORANGE_SMS_API_URL;
  const orangeToken = process.env.ORANGE_SMS_API_TOKEN;
  const orangeClientId = process.env.ORANGE_SMS_CLIENT_ID;

  if (!orangeUrl || !orangeToken || !orangeClientId) {
    throw new Error('Orange Cameroon SMS API credentials not configured');
  }

  // Orange Cameroon SMS API format
  const response = await fetch(
    `${orangeUrl}/smsmessaging/v1/outbound/${orangeClientId}/requests`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${orangeToken}`,
        Accept: 'application/json',
      },
      body: JSON.stringify({
        outboundSMSMessageRequest: {
          address: [`tel:${phoneNumber}`],
          senderAddress: `tel:${process.env.ORANGE_SMS_SENDER || 'LOTTERY'}`,
          outboundSMSTextMessage: {
            message: message,
          },
        },
      }),
    }
  );

  if (!response.ok) {
    const errorData = await response.text();
    throw new Error(`Orange SMS API error (${response.status}): ${errorData}`);
  }

  const result = await response.json();

  return {
    success: true,
    messageId:
      result.outboundSMSMessageRequest?.resourceURL || `orange_${Date.now()}`,
    message: 'SMS sent via Orange Cameroon',
    provider: 'Orange Cameroon',
    cost: 0, // Cost depends on Orange pricing
  };
}

// MTN Cameroon SMS API
async function sendViaMTNCameroon(
  phoneNumber: string,
  message: string
): Promise<SMSResult> {
  const mtnUrl = process.env.MTN_SMS_API_URL;
  const mtnToken = process.env.MTN_SMS_API_TOKEN;
  const mtnSenderId = process.env.MTN_SMS_SENDER_ID;

  if (!mtnUrl || !mtnToken) {
    throw new Error('MTN Cameroon SMS API credentials not configured');
  }

  // MTN SMS API format (generic format, may need adjustment)
  const response = await fetch(`${mtnUrl}/v1/sms/send`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${mtnToken}`,
      Accept: 'application/json',
    },
    body: JSON.stringify({
      from: mtnSenderId || 'LOTTERY',
      to: phoneNumber,
      text: message,
      type: 'text',
    }),
  });

  if (!response.ok) {
    const errorData = await response.text();
    throw new Error(`MTN SMS API error (${response.status}): ${errorData}`);
  }

  const result = await response.json();

  return {
    success: true,
    messageId: result.messageId || result.id || `mtn_${Date.now()}`,
    message: 'SMS sent via MTN Cameroon',
    provider: 'MTN Cameroon',
    cost: result.cost || 0,
  };
}

// Generic SMS Gateway for other Cameroon providers
async function sendViaCameroonSMSGateway(
  phoneNumber: string,
  message: string
): Promise<SMSResult> {
  const gatewayUrl = process.env.CAMEROON_SMS_GATEWAY_URL;
  const gatewayApiKey = process.env.CAMEROON_SMS_GATEWAY_API_KEY;
  const gatewaySenderId = process.env.CAMEROON_SMS_SENDER_ID;

  if (!gatewayUrl) {
    throw new Error('Cameroon SMS gateway not configured');
  }

  const response = await fetch(gatewayUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(gatewayApiKey && { Authorization: `Bearer ${gatewayApiKey}` }),
    },
    body: JSON.stringify({
      from: gatewaySenderId || 'LOTTERY',
      to: phoneNumber,
      message: message,
      country: 'CM', // Cameroon country code
    }),
  });

  if (!response.ok) {
    const errorData = await response.text();
    throw new Error(
      `Cameroon SMS gateway error (${response.status}): ${errorData}`
    );
  }

  const result = await response.json();

  return {
    success: true,
    messageId: result.messageId || result.id || `cm_gateway_${Date.now()}`,
    message: 'SMS sent via Cameroon SMS Gateway',
    provider: 'Cameroon SMS Gateway',
    cost: result.cost || 0,
  };
}

async function sendViaTwilio(
  phoneNumber: string,
  message: string
): Promise<SMSResult> {
  const twilioAccountSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioAuthToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioFromNumber = process.env.TWILIO_FROM_NUMBER;

  if (!twilioAccountSid || !twilioAuthToken || !twilioFromNumber) {
    throw new Error('Twilio credentials not configured');
  }

  const url = `https://api.twilio.com/2010-04-01/Accounts/${twilioAccountSid}/Messages.json`;
  const auth = Buffer.from(`${twilioAccountSid}:${twilioAuthToken}`).toString(
    'base64'
  );

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      To: phoneNumber.startsWith('+') ? phoneNumber : `+237${phoneNumber}`,
      From: twilioFromNumber,
      Body: message,
    }),
  });

  if (!response.ok) {
    const errorData = await response.text();
    throw new Error(`Twilio API error (${response.status}): ${errorData}`);
  }

  const result = await response.json();

  return {
    success: true,
    messageId: result.sid,
    message: 'SMS sent via Twilio',
    provider: 'Twilio',
  };
}

async function sendViaLocalGateway(
  phoneNumber: string,
  message: string
): Promise<SMSResult> {
  const gatewayUrl = process.env.LOCAL_SMS_GATEWAY_URL;
  const gatewayApiKey = process.env.LOCAL_SMS_GATEWAY_API_KEY;

  if (!gatewayUrl) {
    throw new Error('Local SMS gateway not configured');
  }

  const response = await fetch(gatewayUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(gatewayApiKey && { Authorization: `Bearer ${gatewayApiKey}` }),
    },
    body: JSON.stringify({
      phone: phoneNumber,
      message: message,
      sender: process.env.SMS_SENDER_ID || 'LOTTERY',
    }),
  });

  if (!response.ok) {
    const errorData = await response.text();
    throw new Error(`Local gateway error (${response.status}): ${errorData}`);
  }

  const result = await response.json();

  return {
    success: true,
    messageId: result.messageId || result.id || `local_${Date.now()}`,
    message: 'SMS sent via Local Gateway',
    provider: 'Local Gateway',
  };
}

// Fallback mock implementation for development
async function sendMockSMS(
  _phoneNumber: string,
  _message: string
): Promise<SMSResult> {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Use parameters to avoid unused variable warnings
  logger.info('Mock SMS sent to:', {
    phoneNumber: _phoneNumber,
    message: _message,
  });

  return {
    success: true,
    messageId: `mock_${Date.now()}`,
    message: 'SMS sent (development mode)',
    provider: 'Mock',
  };
}

// Main SMS sending function that chooses the best provider
async function sendSMS(
  phoneNumber: string,
  message: string,
  type?: string
): Promise<SMSResult> {
  const isProduction = process.env.NODE_ENV === 'production';
  const isCameroonNumber = /^(237)?(6[5-9])\d{7}$/.test(
    phoneNumber.replace(/[\s-()]/g, '')
  );

  // In development, always use mock
  if (!isProduction) {
    return sendMockSMS(phoneNumber, message);
  }

  // For verification SMS, recommend using Firebase Phone Auth on client-side
  if (type === 'verification') {
    return {
      success: true,
      messageId: `firebase_auth_${Date.now()}`,
      message:
        'Please use Firebase Phone Auth for verification SMS. This provides better security and delivery rates.',
      provider: 'Firebase Auth (Recommended)',
    };
  }

  // Production SMS provider selection logic for non-verification messages
  const providers = [];

  // For Cameroon numbers, prefer local operators first
  if (isCameroonNumber) {
    // Orange Cameroon (most popular in Cameroon)
    if (process.env.ORANGE_SMS_API_URL && process.env.ORANGE_SMS_API_TOKEN) {
      providers.push('orange_cameroon');
    }

    // MTN Cameroon (second largest)
    if (process.env.MTN_SMS_API_URL && process.env.MTN_SMS_API_TOKEN) {
      providers.push('mtn_cameroon');
    }

    // Generic Cameroon SMS Gateway
    if (process.env.CAMEROON_SMS_GATEWAY_URL) {
      providers.push('cameroon_gateway');
    }
  }

  // Twilio as international fallback (works worldwide)
  if (process.env.TWILIO_ACCOUNT_SID) {
    providers.push('twilio');
  }

  // Local gateway as last option
  if (process.env.LOCAL_SMS_GATEWAY_URL) {
    providers.push('local');
  }

  // Try providers in order
  let lastError: Error | null = null;

  for (const provider of providers) {
    try {
      switch (provider) {
        case 'orange_cameroon':
          return await sendViaOrangeCameroon(phoneNumber, message);
        case 'mtn_cameroon':
          return await sendViaMTNCameroon(phoneNumber, message);
        case 'cameroon_gateway':
          return await sendViaCameroonSMSGateway(phoneNumber, message);
        case 'twilio':
          return await sendViaTwilio(phoneNumber, message);
        case 'local':
          return await sendViaLocalGateway(phoneNumber, message);
      }
    } catch (error) {
      apiLogger.error(`SMS provider ${provider} failed:`, error);
      lastError = error as Error;
      continue;
    }
  }

  // If all providers failed
  if (lastError) {
    throw new Error(
      `All SMS providers failed. Last error: ${lastError.message}`
    );
  }

  // No providers configured, use mock even in production (with warning)
  apiLogger.warn('No SMS providers configured for production, using mock');
  return sendMockSMS(phoneNumber, message);
}

export async function POST(request: NextRequest) {
  try {
    const body: SMSRequest = await request.json();
    const {
      phoneNumber,
      message,
      type = 'notification',
      ticketId,
      userId,
    } = body;

    // Validate required fields
    if (!phoneNumber) {
      return NextResponse.json(
        { success: false, error: 'Phone number is required' },
        { status: 400 }
      );
    }

    // Generate verification code for verification type
    let finalMessage = message;
    let verificationCode: string | undefined;

    if (type === 'verification') {
      verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
      finalMessage = `Your verification code is: ${verificationCode}. Valid for 10 minutes.`;
    }

    if (!finalMessage) {
      return NextResponse.json(
        {
          success: false,
          error: 'Message is required for non-verification SMS',
        },
        { status: 400 }
      );
    }

    // Validate phone number format for Cameroon
    const cleanPhone = phoneNumber.replace(/[\s-()]/g, '');
    const isValidPhone = /^(237)?(6[5-9])\d{7}$/.test(cleanPhone);

    if (!isValidPhone) {
      return NextResponse.json(
        { success: false, error: 'Invalid phone number format for Cameroon' },
        { status: 400 }
      );
    }

    // Store verification code if this is a verification SMS
    if (type === 'verification' && verificationCode) {
      const { storeVerificationCode } = await import(
        '@/lib/services/verificationCodeStore'
      );
      storeVerificationCode(cleanPhone, verificationCode);
    }

    // Log SMS for monitoring
    const smsLog = {
      phoneNumber: cleanPhone,
      message: finalMessage,
      type,
      ticketId,
      userId,
      timestamp: new Date().toISOString(),
      status: 'sent',
    };

    if (process.env.NODE_ENV === 'development') {
      // apiLogger.log('SMS Log:', smsLog);
    }
    // Determine SMS provider based on phone number and environment
    const smsResult = await sendSMS(cleanPhone, finalMessage, type);

    return NextResponse.json({
      success: true,
      messageId: smsResult.messageId,
      message: smsResult.message,
      provider: smsResult.provider,
      data: process.env.NODE_ENV === 'development' ? smsLog : undefined,
    });
  } catch (error) {
    apiLogger.error('Error sending SMS:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to send SMS',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

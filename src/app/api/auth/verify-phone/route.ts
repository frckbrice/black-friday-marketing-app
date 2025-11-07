import {
  deleteVerificationCode,
  getVerificationCode,
} from '@/lib/services/verificationCodeStore';
import { apiLogger } from '@/lib/utils/api-logger';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { phoneNumber, verificationCode } = await request.json();

    // Validate input
    if (!phoneNumber || !verificationCode) {
      return NextResponse.json(
        {
          success: false,
          error: 'Phone number and verification code are required',
        },
        { status: 400 }
      );
    }

    // Validate code format
    if (!/^\d{6}$/.test(verificationCode)) {
      return NextResponse.json(
        { success: false, error: 'Invalid verification code format' },
        { status: 400 }
      );
    }

    // Check if code exists and is not expired
    const storedData = getVerificationCode(phoneNumber);
    if (!storedData) {
      return NextResponse.json(
        { success: false, error: 'No verification code found for this number' },
        { status: 400 }
      );
    }

    // Check if code is expired
    if (Date.now() > storedData.expiresAt) {
      deleteVerificationCode(phoneNumber);
      return NextResponse.json(
        { success: false, error: 'Verification code has expired' },
        { status: 400 }
      );
    }

    // Verify the code
    if (storedData.code !== verificationCode) {
      return NextResponse.json(
        { success: false, error: 'Invalid verification code' },
        { status: 400 }
      );
    }

    // Code is valid, remove it from store
    deleteVerificationCode(phoneNumber);

    return NextResponse.json({
      success: true,
      message: 'Phone number verified successfully',
    });
  } catch (error) {
    apiLogger.error('Phone verification error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

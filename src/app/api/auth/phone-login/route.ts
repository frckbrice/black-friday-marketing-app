import { auth, db } from '@/lib/firebase/config';
import {
  deleteVerificationCode,
  getVerificationCode,
} from '@/lib/services/verificationCodeStore';
import { apiLogger } from '@/lib/utils/api-logger';
import { User } from '@/types';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { phoneNumber, verificationCode, firstName, lastName } =
      await request.json();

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

    // Check if user with this phone number already exists
    const cleanPhone = phoneNumber.startsWith('+')
      ? phoneNumber
      : `+237${phoneNumber}`;

    try {
      // Query Firestore to check if user with this phone number exists
      const { collection, query, where, getDocs } = await import(
        'firebase/firestore'
      );
      const usersQuery = query(
        collection(db, 'users'),
        where('phoneNumber', '==', cleanPhone)
      );
      const existingUsers = await getDocs(usersQuery);

      let firebaseUser;
      let isNewUser = false;
      let userData;

      if (!existingUsers.empty) {
        // User exists - this is a login
        const existingUserDoc = existingUsers.docs[0];
        userData = {
          id: existingUserDoc.id,
          ...existingUserDoc.data(),
        } as User;
        isNewUser = false;

        return NextResponse.json({
          success: true,
          message: 'Phone authentication successful',
          user: {
            uid: userData.id,
            phoneNumber: cleanPhone,
            firstName: userData.firstName,
            lastName: userData.lastName,
            isNewUser,
          },
          userData,
        });
      } else {
        // New user - create account
        const tempEmail = `${phoneNumber.replace(/[^0-9]/g, '')}@phone.temp`;
        const tempPassword = Math.random().toString(36).slice(-12);

        try {
          // Create new Firebase user
          const userCredential = await createUserWithEmailAndPassword(
            auth,
            tempEmail,
            tempPassword
          );
          firebaseUser = userCredential.user;
          isNewUser = true;
        } catch (createError: unknown) {
          if (
            (createError as { code?: string })?.code ===
            'auth/email-already-in-use'
          ) {
            // Unlikely but handle it
            return NextResponse.json(
              {
                success: false,
                error: 'Account creation failed. Please try again.',
              },
              { status: 400 }
            );
          }
          throw createError;
        }
      }

      // Create user document in Firestore for new users only
      if (isNewUser && firebaseUser) {
        const tempEmail = `${phoneNumber.replace(/[^0-9]/g, '')}@phone.temp`;
        const newUserData = {
          email: tempEmail, // Temporary email
          phoneNumber: cleanPhone,
          firstName: firstName || 'User',
          lastName: lastName || '',
          role: 'USER' as const,
          status: 'ACTIVE' as const,
          emailVerified: false,
          phoneVerified: true, // Phone is verified through SMS
          createdAt: Date.now(),
          updatedAt: Date.now(),
          preferences: {
            language: 'en',
            theme: 'system',
            notifications: true,
            emailUpdates: false, // No email initially
            smsUpdates: true,
            timezone: 'UTC',
            currency: 'XAF',
          },
          notificationSettings: {
            email: false,
            sms: true,
            push: true,
            inApp: true,
            marketing: false,
            gameUpdates: true,
            winnerAnnouncements: true,
          },
          privacySettings: {
            profileVisibility: 'public' as const,
            showEmail: false,
            showPhone: false,
            allowContact: true,
            dataSharing: false,
          },
          socialMedia: {
            facebook: '',
            twitter: '',
            instagram: '',
            linkedin: '',
          },
        };

        // Save user data to Firestore
        await setDoc(doc(db, 'users', firebaseUser.uid), newUserData);

        return NextResponse.json({
          success: true,
          message: 'Phone authentication successful',
          user: {
            uid: firebaseUser.uid,
            phoneNumber: cleanPhone,
            firstName: newUserData.firstName,
            lastName: newUserData.lastName,
            isNewUser,
          },
          userData: newUserData,
        });
      }
    } catch (firebaseError: unknown) {
      apiLogger.error('Firebase error during phone auth:', firebaseError);
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to create user account',
          details:
            firebaseError instanceof Error
              ? firebaseError.message
              : 'Unknown error',
        },
        { status: 500 }
      );
    }
  } catch (error) {
    apiLogger.error('Phone authentication error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

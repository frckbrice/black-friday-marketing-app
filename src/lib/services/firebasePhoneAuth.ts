'use client';

import {
  getAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
  PhoneAuthProvider,
  signInWithCredential,
  linkWithCredential,
} from 'firebase/auth';
import app from '@/lib/firebase/config';

class FirebasePhoneAuthService {
  private auth;
  private recaptchaVerifier: RecaptchaVerifier | null = null;
  private confirmationResult: ConfirmationResult | null = null;

  constructor() {
    this.auth = getAuth(app);
  }

  /**
   * Initialize reCAPTCHA verifier
   * This is required for Firebase Phone Auth to prevent abuse
   */
  initializeRecaptcha(
    containerId: string = 'recaptcha-container'
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        if (this.recaptchaVerifier) {
          this.recaptchaVerifier.clear();
        }

        this.recaptchaVerifier = new RecaptchaVerifier(this.auth, containerId, {
          size: 'invisible', // or 'normal' for visible reCAPTCHA
          callback: () => {
            console.log('reCAPTCHA solved');
            resolve();
          },
          'expired-callback': () => {
            console.log('reCAPTCHA expired');
            reject(new Error('reCAPTCHA expired'));
          },
          'error-callback': (error: any) => {
            console.error('reCAPTCHA error:', error);
            reject(error);
          },
        });

        // Render the reCAPTCHA
        this.recaptchaVerifier
          .render()
          .then(() => {
            resolve();
          })
          .catch(reject);
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Send SMS verification code using Firebase Phone Auth
   * This automatically handles SMS delivery through Firebase
   */
  async sendVerificationCode(phoneNumber: string): Promise<string> {
    try {
      if (!this.recaptchaVerifier) {
        throw new Error(
          'reCAPTCHA not initialized. Call initializeRecaptcha() first.'
        );
      }

      // Format phone number for Firebase (must include country code)
      const formattedPhone = phoneNumber.startsWith('+')
        ? phoneNumber
        : `+237${phoneNumber.replace(/^237/, '')}`; // Default to Cameroon

      console.log('Sending SMS to:', formattedPhone);

      // Firebase automatically sends SMS
      this.confirmationResult = await signInWithPhoneNumber(
        this.auth,
        formattedPhone,
        this.recaptchaVerifier
      );

      return 'Verification code sent successfully via Firebase';
    } catch (error: any) {
      console.error('Error sending verification code:', error);

      // Provide user-friendly error messages
      if (error.code === 'auth/too-many-requests') {
        throw new Error('Too many attempts. Please try again later.');
      } else if (error.code === 'auth/invalid-phone-number') {
        throw new Error('Invalid phone number format.');
      } else if (error.code === 'auth/quota-exceeded') {
        throw new Error('SMS quota exceeded. Please try again tomorrow.');
      } else {
        throw new Error('Failed to send verification code. Please try again.');
      }
    }
  }

  /**
   * Verify the SMS code entered by user
   */
  async verifyCode(
    code: string
  ): Promise<{ success: boolean; phoneNumber?: string }> {
    try {
      if (!this.confirmationResult) {
        throw new Error(
          'No verification code sent. Please request a new code.'
        );
      }

      // Verify the code with Firebase
      const result = await this.confirmationResult.confirm(code);

      return {
        success: true,
        phoneNumber: result.user.phoneNumber || undefined,
      };
    } catch (error: any) {
      console.error('Error verifying code:', error);

      if (error.code === 'auth/invalid-verification-code') {
        throw new Error('Invalid verification code. Please try again.');
      } else if (error.code === 'auth/code-expired') {
        throw new Error(
          'Verification code has expired. Please request a new one.'
        );
      } else {
        throw new Error('Failed to verify code. Please try again.');
      }
    }
  }

  /**
   * Link phone number to existing user account
   */
  async linkPhoneToAccount(
    currentUser: any,
    phoneNumber: string,
    verificationCode: string
  ): Promise<void> {
    try {
      // Create phone credential
      const credential = PhoneAuthProvider.credential(
        this.confirmationResult?.verificationId || '',
        verificationCode
      );

      // Link to current user
      await linkWithCredential(currentUser, credential);
    } catch (error: any) {
      console.error('Error linking phone to account:', error);
      throw new Error('Failed to link phone number to account.');
    }
  }

  /**
   * Clean up resources
   */
  cleanup(): void {
    if (this.recaptchaVerifier) {
      this.recaptchaVerifier.clear();
      this.recaptchaVerifier = null;
    }
    this.confirmationResult = null;
  }

  /**
   * Check if Firebase Phone Auth is properly configured
   */
  isConfigured(): boolean {
    // Check if Firebase project has Phone Auth enabled
    // This can be verified by attempting to initialize reCAPTCHA
    return !!this.auth;
  }
}

// Singleton instance
export const firebasePhoneAuth = new FirebasePhoneAuthService();

// Hook for React components
export function useFirebasePhoneAuth() {
  return firebasePhoneAuth;
}

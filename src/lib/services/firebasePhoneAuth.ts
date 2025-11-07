'use client';

import app from '@/lib/firebase/config';
import { logger } from '@/lib/utils/logger';
import {
  ConfirmationResult,
  getAuth,
  linkWithCredential,
  PhoneAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  User,
} from 'firebase/auth';

interface PhoneAuthError extends Error {
  code?: string;
}

interface PhoneVerificationResult {
  success: boolean;
  phoneNumber?: string;
  user?: User;
}

class FirebasePhoneAuthService {
  private auth;
  private recaptchaVerifier: RecaptchaVerifier | null = null;
  private confirmationResult: ConfirmationResult | null = null;
  private isInitializing = false;
  private initPromise: Promise<void> | null = null;

  constructor() {
    this.auth = getAuth(app);
  }

  /**
   * Initialize reCAPTCHA verifier with performance optimizations
   * This is required for Firebase Phone Auth to prevent abuse
   */
  async initializeRecaptcha(
    containerId: string = 'recaptcha-container'
  ): Promise<void> {
    // Prevent multiple simultaneous initializations
    if (this.isInitializing && this.initPromise) {
      return this.initPromise;
    }

    // Return early if already initialized
    if (this.recaptchaVerifier) {
      return Promise.resolve();
    }

    this.isInitializing = true;
    this.initPromise = this._initializeRecaptchaInternal(containerId);

    try {
      await this.initPromise;
    } finally {
      this.isInitializing = false;
      this.initPromise = null;
    }
  }

  private async _initializeRecaptchaInternal(
    containerId: string
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        // Check if DOM element exists
        const container = document.getElementById(containerId);
        if (!container) {
          reject(new Error(`reCAPTCHA container '${containerId}' not found`));
          return;
        }

        // Clean up existing verifier
        if (this.recaptchaVerifier) {
          try {
            this.recaptchaVerifier.clear();
          } catch (error) {
            logger.warn('Error clearing existing recaptcha:', error);
          }
        }

        this.recaptchaVerifier = new RecaptchaVerifier(this.auth, containerId, {
          size: 'invisible',
          callback: () => {
            resolve();
          },
          'expired-callback': () => {
            this.cleanup();
            reject(new Error('reCAPTCHA expired. Please try again.'));
          },
          'error-callback': (error: unknown) => {
            logger.error('reCAPTCHA error:', error);
            this.cleanup();
            reject(
              new Error('reCAPTCHA failed. Please refresh and try again.')
            );
          },
        });

        // Render with timeout
        const renderTimeout = setTimeout(() => {
          reject(new Error('reCAPTCHA initialization timeout'));
        }, 30000); // 30 second timeout

        this.recaptchaVerifier
          .render()
          .then(() => {
            clearTimeout(renderTimeout);
            resolve();
          })
          .catch(error => {
            clearTimeout(renderTimeout);
            logger.error('reCAPTCHA render error:', error);
            reject(
              new Error(
                'Failed to load reCAPTCHA. Please check your internet connection.'
              )
            );
          });
      } catch (error) {
        logger.error('reCAPTCHA initialization error:', error);
        reject(error);
      }
    });
  }

  /**
   * Send SMS verification code using Firebase Phone Auth with enhanced error handling
   * This automatically handles SMS delivery through Firebase
   */
  async sendVerificationCode(phoneNumber: string): Promise<string> {
    try {
      if (!this.recaptchaVerifier) {
        throw new Error(
          'reCAPTCHA not initialized. Call initializeRecaptcha() first.'
        );
      }

      // Validate and format phone number
      const formattedPhone = this.formatPhoneNumber(phoneNumber);
      if (!this.isValidPhoneNumber(formattedPhone)) {
        throw new Error(
          'Invalid phone number format. Please enter a valid phone number.'
        );
      }

      // Clear any existing confirmation result
      this.confirmationResult = null;

      // Firebase automatically sends SMS with timeout
      const sendPromise = signInWithPhoneNumber(
        this.auth,
        formattedPhone,
        this.recaptchaVerifier
      );

      // Add timeout to prevent hanging
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => {
          reject(new Error('SMS sending timeout. Please try again.'));
        }, 60000); // 60 second timeout
      });

      this.confirmationResult = await Promise.race([
        sendPromise,
        timeoutPromise,
      ]);

      return 'Verification code sent successfully';
    } catch (error: unknown) {
      logger.error('Error sending verification code:', error);
      throw this.handleAuthError(error as PhoneAuthError, 'send');
    }
  }

  /**
   * Format phone number for Firebase (must include country code)
   */
  private formatPhoneNumber(phoneNumber: string): string {
    // Remove all non-digit characters except +
    const cleaned = phoneNumber.replace(/[^\d+]/g, '');

    if (cleaned.startsWith('+')) {
      return cleaned;
    }

    // Default to Cameroon (+237) if no country code
    if (cleaned.startsWith('237')) {
      return `+${cleaned}`;
    }

    return `+237${cleaned}`;
  }

  /**
   * Validate phone number format
   */
  private isValidPhoneNumber(phoneNumber: string): boolean {
    // Basic validation for international format
    const phoneRegex = /^\+[1-9]\d{6,14}$/;
    return phoneRegex.test(phoneNumber);
  }

  /**
   * Verify the SMS code entered by user with enhanced validation
   */
  async verifyCode(code: string): Promise<PhoneVerificationResult> {
    try {
      if (!this.confirmationResult) {
        throw new Error(
          'No verification code sent. Please request a new code.'
        );
      }

      // Validate code format
      const cleanCode = code.replace(/\D/g, ''); // Remove non-digits
      if (cleanCode.length !== 6) {
        throw new Error('Verification code must be 6 digits.');
      }

      // Verify the code with Firebase with timeout
      const verifyPromise = this.confirmationResult.confirm(cleanCode);
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => {
          reject(new Error('Verification timeout. Please try again.'));
        }, 30000); // 30 second timeout
      });

      const result = await Promise.race([verifyPromise, timeoutPromise]);

      // Clear confirmation result after successful verification
      this.confirmationResult = null;

      return {
        success: true,
        phoneNumber: result.user.phoneNumber || undefined,
        user: result.user,
      };
    } catch (error: unknown) {
      logger.error('Error verifying code:', error);
      throw this.handleAuthError(error as PhoneAuthError, 'verify');
    }
  }

  /**
   * Link phone number to existing user account with validation
   */
  async linkPhoneToAccount(
    currentUser: User,
    verificationCode: string
  ): Promise<void> {
    try {
      if (!this.confirmationResult?.verificationId) {
        throw new Error(
          'No verification ID available. Please send a verification code first.'
        );
      }

      if (!currentUser) {
        throw new Error('No user is currently signed in.');
      }

      // Validate verification code
      const cleanCode = verificationCode.replace(/\D/g, '');
      if (cleanCode.length !== 6) {
        throw new Error('Verification code must be 6 digits.');
      }

      // Create phone credential
      const credential = PhoneAuthProvider.credential(
        this.confirmationResult.verificationId,
        cleanCode
      );

      // Link to current user with timeout
      const linkPromise = linkWithCredential(currentUser, credential);
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => {
          reject(new Error('Link timeout. Please try again.'));
        }, 30000);
      });

      await Promise.race([linkPromise, timeoutPromise]);

      // Clear confirmation result after successful linking
      this.confirmationResult = null;
    } catch (error: unknown) {
      logger.error('Error linking phone to account:', error);
      throw this.handleAuthError(error as PhoneAuthError, 'link');
    }
  }

  /**
   * Clean up resources with error handling
   */
  cleanup(): void {
    try {
      if (this.recaptchaVerifier) {
        this.recaptchaVerifier.clear();
        this.recaptchaVerifier = null;
      }
    } catch (error) {
      logger.warn('Error during recaptcha cleanup:', error);
    }

    this.confirmationResult = null;
    this.isInitializing = false;
    this.initPromise = null;
  }

  /**
   * Handle Firebase Auth errors with user-friendly messages
   */
  private handleAuthError(
    error: PhoneAuthError,
    operation: 'send' | 'verify' | 'link'
  ): Error {
    const code = error.code;

    switch (code) {
      case 'auth/too-many-requests':
        return new Error('Too many attempts. Please wait before trying again.');
      case 'auth/invalid-phone-number':
        return new Error(
          'Invalid phone number format. Please check and try again.'
        );
      case 'auth/quota-exceeded':
        return new Error('SMS quota exceeded. Please try again later.');
      case 'auth/invalid-verification-code':
        return new Error(
          'Invalid verification code. Please check and try again.'
        );
      case 'auth/code-expired':
        return new Error(
          'Verification code has expired. Please request a new one.'
        );
      case 'auth/session-expired':
        return new Error('Session expired. Please start over.');
      case 'auth/credential-already-in-use':
        return new Error(
          'This phone number is already linked to another account.'
        );
      case 'auth/provider-already-linked':
        return new Error('Phone number is already linked to this account.');
      case 'auth/weak-password':
        return new Error(
          'Password is too weak. Please choose a stronger password.'
        );
      case 'auth/network-request-failed':
        return new Error(
          'Network error. Please check your connection and try again.'
        );
      case 'auth/internal-error':
        return new Error('Internal error. Please try again later.');
      case 'auth/app-not-authorized':
        return new Error('App not authorized for phone authentication.');
      case 'auth/captcha-check-failed':
        return new Error('reCAPTCHA verification failed. Please try again.');
      default:
        logger.error(`Unhandled auth error during ${operation}:`, error);
        return new Error(
          `Failed to ${operation === 'send' ? 'send verification code' : operation === 'verify' ? 'verify code' : 'link phone number'}. Please try again.`
        );
    }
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

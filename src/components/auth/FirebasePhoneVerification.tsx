'use client';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { useFirebasePhoneAuth } from '@/lib/services/firebasePhoneAuth';
import { Loader2, Phone, Shield } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { logger } from '@/lib/utils/logger';

interface FirebasePhoneVerificationProps {
  onVerificationSuccess: (phoneNumber: string) => void;
  onError?: (error: string) => void;
  className?: string;
}

export default function FirebasePhoneVerification({
  onVerificationSuccess,
  onError,
  className = '',
}: FirebasePhoneVerificationProps) {
  const { t } = useTranslation();
  const phoneAuth = useFirebasePhoneAuth();

  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [loading, setLoading] = useState(false);
  const [recaptchaInitialized, setRecaptchaInitialized] = useState(false);

  // Initialize reCAPTCHA when component mounts
  useEffect(() => {
    const initRecaptcha = async () => {
      try {
        await phoneAuth.initializeRecaptcha('recaptcha-container');
        setRecaptchaInitialized(true);
      } catch (error) {
        logger.error('Failed to initialize reCAPTCHA:', error);
        toast.error('Failed to initialize verification system');
      }
    };

    initRecaptcha();

    // Cleanup on unmount
    return () => {
      phoneAuth.cleanup();
    };
  }, [phoneAuth]);

  const handleSendCode = async () => {
    if (!phoneNumber.trim()) {
      toast.error(t('auth.phoneRequired', 'Please enter your phone number'));
      return;
    }

    if (!recaptchaInitialized) {
      toast.error('Verification system not ready. Please wait a moment.');
      return;
    }

    setLoading(true);
    try {
      const message = await phoneAuth.sendVerificationCode(phoneNumber);
      toast.success(message);
      setStep('code');
    } catch (error: unknown) {
      logger.error('Send code error:', error);
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'Failed to send verification code';
      toast.error(errorMessage);
      onError?.(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!verificationCode.trim()) {
      toast.error(t('auth.codeRequired', 'Please enter the verification code'));
      return;
    }

    setLoading(true);
    try {
      const result = await phoneAuth.verifyCode(verificationCode);
      if (result.success && result.phoneNumber) {
        toast.success('Phone number verified successfully!');
        onVerificationSuccess(result.phoneNumber);
      } else {
        throw new Error('Verification failed');
      }
    } catch (error: unknown) {
      logger.error('Verify code error:', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to verify code';
      toast.error(errorMessage);
      onError?.(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setVerificationCode('');
    setStep('phone');
    await handleSendCode();
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* reCAPTCHA container (invisible) */}
      <div id='recaptcha-container' className='hidden'></div>

      {step === 'phone' && (
        <div className='space-y-4'>
          <div className='text-center'>
            <Phone className='w-12 h-12 text-orange-600 mx-auto mb-4' />
            <h3 className='text-lg font-semibold text-gray-900 dark:text-white'>
              {t('auth.phoneVerification', 'Phone Verification')}
            </h3>
            <p className='text-sm text-gray-600 dark:text-gray-300 mt-2'>
              {t(
                'auth.phoneVerificationDesc',
                'We will send you a verification code via SMS'
              )}
            </p>
          </div>

          <div className='space-y-2'>
            <label className='text-sm font-medium text-gray-700 dark:text-gray-300'>
              {t('auth.phoneNumber', 'Phone Number')}
            </label>
            <Input
              type='tel'
              placeholder='+237 6XX XXX XXX'
              value={phoneNumber}
              onChange={e => setPhoneNumber(e.target.value)}
              className='w-full'
              disabled={loading}
            />
            <p className='text-xs text-gray-500'>
              {t(
                'auth.phoneFormat',
                'Include country code (e.g., +237 for Cameroon)'
              )}
            </p>
          </div>

          <Button
            onClick={handleSendCode}
            disabled={loading || !recaptchaInitialized}
            className='w-full bg-orange-600 hover:bg-orange-700'
          >
            {loading ? (
              <>
                <Loader2 className='w-4 h-4 mr-2 animate-spin' />
                {t('auth.sending', 'Sending...')}
              </>
            ) : (
              t('auth.sendCode', 'Send Verification Code')
            )}
          </Button>

          {!recaptchaInitialized && (
            <p className='text-xs text-amber-600 text-center'>
              {t(
                'auth.initializingVerification',
                'Initializing verification system...'
              )}
            </p>
          )}
        </div>
      )}

      {step === 'code' && (
        <div className='space-y-4'>
          <div className='text-center'>
            <Shield className='w-12 h-12 text-green-600 mx-auto mb-4' />
            <h3 className='text-lg font-semibold text-gray-900 dark:text-white'>
              {t('auth.enterCode', 'Enter Verification Code')}
            </h3>
            <p className='text-sm text-gray-600 dark:text-gray-300 mt-2'>
              {t('auth.codeDesc', 'Enter the 6-digit code sent to')}{' '}
              {phoneNumber}
            </p>
          </div>

          <div className='space-y-2'>
            <label className='text-sm font-medium text-gray-700 dark:text-gray-300'>
              {t('auth.verificationCode', 'Verification Code')}
            </label>
            <Input
              type='text'
              placeholder='123456'
              value={verificationCode}
              onChange={e => setVerificationCode(e.target.value)}
              className='w-full text-center text-2xl tracking-wider'
              maxLength={6}
              disabled={loading}
            />
          </div>

          <div className='space-y-2'>
            <Button
              onClick={handleVerifyCode}
              disabled={loading || verificationCode.length !== 6}
              className='w-full bg-green-600 hover:bg-green-700'
            >
              {loading ? (
                <>
                  <Loader2 className='w-4 h-4 mr-2 animate-spin' />
                  {t('auth.verifying', 'Verifying...')}
                </>
              ) : (
                t('auth.verify', 'Verify Code')
              )}
            </Button>

            <Button
              onClick={handleResendCode}
              variant='outline'
              disabled={loading}
              className='w-full'
            >
              {t('auth.resendCode', 'Resend Code')}
            </Button>

            <Button
              onClick={() => setStep('phone')}
              variant='ghost'
              disabled={loading}
              className='w-full'
            >
              {t('auth.changeNumber', 'Change Phone Number')}
            </Button>
          </div>
        </div>
      )}

      <div className='text-xs text-gray-500 text-center space-y-1'>
        <p>{t('auth.poweredBy', 'Powered by Firebase Phone Authentication')}</p>
        <p>
          {t('auth.secureVerification', 'Secure and reliable SMS delivery')}
        </p>
      </div>
    </div>
  );
}

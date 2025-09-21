'use client';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/lib/contexts/AuthContext';
import { errorTracker } from '@/lib/services/errorTrackingService';
import { Phone, Send, Shield, User } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

interface EnhancedPhoneAuthFormProps {
  mode?: 'login' | 'register';
  onSuccess?: () => void;
  onError?: (error: Error) => void;
  className?: string;
}

export function EnhancedPhoneAuthForm({
  mode = 'register',
  onSuccess,
  onError,
  className = '',
}: EnhancedPhoneAuthFormProps) {
  const { sendPhoneVerificationCode, authenticateWithPhone, loading } =
    useAuth();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [step, setStep] = useState<'phone' | 'verification'>('phone');

  const normalizedPhone = phoneNumber.replace(/\D/g, '');
  const isValidPhone =
    normalizedPhone.length >= 10 && normalizedPhone.length <= 15;

  const handleSendCode = async () => {
    if (!phoneNumber || phoneNumber.length < 10) {
      toast.error('Please enter a valid phone number');
      return;
    }
    if (!isValidPhone) {
      toast.error('Please enter a valid phone number');
      return;
    }

    // For registration mode, validate name fields
    if (mode === 'register') {
      if (!firstName.trim()) {
        toast.error('Please enter your first name');
        return;
      }
    }

    try {
      await sendPhoneVerificationCode(normalizedPhone);
      setStep('verification');
      toast.success('Verification code sent to your phone!');
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to send code';

      errorTracker.captureError(
        error instanceof Error ? error : new Error(errorMessage),
        {
          component: 'enhanced_phone_verification',
          action: 'send_code',
          severity: 'medium',
        }
      );

      toast.error(errorMessage);
      onError?.(error instanceof Error ? error : new Error(errorMessage));
    }
  };

  const handleVerifyCode = async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      toast.error('Please enter the 6-digit verification code');
      return;
    }

    try {
      await authenticateWithPhone(
        phoneNumber,
        verificationCode,
        mode === 'register' ? firstName : undefined,
        mode === 'register' ? lastName : undefined
      );
      toast.success('Phone authentication successful!');
      onSuccess?.();
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Authentication failed';

      errorTracker.captureError(
        error instanceof Error ? error : new Error(errorMessage),
        {
          component: 'enhanced_phone_verification',
          action: 'authenticate',
          severity: 'medium',
        }
      );

      toast.error(errorMessage);
      onError?.(error instanceof Error ? error : new Error(errorMessage));
    }
  };

  const handleBackToPhone = () => {
    setStep('phone');
    setVerificationCode('');
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {step === 'phone' ? (
        <div className='space-y-4'>
          {/* Registration fields - only show in register mode */}
          {mode === 'register' && (
            <>
              <div>
                <label
                  htmlFor='firstName'
                  className='block text-sm font-medium text-lottery-200 mb-2'
                >
                  First Name *
                </label>
                <div className='relative'>
                  <User className='absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-lottery-400' />
                  <Input
                    id='firstName'
                    type='text'
                    value={firstName}
                    onChange={e => setFirstName(e.target.value)}
                    placeholder='Enter your first name'
                    className='pl-10'
                    disabled={loading}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor='lastName'
                  className='block text-sm font-medium text-lottery-200 mb-2'
                >
                  Last Name
                </label>
                <div className='relative'>
                  <User className='absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-lottery-400' />
                  <Input
                    id='lastName'
                    type='text'
                    value={lastName}
                    onChange={e => setLastName(e.target.value)}
                    placeholder='Enter your last name (optional)'
                    className='pl-10'
                    disabled={loading}
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label
              htmlFor='phone'
              className='block text-sm font-medium text-lottery-200 mb-2'
            >
              Phone Number *
            </label>
            <div className='relative'>
              <Phone className='absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-lottery-400' />
              <Input
                id='phone'
                type='tel'
                value={phoneNumber}
                onChange={e => setPhoneNumber(e.target.value)}
                placeholder='+237 6XX XXX XXX'
                className='pl-10'
                disabled={loading}
              />
            </div>
            <p className='text-xs text-lottery-400 mt-1'>
              Enter your phone number including country code for Cameroon
            </p>
          </div>

          <Button
            onClick={handleSendCode}
            disabled={
              loading ||
              !phoneNumber ||
              (mode === 'register' && !firstName.trim())
            }
            className='w-full'
          >
            <Send className='w-4 h-4 mr-2' />
            Send Verification Code
          </Button>
        </div>
      ) : (
        <div className='space-y-4'>
          <div className='text-center'>
            <Shield className='w-12 h-12 mx-auto text-lottery-500 mb-2' />
            <p className='text-sm text-lottery-300'>
              We&apos;ve sent a 6-digit code to {phoneNumber}
            </p>
          </div>

          <div>
            <label
              htmlFor='code'
              className='block text-sm font-medium text-lottery-200 mb-2'
            >
              Verification Code *
            </label>
            <Input
              id='code'
              type='text'
              value={verificationCode}
              onChange={e =>
                setVerificationCode(
                  e.target.value.replace(/\D/g, '').slice(0, 6)
                )
              }
              placeholder='123456'
              maxLength={6}
              className='text-center text-lg tracking-widest'
              disabled={loading}
            />
          </div>

          <div className='flex gap-2'>
            <Button
              variant='outline'
              onClick={handleBackToPhone}
              className='flex-1'
              disabled={loading}
            >
              Back
            </Button>
            <Button
              onClick={handleVerifyCode}
              disabled={loading || verificationCode.length !== 6}
              className='flex-1'
            >
              {mode === 'register' ? 'Create Account' : 'Sign In'}
            </Button>
          </div>
        </div>
      )}

      <div className='text-center'>
        <p className='text-xs text-lottery-400'>
          {mode === 'register'
            ? 'By registering, you agree to our terms and conditions'
            : 'Enter the code sent to your registered phone number'}
        </p>
      </div>
    </div>
  );
}

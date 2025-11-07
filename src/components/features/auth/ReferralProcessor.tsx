'use client';

import { useAuth } from '@/lib/contexts/AuthContext';
import { useReferralCode } from '@/lib/hooks/useReferralCode';
import { clientGamificationService } from '@/lib/services/clientGamificationService';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { logger } from '@/lib/utils/logger';

export const ReferralProcessor = () => {
  const { user } = useAuth();
  const { referralCode, clearReferralCode } = useReferralCode();

  useEffect(() => {
    const processReferral = async () => {
      // Only process if user is logged in and we have a referral code
      if (user?.id && referralCode) {
        try {
          const result = await clientGamificationService.processReferral(
            referralCode,
            user.id
          );

          if (result.success) {
            toast.success('🎉 Referral code applied! You earned bonus points!');
            // Clear the referral code from session storage
            clearReferralCode();
          } else {
            // Show specific error message from the service
            const errorMessage =
              result.error || 'Invalid or expired referral code';
            toast.error(errorMessage);
            clearReferralCode();
          }
        } catch (error: any) {
          logger.error('Error processing referral code:', error);
          const errorMessage =
            error?.message || error?.error || 'Failed to process referral code';
          toast.error(errorMessage);
          clearReferralCode();
        }
      }
    };

    // Process referral code after a short delay to ensure user is fully loaded
    if (user?.id && referralCode) {
      const timer = setTimeout(processReferral, 1000);
      return () => clearTimeout(timer);
    }
  }, [user?.id, referralCode, clearReferralCode]);

  // This component doesn't render anything
  return null;
};

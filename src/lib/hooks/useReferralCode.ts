import { useEffect, useState } from 'react';

export const useReferralCode = () => {
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check URL parameters for referral code
    const urlParams = new URLSearchParams(window.location.search);
    const refCode = urlParams.get('ref');
    
    if (refCode) {
      // Store referral code in session storage for later use
      sessionStorage.setItem('referralCode', refCode);
      setReferralCode(refCode);
    } else {
      // Check if there's a stored referral code from previous session
      const storedCode = sessionStorage.getItem('referralCode');
      if (storedCode) {
        setReferralCode(storedCode);
      }
    }
    
    setIsLoading(false);
  }, []);

  const clearReferralCode = () => {
    sessionStorage.removeItem('referralCode');
    setReferralCode(null);
  };

  return {
    referralCode,
    isLoading,
    clearReferralCode,
  };
};

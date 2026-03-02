'use client';

import { useEffect, useState } from 'react';

export function usePWALoading() {
  const [isLoading, setIsLoading] = useState(false); // Start as false for development
  const [isPWA, setIsPWA] = useState(false);

  useEffect(() => {
    // Only run PWA loading in production and when actually installed as PWA
    if (process.env.NODE_ENV !== 'production') {
      setIsLoading(false);
      setIsPWA(false);
      return;
    }

    // Check if running as PWA
    const checkPWA = () => {
      const isStandalone = window.matchMedia(
        '(display-mode: standalone)'
      ).matches;
      const isIOSPWA = (window.navigator as any).standalone === true;
      const isInApp = window.navigator.userAgent.includes('wv'); // WebView

      return isStandalone || isIOSPWA || isInApp;
    };

    const pwaDetected = checkPWA();
    setIsPWA(pwaDetected);

    // Only show loading screen if PWA is detected
    if (pwaDetected) {
      setIsLoading(true);

      // Simulate loading time for PWA
      const loadingTimer = setTimeout(() => {
        setIsLoading(false);
      }, 3000); // 3 seconds loading time

      // Check for PWA installation
      const handleBeforeInstallPrompt = (e: Event) => {
        e.preventDefault();
        // Store the event for later use
        (window as any).deferredPrompt = e;
      };

      window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

      return () => {
        clearTimeout(loadingTimer);
        window.removeEventListener(
          'beforeinstallprompt',
          handleBeforeInstallPrompt
        );
      };
    }
  }, []);

  const showSplashScreen = () => {
    setIsLoading(true);
  };

  const hideSplashScreen = () => {
    setIsLoading(false);
  };

  return {
    isLoading,
    isPWA,
    showSplashScreen,
    hideSplashScreen,
  };
}

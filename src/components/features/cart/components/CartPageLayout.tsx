'use client';

import { Footer } from '@/components/globals/footer';
import { DesktopHeader } from '@/components/home/components/DesktopHeader';
import { MobileNavigation } from '@/components/home/components/MobileNavigation';
import { useTheme } from 'next-themes';
import { ReactNode, useEffect, useState } from 'react';

interface CartPageLayoutProps {
  children: ReactNode;
}

export function CartPageLayout({ children }: CartPageLayoutProps) {
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Wait for component to mount to avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  // Use a consistent default during SSR
  const isDark = mounted ? theme === 'dark' : false;

  return (
    <>
      <div className='min-h-screen bg-white dark:bg-gray-900'>
        {/* Desktop Header */}
        <DesktopHeader />

        {/* Mobile Navigation */}
        <MobileNavigation
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
        />

        {/* Page Content */}
        {children}
      </div>
      {/* Footer - Hidden on mobile for cart/checkout pages */}
      <div className='hidden sm:block'>
        <Footer isDark={isDark} />
      </div>
    </>
  );
}

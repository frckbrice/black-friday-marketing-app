'use client';

import { Footer } from '@/components/globals/footer';
import { DesktopHeader } from '@/components/home/components/DesktopHeader';
import { MobileNavigation } from '@/components/home/components/MobileNavigation';
import { useTheme } from 'next-themes';
import { ReactNode } from 'react';

interface CartPageLayoutProps {
  children: ReactNode;
}

export function CartPageLayout({ children }: CartPageLayoutProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <>
      <div className='min-h-screen bg-white dark:bg-gray-900'>
        {/* Desktop Header */}
        <DesktopHeader isDark={isDark} onThemeToggle={() => {}} />

        {/* Mobile Navigation */}
        <MobileNavigation
          isDark={isDark}
          mobileMenuOpen={false}
          setMobileMenuOpen={() => {}}
          onThemeToggle={() => {}}
        />

        {/* Page Content */}
        {children}
      </div>
      <Footer isDark={isDark} />
    </>
  );
}

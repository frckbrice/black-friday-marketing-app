import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';

import { Footer } from '@/components/globals';
import { DesktopHeader } from './DesktopHeader';
import { FAQSection } from './FAQSection';
import { FinalCTASection } from './FinalCTASection';
import { HeroSection } from './HeroSection';
import { HowItWorksSection } from './HowItWorksSection';
import { MobileNavigation } from './MobileNavigation';
import { StatsSection } from './stats-section';
import { WinnersSection } from './WinnersSection';

const HomePageComponent = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { theme } = useTheme();

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && theme === 'dark';

  if (!mounted) {
    return (
      <div
        className='min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center'
      >
        <div
          className='animate-spin rounded-full h-16 w-16 border-b-2 border-orange-500'
        ></div>
      </div>
    );
  }

  return (
    <div
      className={`${isDark ? 'bg-gradient-to-br from-gray-900 via-black to-gray-900' : 'bg-gradient-to-br from-gray-50 via-white to-gray-100'} ${isDark ? 'text-white' : 'text-gray-800'}`}
    >
      {/* Desktop Header */}
      <DesktopHeader />

      {/* Mobile Navigation */}
      <MobileNavigation
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
      />

      <HeroSection isDark={isDark} />

      <HowItWorksSection isDark={isDark} />

      <WinnersSection isDark={isDark} />

      <FAQSection isDark={isDark} />

      <StatsSection isDark={isDark} />

      <FinalCTASection isDark={isDark} />

      {/* Footer with proper spacing */}
      <div className='relative z-10'>
        <Footer isDark={isDark} />
      </div>
    </div>
  );
};

export default HomePageComponent;

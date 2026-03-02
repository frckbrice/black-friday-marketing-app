'use client';

import { Footer } from '@/components/globals';
import { DesktopHeader } from '@/components/home/components/DesktopHeader';
import { MobileNavigation } from '@/components/home/components/MobileNavigation';
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  CreditCard,
  Database,
  Eye,
  FileText,
  Globe,
  Lock,
  Settings,
  Shield,
  User,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface PrivacyPolicyPageClientProps {
  locale: string;
}

export function PrivacyPolicyPageClient({
  locale,
}: PrivacyPolicyPageClientProps) {
  const { theme, setTheme } = useTheme();
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Ensure component is mounted
  useEffect(() => {
    setMounted(true);
  }, []);

  // Use a consistent default during SSR
  const isDark = mounted ? theme === 'dark' : false;

  // Ensure the correct locale is set
  useEffect(() => {
    if (i18n.language !== locale) {
      i18n.changeLanguage(locale);
    }
  }, [locale, i18n]);

  if (!mounted) {
    return null;
  }

  // Download privacy policy as PDF
  const handleDownloadPDF = () => {
    // Get only the main content, excluding header, footer, and buttons
    const sections = document.querySelectorAll(
      '.privacy-content > div > section'
    );
    let contentHTML = '';

    sections.forEach((section, index) => {
      // Skip the last section (Contact Section with buttons)
      if (index < sections.length - 1) {
        const sectionClone = section.cloneNode(true) as HTMLElement;

        // Remove all SVG icons
        sectionClone.querySelectorAll('svg').forEach(svg => svg.remove());

        // Remove all buttons
        sectionClone.querySelectorAll('button').forEach(btn => btn.remove());

        // Clean up the HTML
        contentHTML += sectionClone.innerHTML;
      }
    });

    // Create a printable version
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>${t('privacy.hero.title')} - BlackFriday App</title>
            <meta charset="utf-8">
            <style>
              body { font-family: Arial, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; color: #333; }
              h1 { color: #FF5722; font-size: 28px; margin-bottom: 10px; }
              h2 { color: #333; font-size: 20px; margin-top: 30px; margin-bottom: 15px; }
              h3 { color: #555; font-size: 16px; margin-top: 20px; margin-bottom: 10px; }
              p { line-height: 1.6; color: #666; margin-bottom: 15px; }
              ul { margin-left: 20px; }
              li { margin-bottom: 8px; line-height: 1.6; color: #666; }
              .date { color: #999; font-size: 14px; margin-bottom: 30px; }
              /* Hide icons and decorative elements */
              svg, button, .hidden { display: none !important; }
              @media print {
                body { padding: 20px; }
              }
            </style>
          </head>
          <body>
            <h1>${t('privacy.hero.title')}</h1>
            <p class="date">${t('privacy.hero.lastUpdated')}</p>
            ${contentHTML}
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
      }, 250);
    }
  };

  const dataTypes = [
    {
      icon: User,
      title: t('privacy.dataTypes.personal.title'),
      description: t('privacy.dataTypes.personal.description'),
      examples: [
        t('privacy.dataTypes.personal.examples.name'),
        t('privacy.dataTypes.personal.examples.email'),
        t('privacy.dataTypes.personal.examples.phone'),
        t('privacy.dataTypes.personal.examples.address'),
      ],
    },
    {
      icon: CreditCard,
      title: t('privacy.dataTypes.financial.title'),
      description: t('privacy.dataTypes.financial.description'),
      examples: [
        t('privacy.dataTypes.financial.examples.payment'),
        t('privacy.dataTypes.financial.examples.transaction'),
        t('privacy.dataTypes.financial.examples.bank'),
        t('privacy.dataTypes.financial.examples.winnings'),
      ],
    },
    {
      icon: Globe,
      title: t('privacy.dataTypes.technical.title'),
      description: t('privacy.dataTypes.technical.description'),
      examples: [
        t('privacy.dataTypes.technical.examples.ip'),
        t('privacy.dataTypes.technical.examples.device'),
        t('privacy.dataTypes.technical.examples.browser'),
        t('privacy.dataTypes.technical.examples.location'),
      ],
    },
    {
      icon: Database,
      title: t('privacy.dataTypes.usage.title'),
      description: t('privacy.dataTypes.usage.description'),
      examples: [
        t('privacy.dataTypes.usage.examples.games'),
        t('privacy.dataTypes.usage.examples.preferences'),
        t('privacy.dataTypes.usage.examples.interactions'),
        t('privacy.dataTypes.usage.examples.analytics'),
      ],
    },
  ];

  const rights = [
    {
      icon: Eye,
      title: t('privacy.rights.access.title'),
      description: t('privacy.rights.access.description'),
    },
    {
      icon: Settings,
      title: t('privacy.rights.rectification.title'),
      description: t('privacy.rights.rectification.description'),
    },
    {
      icon: FileText,
      title: t('privacy.rights.portability.title'),
      description: t('privacy.rights.portability.description'),
    },
    {
      icon: Lock,
      title: t('privacy.rights.erasure.title'),
      description: t('privacy.rights.erasure.description'),
    },
  ];

  const securityMeasures = [
    {
      icon: Shield,
      title: t('privacy.security.encryption.title'),
      description: t('privacy.security.encryption.description'),
    },
    {
      icon: Lock,
      title: t('privacy.security.access.title'),
      description: t('privacy.security.access.description'),
    },
    {
      icon: Database,
      title: t('privacy.security.storage.title'),
      description: t('privacy.security.storage.description'),
    },
    {
      icon: AlertTriangle,
      title: t('privacy.security.breach.title'),
      description: t('privacy.security.breach.description'),
    },
  ];

  return (
    <div className={`min-h-screen ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Header */}
      <DesktopHeader />

      {/* Mobile Navigation */}
      <MobileNavigation
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
      />

      <div className='privacy-content pt-16 sm:pt-20'>
        {/* Hero Section - Mobile Optimized */}
        <section
          className={`py-12 sm:py-16 lg:py-20 ${isDark ? 'bg-gradient-to-br from-gray-900 via-black to-gray-900' : 'bg-gradient-to-br from-orange-50 via-white to-red-50'}`}
        >
          <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
            <div className='text-center'>
              <div
                className={`w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-4 sm:mb-6 rounded-full flex items-center justify-center ${isDark ? 'bg-orange-500/20' : 'bg-orange-100'}`}
              >
                <Shield
                  className={`w-8 h-8 sm:w-10 sm:h-10 ${isDark ? 'text-orange-400' : 'text-orange-600'}`}
                />
              </div>
              <h1
                className={`text-2xl sm:text-3xl md:text-4xl lg:text-6xl font-bold mb-4 sm:mb-6 leading-tight ${isDark ? 'text-white' : 'text-gray-900'}`}
              >
                {t('privacy.hero.title')}
              </h1>
              <p
                className={`text-base sm:text-lg md:text-xl lg:text-2xl mb-6 sm:mb-8 max-w-3xl mx-auto leading-relaxed ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
              >
                {t('privacy.hero.subtitle')}
              </p>
              <div
                className={`inline-flex items-center px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium ${isDark ? 'bg-orange-500/20 text-orange-300' : 'bg-orange-100 text-orange-700'}`}
              >
                <Clock className='w-3 h-3 sm:w-4 sm:h-4 mr-1.5 sm:mr-2' />
                {t('privacy.hero.lastUpdated')}
              </div>
            </div>
          </div>
        </section>

        {/* Introduction Section - Mobile Optimized */}
        <section className='py-8 sm:py-12 lg:py-16'>
          <div className='max-w-4xl mx-auto px-4 sm:px-6 lg:px-8'>
            <div
              className={`p-4 sm:p-6 lg:p-8 rounded-xl sm:rounded-2xl ${isDark ? 'bg-gray-800' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}
            >
              <h2
                className={`text-xl sm:text-2xl font-bold mb-4 sm:mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}
              >
                {t('privacy.introduction.title')}
              </h2>
              <div
                className={`space-y-3 sm:space-y-4 text-sm sm:text-base lg:text-lg ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
              >
                <p>{t('privacy.introduction.paragraph1')}</p>
                <p>{t('privacy.introduction.paragraph2')}</p>
                <p>{t('privacy.introduction.paragraph3')}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Data Collection Section - Mobile Optimized */}
        <section
          className={`py-8 sm:py-12 lg:py-16 ${isDark ? 'bg-gray-800' : 'bg-white'}`}
        >
          <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
            <div className='text-center mb-8 sm:mb-10 lg:mb-12'>
              <h2
                className={`text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold mb-4 sm:mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}
              >
                {t('privacy.dataCollection.title')}
              </h2>
              <p
                className={`text-sm sm:text-base lg:text-lg max-w-3xl mx-auto ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
              >
                {t('privacy.dataCollection.subtitle')}
              </p>
            </div>

            <div className='grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 lg:gap-8'>
              {dataTypes.map((type, index) => (
                <div
                  key={index}
                  className={`p-4 sm:p-5 lg:p-6 rounded-lg sm:rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-50'} border ${isDark ? 'border-gray-600' : 'border-gray-200'}`}
                >
                  <div className='flex items-start space-x-3 sm:space-x-4'>
                    <div
                      className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${isDark ? 'bg-orange-500/20' : 'bg-orange-100'}`}
                    >
                      <type.icon
                        className={`w-5 h-5 sm:w-6 sm:h-6 ${isDark ? 'text-orange-400' : 'text-orange-600'}`}
                      />
                    </div>
                    <div className='flex-1 min-w-0'>
                      <h3
                        className={`text-base sm:text-lg lg:text-xl font-semibold mb-2 sm:mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}
                      >
                        {type.title}
                      </h3>
                      <p
                        className={`text-xs sm:text-sm mb-3 sm:mb-4 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
                      >
                        {type.description}
                      </p>
                      <div className='space-y-1'>
                        {type.examples.map((example, exampleIndex) => (
                          <div
                            key={exampleIndex}
                            className='flex items-center space-x-2'
                          >
                            <CheckCircle
                              className={`w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0 ${isDark ? 'text-orange-400' : 'text-orange-600'}`}
                            />
                            <span
                              className={`text-xs sm:text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                            >
                              {example}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How We Use Data Section - Mobile Optimized */}
        <section className='py-8 sm:py-12 lg:py-16'>
          <div className='max-w-4xl mx-auto px-4 sm:px-6 lg:px-8'>
            <div
              className={`p-4 sm:p-6 lg:p-8 rounded-xl sm:rounded-2xl ${isDark ? 'bg-gray-800' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}
            >
              <h2
                className={`text-xl sm:text-2xl font-bold mb-4 sm:mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}
              >
                {t('privacy.dataUsage.title')}
              </h2>
              <div className='space-y-4 sm:space-y-6'>
                <div className='flex items-start space-x-3 sm:space-x-4'>
                  <div
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center flex-shrink-0 ${isDark ? 'bg-green-500/20' : 'bg-green-100'}`}
                  >
                    <CheckCircle
                      className={`w-4 h-4 sm:w-5 sm:h-5 ${isDark ? 'text-green-400' : 'text-green-600'}`}
                    />
                  </div>
                  <div className='flex-1 min-w-0'>
                    <h3
                      className={`text-base sm:text-lg font-semibold mb-1.5 sm:mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}
                    >
                      {t('privacy.dataUsage.service.title')}
                    </h3>
                    <p
                      className={`text-sm sm:text-base ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
                    >
                      {t('privacy.dataUsage.service.description')}
                    </p>
                  </div>
                </div>

                <div className='flex items-start space-x-3 sm:space-x-4'>
                  <div
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center flex-shrink-0 ${isDark ? 'bg-blue-500/20' : 'bg-blue-100'}`}
                  >
                    <CheckCircle
                      className={`w-4 h-4 sm:w-5 sm:h-5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`}
                    />
                  </div>
                  <div className='flex-1 min-w-0'>
                    <h3
                      className={`text-base sm:text-lg font-semibold mb-1.5 sm:mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}
                    >
                      {t('privacy.dataUsage.communication.title')}
                    </h3>
                    <p
                      className={`text-sm sm:text-base ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
                    >
                      {t('privacy.dataUsage.communication.description')}
                    </p>
                  </div>
                </div>

                <div className='flex items-start space-x-3 sm:space-x-4'>
                  <div
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center flex-shrink-0 ${isDark ? 'bg-purple-500/20' : 'bg-purple-100'}`}
                  >
                    <CheckCircle
                      className={`w-4 h-4 sm:w-5 sm:h-5 ${isDark ? 'text-purple-400' : 'text-purple-600'}`}
                    />
                  </div>
                  <div className='flex-1 min-w-0'>
                    <h3
                      className={`text-base sm:text-lg font-semibold mb-1.5 sm:mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}
                    >
                      {t('privacy.dataUsage.improvement.title')}
                    </h3>
                    <p
                      className={`text-sm sm:text-base ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
                    >
                      {t('privacy.dataUsage.improvement.description')}
                    </p>
                  </div>
                </div>

                <div className='flex items-start space-x-3 sm:space-x-4'>
                  <div
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center flex-shrink-0 ${isDark ? 'bg-yellow-500/20' : 'bg-yellow-100'}`}
                  >
                    <CheckCircle
                      className={`w-4 h-4 sm:w-5 sm:h-5 ${isDark ? 'text-yellow-400' : 'text-yellow-600'}`}
                    />
                  </div>
                  <div className='flex-1 min-w-0'>
                    <h3
                      className={`text-base sm:text-lg font-semibold mb-1.5 sm:mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}
                    >
                      {t('privacy.dataUsage.legal.title')}
                    </h3>
                    <p
                      className={`text-sm sm:text-base ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
                    >
                      {t('privacy.dataUsage.legal.description')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Your Rights Section - Mobile Optimized */}
        <section
          className={`py-8 sm:py-12 lg:py-16 ${isDark ? 'bg-gray-800' : 'bg-white'}`}
        >
          <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
            <div className='text-center mb-8 sm:mb-10 lg:mb-12'>
              <h2
                className={`text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold mb-4 sm:mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}
              >
                {t('privacy.rights.title')}
              </h2>
              <p
                className={`text-sm sm:text-base lg:text-lg max-w-3xl mx-auto ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
              >
                {t('privacy.rights.subtitle')}
              </p>
            </div>

            <div className='grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6'>
              {rights.map((right, index) => (
                <div
                  key={index}
                  className={`p-4 sm:p-5 lg:p-6 rounded-lg sm:rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-50'} border ${isDark ? 'border-gray-600' : 'border-gray-200'}`}
                >
                  <div className='flex items-start space-x-3 sm:space-x-4'>
                    <div
                      className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${isDark ? 'bg-orange-500/20' : 'bg-orange-100'}`}
                    >
                      <right.icon
                        className={`w-5 h-5 sm:w-6 sm:h-6 ${isDark ? 'text-orange-400' : 'text-orange-600'}`}
                      />
                    </div>
                    <div className='flex-1 min-w-0'>
                      <h3
                        className={`text-base sm:text-lg font-semibold mb-1.5 sm:mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}
                      >
                        {right.title}
                      </h3>
                      <p
                        className={`text-xs sm:text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
                      >
                        {right.description}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Security Measures Section - Mobile Optimized */}
        <section className='py-8 sm:py-12 lg:py-16'>
          <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
            <div className='text-center mb-8 sm:mb-10 lg:mb-12'>
              <h2
                className={`text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold mb-4 sm:mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}
              >
                {t('privacy.security.title')}
              </h2>
              <p
                className={`text-sm sm:text-base lg:text-lg max-w-3xl mx-auto ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
              >
                {t('privacy.security.subtitle')}
              </p>
            </div>

            <div className='grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6'>
              {securityMeasures.map((measure, index) => (
                <div
                  key={index}
                  className={`p-4 sm:p-5 lg:p-6 rounded-lg sm:rounded-xl ${isDark ? 'bg-gray-800' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}
                >
                  <div className='flex items-start space-x-3 sm:space-x-4'>
                    <div
                      className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${isDark ? 'bg-green-500/20' : 'bg-green-100'}`}
                    >
                      <measure.icon
                        className={`w-5 h-5 sm:w-6 sm:h-6 ${isDark ? 'text-green-400' : 'text-green-600'}`}
                      />
                    </div>
                    <div className='flex-1 min-w-0'>
                      <h3
                        className={`text-base sm:text-lg font-semibold mb-1.5 sm:mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}
                      >
                        {measure.title}
                      </h3>
                      <p
                        className={`text-xs sm:text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
                      >
                        {measure.description}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Contact Section */}
        <section className={`py-16 ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
          <div className='max-w-4xl mx-auto px-4 sm:px-6 lg:px-8'>
            <div
              className={`p-8 rounded-2xl text-center ${isDark ? 'bg-gray-700' : 'bg-gray-50'} border ${isDark ? 'border-gray-600' : 'border-gray-200'}`}
            >
              <h2
                className={`text-2xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}
              >
                {t('privacy.contact.title')}
              </h2>
              <p
                className={`text-lg mb-8 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
              >
                {t('privacy.contact.description')}
              </p>
              <div className='flex flex-col sm:flex-row gap-4 justify-center'>
                <button
                  onClick={() => router.push('/contact')}
                  className={`px-6 py-3 rounded-lg font-semibold transition-all duration-200 ${isDark ? 'bg-orange-500 text-white hover:bg-orange-600' : 'bg-orange-600 text-white hover:bg-orange-700'}`}
                >
                  {t('privacy.contact.contactUs')}
                </button>
                <button
                  onClick={handleDownloadPDF}
                  className={`px-6 py-3 rounded-lg font-semibold border-2 transition-all duration-200 ${isDark ? 'border-orange-500 text-orange-400 hover:bg-orange-500 hover:text-white' : 'border-orange-600 text-orange-600 hover:bg-orange-600 hover:text-white'}`}
                >
                  {t('privacy.contact.download')}
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Footer */}
      <Footer isDark={isDark} />
    </div>
  );
}

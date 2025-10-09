'use client';

import { Footer } from '@/components/globals';
import { DesktopHeader } from '@/components/home/components/DesktopHeader';
import { MobileNavigation } from '@/components/home/components/MobileNavigation';
import { AnimatedSection } from '@/components/ui/AnimatedSection';
import { Button } from '@/components/ui/Button';
import {
  AlertTriangle,
  ArrowLeft,
  FileText,
  Scale,
  Shield,
  Users,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const TermsPage: React.FC = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const isDark = theme === 'dark';

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleDownloadPDF = () => {
    // TODO: Implement PDF download functionality
    console.log('Download Terms PDF');
  };

  if (!mounted) {
    return (
      <div
        className={`min-h-screen ${
          isDark
            ? 'bg-gradient-to-br from-gray-900 via-black to-gray-900'
            : 'bg-gradient-to-br from-gray-50 via-white to-gray-100'
        } flex items-center justify-center`}
      >
        <div
          className={`animate-spin rounded-full h-16 w-16 border-b-2 ${
            isDark ? 'border-orange-500' : 'border-orange-600'
          }`}
        ></div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen ${
        isDark
          ? 'bg-gradient-to-br from-gray-900 via-black to-gray-900'
          : 'bg-gradient-to-br from-gray-50 via-white to-gray-100'
      } ${isDark ? 'text-white' : 'text-gray-800'}`}
    >
      {/* Desktop Header */}
      <DesktopHeader />

      {/* Mobile Navigation */}
      <MobileNavigation
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
      />

      {/* Main Content - Mobile Optimized */}
      <main className='relative z-10 pt-16 sm:pt-20'>
        {/* Hero Section */}
        <AnimatedSection>
          <section className='relative py-12 sm:py-16 lg:py-20 px-3 sm:px-4 lg:px-8'>
            <div className='max-w-4xl mx-auto'>
              {/* Back Button */}
              <Button
                onClick={() => router.back()}
                variant='ghost'
                className={`mb-6 sm:mb-8 text-sm sm:text-base ${
                  isDark
                    ? 'text-gray-400 hover:text-white'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <ArrowLeft className='w-4 h-4 mr-2' />
                <span className='hidden sm:inline'>{t('common.back')}</span>
              </Button>

              {/* Header */}
              <div className='text-center mb-8 sm:mb-10 lg:mb-12'>
                <div
                  className={`inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full border backdrop-blur-sm mb-4 sm:mb-6 ${
                    isDark
                      ? 'bg-gradient-to-r from-orange-500/20 to-red-500/20 border-orange-500/30'
                      : 'bg-white/80 border-orange-200/50'
                  }`}
                >
                  <Scale
                    className={`w-3 h-3 sm:w-4 sm:h-4 ${isDark ? 'text-orange-400' : 'text-orange-600'}`}
                  />
                  <span
                    className={`text-xs sm:text-sm font-medium ${isDark ? 'text-orange-200' : 'text-orange-700'}`}
                  >
                    {t('terms.hero.badge')}
                  </span>
                </div>

                <h1
                  className={`text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-4 sm:mb-6 leading-tight ${isDark ? 'text-white' : 'text-gray-900'}`}
                >
                  {t('terms.hero.title')}
                </h1>
                <p
                  className={`text-base sm:text-lg lg:text-xl max-w-2xl mx-auto mb-4 sm:mb-6 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
                >
                  {t('terms.hero.subtitle')}
                </p>

                {/* Download PDF Button */}
                {/* <Button
                  onClick={handleDownloadPDF}
                  className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white"
                >
                  <Download className="w-4 h-4 mr-2" />
                  {t('terms.actions.downloadPDF')}
                </Button> */}
              </div>
            </div>
          </section>
        </AnimatedSection>

        {/* Terms Content - Mobile Optimized */}
        <AnimatedSection delay={0.2}>
          <section className='py-8 sm:py-10 lg:py-12 px-3 sm:px-4 lg:px-8'>
            <div className='max-w-4xl mx-auto space-y-6 sm:space-y-8 lg:space-y-12'>
              {/* Effective Date */}
              <div
                className={`${isDark ? 'bg-gray-800/50' : 'bg-white/80'} backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 border ${isDark ? 'border-gray-700/50' : 'border-gray-200/50'}`}
              >
                <div className='flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4'>
                  <FileText
                    className={`w-5 h-5 sm:w-6 sm:h-6 ${isDark ? 'text-orange-400' : 'text-orange-600'}`}
                  />
                  <h2
                    className={`text-lg sm:text-xl lg:text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}
                  >
                    {t('terms.sections.effective.title')}
                  </h2>
                </div>
                <p
                  className={`${isDark ? 'text-gray-300' : 'text-gray-600'} leading-relaxed text-sm sm:text-base`}
                >
                  {t('terms.sections.effective.content')}
                </p>
              </div>

              {/* Acceptance of Terms */}
              <div
                className={`${isDark ? 'bg-gray-800/50' : 'bg-white/80'} backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 border ${isDark ? 'border-gray-700/50' : 'border-gray-200/50'}`}
              >
                <div className='flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4'>
                  <Users
                    className={`w-5 h-5 sm:w-6 sm:h-6 ${isDark ? 'text-blue-400' : 'text-blue-600'}`}
                  />
                  <h2
                    className={`text-lg sm:text-xl lg:text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}
                  >
                    {t('terms.sections.acceptance.title')}
                  </h2>
                </div>
                <div
                  className={`${isDark ? 'text-gray-300' : 'text-gray-600'} leading-relaxed space-y-3 sm:space-y-4 text-sm sm:text-base`}
                >
                  <p>{t('terms.sections.acceptance.intro')}</p>
                  <ul className='list-disc pl-5 sm:pl-6 space-y-1.5 sm:space-y-2'>
                    <li>{t('terms.sections.acceptance.points.eligibility')}</li>
                    <li>{t('terms.sections.acceptance.points.compliance')}</li>
                    <li>{t('terms.sections.acceptance.points.updates')}</li>
                  </ul>
                </div>
              </div>

              {/* User Eligibility */}
              <div
                className={`${isDark ? 'bg-gray-800/50' : 'bg-white/80'} backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 border ${isDark ? 'border-gray-700/50' : 'border-gray-200/50'}`}
              >
                <div className='flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4'>
                  <Shield
                    className={`w-5 h-5 sm:w-6 sm:h-6 ${isDark ? 'text-green-400' : 'text-green-600'}`}
                  />
                  <h2
                    className={`text-lg sm:text-xl lg:text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}
                  >
                    {t('terms.sections.eligibility.title')}
                  </h2>
                </div>
                <div
                  className={`${isDark ? 'text-gray-300' : 'text-gray-600'} leading-relaxed space-y-3 sm:space-y-4 text-sm sm:text-base`}
                >
                  <p>{t('terms.sections.eligibility.intro')}</p>
                  <ul className='list-disc pl-5 sm:pl-6 space-y-1.5 sm:space-y-2'>
                    <li>{t('terms.sections.eligibility.requirements.age')}</li>
                    <li>
                      {t(
                        'terms.sections.eligibility.requirements.jurisdiction'
                      )}
                    </li>
                    <li>
                      {t('terms.sections.eligibility.requirements.capacity')}
                    </li>
                    <li>
                      {t(
                        'terms.sections.eligibility.requirements.verification'
                      )}
                    </li>
                  </ul>
                </div>
              </div>

              {/* Platform Rules */}
              <div
                className={`${isDark ? 'bg-gray-800/50' : 'bg-white/80'} backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 border ${isDark ? 'border-gray-700/50' : 'border-gray-200/50'}`}
              >
                <div className='flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4'>
                  <AlertTriangle
                    className={`w-5 h-5 sm:w-6 sm:h-6 ${isDark ? 'text-yellow-400' : 'text-yellow-600'}`}
                  />
                  <h2
                    className={`text-lg sm:text-xl lg:text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}
                  >
                    {t('terms.sections.rules.title')}
                  </h2>
                </div>
                <div
                  className={`${isDark ? 'text-gray-300' : 'text-gray-600'} leading-relaxed space-y-3 sm:space-y-4 text-sm sm:text-base`}
                >
                  <p>{t('terms.sections.rules.intro')}</p>

                  <div>
                    <h3
                      className={`font-semibold text-lg mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}
                    >
                      {t('terms.sections.rules.prohibited.title')}
                    </h3>
                    <ul className='list-disc pl-5 sm:pl-6 space-y-1.5 sm:space-y-2'>
                      <li>{t('terms.sections.rules.prohibited.fraud')}</li>
                      <li>{t('terms.sections.rules.prohibited.multiple')}</li>
                      <li>{t('terms.sections.rules.prohibited.automation')}</li>
                      <li>
                        {t('terms.sections.rules.prohibited.manipulation')}
                      </li>
                      <li>{t('terms.sections.rules.prohibited.illegal')}</li>
                    </ul>
                  </div>

                  <div>
                    <h3
                      className={`font-semibold text-lg mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}
                    >
                      {t('terms.sections.rules.consequences.title')}
                    </h3>
                    <p>{t('terms.sections.rules.consequences.description')}</p>
                  </div>
                </div>
              </div>

              {/* Payments and Refunds */}
              <div
                className={`${isDark ? 'bg-gray-800/50' : 'bg-white/80'} backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 border ${isDark ? 'border-gray-700/50' : 'border-gray-200/50'}`}
              >
                <div className='flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4'>
                  <FileText
                    className={`w-5 h-5 sm:w-6 sm:h-6 ${isDark ? 'text-purple-400' : 'text-purple-600'}`}
                  />
                  <h2
                    className={`text-lg sm:text-xl lg:text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}
                  >
                    {t('terms.sections.payments.title')}
                  </h2>
                </div>
                <div
                  className={`${isDark ? 'text-gray-300' : 'text-gray-600'} leading-relaxed space-y-3 sm:space-y-4 text-sm sm:text-base`}
                >
                  <p>{t('terms.sections.payments.intro')}</p>
                  <ul className='list-disc pl-5 sm:pl-6 space-y-1.5 sm:space-y-2'>
                    <li>{t('terms.sections.payments.policies.processing')}</li>
                    <li>{t('terms.sections.payments.policies.fees')}</li>
                    <li>{t('terms.sections.payments.policies.refunds')}</li>
                    <li>{t('terms.sections.payments.policies.disputes')}</li>
                  </ul>
                </div>
              </div>

              {/* Contact Information */}
              <div
                className={`${isDark ? 'bg-gradient-to-r from-orange-500/10 to-red-500/10' : 'bg-gradient-to-r from-orange-50 to-red-50'} backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 border ${isDark ? 'border-orange-500/30' : 'border-orange-200/50'}`}
              >
                <h2
                  className={`text-lg sm:text-xl lg:text-2xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}
                >
                  {t('terms.contact.title')}
                </h2>
                <p
                  className={`${isDark ? 'text-gray-300' : 'text-gray-600'} leading-relaxed mb-4`}
                >
                  {t('terms.contact.description')}
                </p>
                <Button
                  onClick={() => router.push('/contact')}
                  className='bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white'
                >
                  {t('terms.contact.contactUs')}
                </Button>
              </div>
            </div>
          </section>
        </AnimatedSection>
      </main>

      {/* Footer */}
      <Footer isDark={isDark} />
    </div>
  );
};

export default TermsPage;

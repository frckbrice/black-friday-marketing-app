'use client';

import { Footer } from '@/components/globals';
import { DesktopHeader } from '@/components/home/components/DesktopHeader';
import { MobileNavigation } from '@/components/home/components/MobileNavigation';
import { AnimatedSection } from '@/components/ui/AnimatedSection';
import { Button } from '@/components/ui/Button';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Clock,
  Gift,
  Shield,
  Trophy,
  Users,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const RulesPage: React.FC = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Use a consistent default during SSR
  const isDark = mounted ? theme === 'dark' : false;

  const handleDownloadPDF = () => {
    // Create a simple PDF download using browser's print functionality
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Lottery Rules and Regulations</title>
            <style>
              body { font-family: Arial, sans-serif; margin: 20px; }
              h1 { color: #333; }
              h2 { color: #666; margin-top: 30px; }
              p { line-height: 1.6; margin-bottom: 15px; }
              .section { margin-bottom: 30px; }
              ul { margin-left: 20px; }
              li { margin-bottom: 8px; }
            </style>
          </head>
          <body>
            <h1>Lottery Rules and Regulations</h1>
            <div class="section">
              <h2>1. Eligibility</h2>
              <p>To participate in our lottery games, you must:</p>
              <ul>
                <li>Be at least 18 years of age</li>
                <li>Be a legal resident of Cameroon</li>
                <li>Have a valid email address and phone number</li>
                <li>Agree to our terms and conditions</li>
              </ul>
            </div>
            <div class="section">
              <h2>2. Game Rules</h2>
              <p>Each lottery game has specific rules that must be followed:</p>
              <ul>
                <li>Only one entry per person per game</li>
                <li>All entries must be submitted before the deadline</li>
                <li>Entries cannot be modified after submission</li>
                <li>Winners will be selected randomly using a certified random number generator</li>
              </ul>
            </div>
            <div class="section">
              <h2>3. Prize Distribution</h2>
              <p>Prizes will be distributed according to the following guidelines:</p>
              <ul>
                <li>Winners will be notified within 24 hours of the draw</li>
                <li>Prizes must be claimed within 30 days of notification</li>
                <li>All prizes are subject to verification</li>
                <li>Taxes on prizes are the responsibility of the winner</li>
              </ul>
            </div>
            <div class="section">
              <h2>4. Prohibited Activities</h2>
              <p>The following activities are strictly prohibited:</p>
              <ul>
                <li>Creating multiple accounts</li>
                <li>Using automated systems to enter</li>
                <li>Attempting to manipulate the system</li>
                <li>Sharing account credentials</li>
              </ul>
            </div>
            <div class="section">
              <h2>5. Dispute Resolution</h2>
              <p>Any disputes regarding lottery results or prizes should be reported to our support team within 48 hours of the draw. All decisions made by our team are final.</p>
            </div>
            <div class="section">
              <h2>6. Privacy and Security</h2>
              <p>We are committed to protecting your privacy and ensuring the security of your personal information. All data is encrypted and stored securely.</p>
            </div>
            <script>
              window.onload = function() {
                window.print();
                window.onafterprint = function() {
                  window.close();
                };
              };
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  if (!mounted) {
    return null;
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
                className={`mb-8 ${
                  isDark
                    ? 'text-gray-400 hover:text-white'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <ArrowLeft className='w-4 h-4 mr-2' />
                {t('common.back')}
              </Button>

              {/* Header */}
              <div className='text-center mb-12'>
                <div
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border backdrop-blur-sm mb-6 ${
                    isDark
                      ? 'bg-gradient-to-r from-orange-500/20 to-red-500/20 border-orange-500/30'
                      : 'bg-white/80 border-orange-200/50'
                  }`}
                >
                  <Trophy
                    className={`w-4 h-4 ${isDark ? 'text-orange-400' : 'text-orange-600'}`}
                  />
                  <span
                    className={`text-sm font-medium ${isDark ? 'text-orange-200' : 'text-orange-700'}`}
                  >
                    {t('rules.hero.badge')}
                  </span>
                </div>

                <h1
                  className={`text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}
                >
                  {t('rules.hero.title')}
                </h1>
                <p
                  className={`text-xl max-w-2xl mx-auto mb-6 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
                >
                  {t('rules.hero.subtitle')}
                </p>

                {/* Download PDF Button */}
                {/* <Button
                  onClick={handleDownloadPDF}
                  className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white"
                >
                  <Download className="w-4 h-4 mr-2" />
                  {t('rules.actions.downloadPDF')}
                </Button> */}
              </div>
            </div>
          </section>
        </AnimatedSection>

        {/* Rules Content */}
        <AnimatedSection delay={0.2}>
          <section className='py-12 px-4 lg:px-8'>
            <div className='max-w-4xl mx-auto space-y-12'>
              {/* General Rules */}
              <div
                className={`${isDark ? 'bg-gray-800/50' : 'bg-white/80'} backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 border ${isDark ? 'border-gray-700/50' : 'border-gray-200/50'}`}
              >
                <div className='flex items-center gap-3 mb-4'>
                  <BookOpen
                    className={`w-6 h-6 ${isDark ? 'text-orange-400' : 'text-orange-600'}`}
                  />
                  <h2
                    className={`text-lg sm:text-xl lg:text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}
                  >
                    {t('rules.sections.general.title')}
                  </h2>
                </div>
                <div
                  className={`${isDark ? 'text-gray-300' : 'text-gray-600'} leading-relaxed space-y-4`}
                >
                  <p>{t('rules.sections.general.intro')}</p>
                  <ul className='list-disc pl-6 space-y-2'>
                    <li>{t('rules.sections.general.points.participation')}</li>
                    <li>{t('rules.sections.general.points.oneEntry')}</li>
                    <li>{t('rules.sections.general.points.verification')}</li>
                    <li>{t('rules.sections.general.points.compliance')}</li>
                  </ul>
                </div>
              </div>

              {/* Eligibility Requirements */}
              <div
                className={`${isDark ? 'bg-gray-800/50' : 'bg-white/80'} backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 border ${isDark ? 'border-gray-700/50' : 'border-gray-200/50'}`}
              >
                <div className='flex items-center gap-3 mb-4'>
                  <Users
                    className={`w-6 h-6 ${isDark ? 'text-blue-400' : 'text-blue-600'}`}
                  />
                  <h2
                    className={`text-lg sm:text-xl lg:text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}
                  >
                    {t('rules.sections.eligibility.title')}
                  </h2>
                </div>
                <div
                  className={`${isDark ? 'text-gray-300' : 'text-gray-600'} leading-relaxed space-y-4`}
                >
                  <p>{t('rules.sections.eligibility.intro')}</p>
                  <ul className='list-disc pl-6 space-y-2'>
                    <li>{t('rules.sections.eligibility.requirements.age')}</li>
                    <li>
                      {t('rules.sections.eligibility.requirements.location')}
                    </li>
                    <li>
                      {t('rules.sections.eligibility.requirements.account')}
                    </li>
                    <li>
                      {t(
                        'rules.sections.eligibility.requirements.verification'
                      )}
                    </li>
                  </ul>

                  <div
                    className={`mt-6 p-4 rounded-lg ${isDark ? 'bg-red-500/10 border border-red-500/30' : 'bg-red-50 border border-red-200'}`}
                  >
                    <h3
                      className={`font-semibold text-lg mb-2 ${isDark ? 'text-red-400' : 'text-red-600'}`}
                    >
                      {t('rules.sections.eligibility.excluded.title')}
                    </h3>
                    <ul className='list-disc pl-6 space-y-1'>
                      <li>
                        {t('rules.sections.eligibility.excluded.employees')}
                      </li>
                      <li>{t('rules.sections.eligibility.excluded.family')}</li>
                      <li>
                        {t('rules.sections.eligibility.excluded.restricted')}
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Contest Periods */}
              <div
                className={`${isDark ? 'bg-gray-800/50' : 'bg-white/80'} backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 border ${isDark ? 'border-gray-700/50' : 'border-gray-200/50'}`}
              >
                <div className='flex items-center gap-3 mb-4'>
                  <Clock
                    className={`w-6 h-6 ${isDark ? 'text-green-400' : 'text-green-600'}`}
                  />
                  <h2
                    className={`text-lg sm:text-xl lg:text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}
                  >
                    {t('rules.sections.timing.title')}
                  </h2>
                </div>
                <div
                  className={`${isDark ? 'text-gray-300' : 'text-gray-600'} leading-relaxed space-y-4`}
                >
                  <p>{t('rules.sections.timing.intro')}</p>
                  <ul className='list-disc pl-6 space-y-2'>
                    <li>{t('rules.sections.timing.points.duration')}</li>
                    <li>{t('rules.sections.timing.points.cutoff')}</li>
                    <li>{t('rules.sections.timing.points.timezone')}</li>
                    <li>{t('rules.sections.timing.points.extension')}</li>
                  </ul>
                </div>
              </div>

              {/* Prize Information */}
              <div
                className={`${isDark ? 'bg-gray-800/50' : 'bg-white/80'} backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 border ${isDark ? 'border-gray-700/50' : 'border-gray-200/50'}`}
              >
                <div className='flex items-center gap-3 mb-4'>
                  <Gift
                    className={`w-6 h-6 ${isDark ? 'text-purple-400' : 'text-purple-600'}`}
                  />
                  <h2
                    className={`text-lg sm:text-xl lg:text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}
                  >
                    {t('rules.sections.prizes.title')}
                  </h2>
                </div>
                <div
                  className={`${isDark ? 'text-gray-300' : 'text-gray-600'} leading-relaxed space-y-4`}
                >
                  <p>{t('rules.sections.prizes.intro')}</p>

                  <div>
                    <h3
                      className={`font-semibold text-lg mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}
                    >
                      {t('rules.sections.prizes.distribution.title')}
                    </h3>
                    <ul className='list-disc pl-6 space-y-2'>
                      <li>{t('rules.sections.prizes.distribution.drawing')}</li>
                      <li>
                        {t('rules.sections.prizes.distribution.notification')}
                      </li>
                      <li>{t('rules.sections.prizes.distribution.claim')}</li>
                      <li>
                        {t('rules.sections.prizes.distribution.delivery')}
                      </li>
                    </ul>
                  </div>

                  <div>
                    <h3
                      className={`font-semibold text-lg mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}
                    >
                      {t('rules.sections.prizes.conditions.title')}
                    </h3>
                    <ul className='list-disc pl-6 space-y-2'>
                      <li>{t('rules.sections.prizes.conditions.taxes')}</li>
                      <li>{t('rules.sections.prizes.conditions.transfer')}</li>
                      <li>
                        {t('rules.sections.prizes.conditions.substitution')}
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Winner Selection */}
              <div
                className={`${isDark ? 'bg-gray-800/50' : 'bg-white/80'} backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 border ${isDark ? 'border-gray-700/50' : 'border-gray-200/50'}`}
              >
                <div className='flex items-center gap-3 mb-4'>
                  <Shield
                    className={`w-6 h-6 ${isDark ? 'text-yellow-400' : 'text-yellow-600'}`}
                  />
                  <h2
                    className={`text-lg sm:text-xl lg:text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}
                  >
                    {t('rules.sections.selection.title')}
                  </h2>
                </div>
                <div
                  className={`${isDark ? 'text-gray-300' : 'text-gray-600'} leading-relaxed space-y-4`}
                >
                  <p>{t('rules.sections.selection.intro')}</p>
                  <ul className='list-disc pl-6 space-y-2'>
                    <li>{t('rules.sections.selection.process.random')}</li>
                    <li>{t('rules.sections.selection.process.automated')}</li>
                    <li>{t('rules.sections.selection.process.transparent')}</li>
                    <li>{t('rules.sections.selection.process.final')}</li>
                  </ul>
                </div>
              </div>

              {/* Disclaimers */}
              <div
                className={`${isDark ? 'bg-gray-800/50' : 'bg-white/80'} backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 border ${isDark ? 'border-gray-700/50' : 'border-gray-200/50'}`}
              >
                <div className='flex items-center gap-3 mb-4'>
                  <AlertCircle
                    className={`w-6 h-6 ${isDark ? 'text-red-400' : 'text-red-600'}`}
                  />
                  <h2
                    className={`text-lg sm:text-xl lg:text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}
                  >
                    {t('rules.sections.disclaimers.title')}
                  </h2>
                </div>
                <div
                  className={`${isDark ? 'text-gray-300' : 'text-gray-600'} leading-relaxed space-y-4`}
                >
                  <p>{t('rules.sections.disclaimers.intro')}</p>
                  <ul className='list-disc pl-6 space-y-2'>
                    <li>
                      {t('rules.sections.disclaimers.points.modification')}
                    </li>
                    <li>
                      {t('rules.sections.disclaimers.points.cancellation')}
                    </li>
                    <li>{t('rules.sections.disclaimers.points.liability')}</li>
                    <li>{t('rules.sections.disclaimers.points.disputes')}</li>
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
                  {t('rules.contact.title')}
                </h2>
                <p
                  className={`${isDark ? 'text-gray-300' : 'text-gray-600'} leading-relaxed mb-4`}
                >
                  {t('rules.contact.description')}
                </p>
                <Button
                  onClick={() => router.push('/contact')}
                  className='bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white'
                >
                  {t('rules.contact.contactUs')}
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

export default RulesPage;

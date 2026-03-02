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
  Gift,
  Scale,
  Shield,
  Ticket,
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
            <title>Terms and Conditions</title>
            <style>
              body { font-family: Arial, sans-serif; margin: 20px; }
              h1 { color: #333; }
              h2 { color: #666; margin-top: 30px; }
              p { line-height: 1.6; margin-bottom: 15px; }
              .section { margin-bottom: 30px; }
            </style>
          </head>
          <body>
            <h1>Terms and Conditions</h1>
            <div class="section">
              <h2>1. Acceptance of Terms</h2>
              <p>By accessing and using this gaming application, you accept and agree to be bound by the terms and provision of this agreement.</p>
            </div>
            <div class="section">
              <h2>2. Use License</h2>
              <p>Permission is granted to temporarily download one copy of the materials on this application for personal, non-commercial transitory viewing only.</p>
            </div>
            <div class="section">
              <h2>3. Disclaimer</h2>
              <p>The materials on this application are provided on an 'as is' basis. The application makes no warranties, expressed or implied, and hereby disclaims and negates all other warranties including without limitation, implied warranties or conditions of merchantability, fitness for a particular purpose, or non-infringement of intellectual property or other violation of rights.</p>
            </div>
            <div class="section">
              <h2>4. Limitations</h2>
              <p>In no event shall the application or its suppliers be liable for any damages (including, without limitation, damages for loss of data or profit, or due to business interruption) arising out of the use or inability to use the materials on this application, even if the application or an authorized representative has been notified orally or in writing of the possibility of such damage.</p>
            </div>
            <div class="section">
              <h2>5. Accuracy of Materials</h2>
              <p>The materials appearing on this application could include technical, typographical, or photographic errors. The application does not warrant that any of the materials on its website are accurate, complete, or current.</p>
            </div>
            <div class="section">
              <h2>6. Links</h2>
              <p>The application has not reviewed all of the sites linked to its website and is not responsible for the contents of any such linked site. The inclusion of any link does not imply endorsement by the application of the site.</p>
            </div>
            <div class="section">
              <h2>7. Modifications</h2>
              <p>The application may revise these terms of service for its website at any time without notice. By using this website, you are agreeing to be bound by the then current version of these terms of service.</p>
            </div>
            <div class="section">
              <h2>8. Governing Law</h2>
              <p>These terms and conditions are governed by and construed in accordance with the laws of Cameroon and you irrevocably submit to the exclusive jurisdiction of the courts in that State or location.</p>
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

              {/* Discount Coupons and Rewards */}
              <div
                className={`${isDark ? 'bg-gray-800/50' : 'bg-white/80'} backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 border ${isDark ? 'border-orange-500/30' : 'border-orange-200/50'}`}
              >
                <div className='flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4'>
                  <Ticket
                    className={`w-5 h-5 sm:w-6 sm:h-6 ${isDark ? 'text-orange-400' : 'text-orange-600'}`}
                  />
                  <h2
                    className={`text-lg sm:text-xl lg:text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}
                  >
                    {t('terms.sections.coupons.title')}
                  </h2>
                </div>
                <div
                  className={`${isDark ? 'text-gray-300' : 'text-gray-600'} leading-relaxed space-y-4 sm:space-y-5 text-sm sm:text-base`}
                >
                  <p>{t('terms.sections.coupons.intro')}</p>

                  {/* Coupon Generation */}
                  <div>
                    <h3
                      className={`font-semibold text-base sm:text-lg mb-2 flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}
                    >
                      <Gift
                        className={`w-4 h-4 ${isDark ? 'text-orange-400' : 'text-orange-600'}`}
                      />
                      {t('terms.sections.coupons.generation.title')}
                    </h3>
                    <p>{t('terms.sections.coupons.generation.description')}</p>
                  </div>

                  {/* Non-Cumulative Policy - Highlighted */}
                  <div
                    className={`${isDark ? 'bg-orange-900/20 border-orange-500/30' : 'bg-orange-50 border-orange-200'} border-2 rounded-lg p-4 sm:p-5`}
                  >
                    <h3
                      className={`font-semibold text-base sm:text-lg mb-3 flex items-center gap-2 ${isDark ? 'text-orange-200' : 'text-orange-800'}`}
                    >
                      <AlertTriangle
                        className={`w-5 h-5 ${isDark ? 'text-orange-400' : 'text-orange-600'}`}
                      />
                      {t('terms.sections.coupons.usage.nonCumulative.title')}
                    </h3>
                    <p
                      className={`mb-3 ${isDark ? 'text-orange-100' : 'text-orange-900'}`}
                    >
                      {t(
                        'terms.sections.coupons.usage.nonCumulative.description'
                      )}
                    </p>
                    <ul
                      className={`list-disc pl-5 sm:pl-6 space-y-2 ${isDark ? 'text-orange-100' : 'text-orange-900'}`}
                    >
                      <li>
                        {t(
                          'terms.sections.coupons.usage.nonCumulative.points.onePerOrder'
                        )}
                      </li>
                      <li>
                        {t(
                          'terms.sections.coupons.usage.nonCumulative.points.minimumPurchase'
                        )}
                      </li>
                      <li>
                        {t(
                          'terms.sections.coupons.usage.nonCumulative.points.separateOrders'
                        )}
                      </li>
                      <li>
                        {t(
                          'terms.sections.coupons.usage.nonCumulative.points.cannotStack'
                        )}
                      </li>
                    </ul>
                    <div
                      className={`mt-4 p-3 rounded-lg ${isDark ? 'bg-orange-900/30' : 'bg-white'}`}
                    >
                      <p
                        className={`text-xs sm:text-sm font-medium ${isDark ? 'text-orange-200' : 'text-orange-800'}`}
                      >
                        💡{' '}
                        {t(
                          'terms.sections.coupons.usage.nonCumulative.example'
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Coupon Validity */}
                  <div>
                    <h3
                      className={`font-semibold text-base sm:text-lg mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}
                    >
                      {t('terms.sections.coupons.usage.validity.title')}
                    </h3>
                    <ul className='list-disc pl-5 sm:pl-6 space-y-1.5 sm:space-y-2'>
                      <li>
                        {t(
                          'terms.sections.coupons.usage.validity.points.expiration'
                        )}
                      </li>
                      <li>
                        {t(
                          'terms.sections.coupons.usage.validity.points.oneTime'
                        )}
                      </li>
                      <li>
                        {t(
                          'terms.sections.coupons.usage.validity.points.shopSpecific'
                        )}
                      </li>
                      <li>
                        {t(
                          'terms.sections.coupons.usage.validity.points.nonTransferable'
                        )}
                      </li>
                    </ul>
                  </div>

                  {/* Restrictions */}
                  <div>
                    <h3
                      className={`font-semibold text-base sm:text-lg mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}
                    >
                      {t('terms.sections.coupons.usage.restrictions.title')}
                    </h3>
                    <ul className='list-disc pl-5 sm:pl-6 space-y-1.5 sm:space-y-2'>
                      <li>
                        {t(
                          'terms.sections.coupons.usage.restrictions.points.minimumAmount'
                        )}
                      </li>
                      <li>
                        {t(
                          'terms.sections.coupons.usage.restrictions.points.discountAmount'
                        )}
                      </li>
                      <li>
                        {t(
                          'terms.sections.coupons.usage.restrictions.points.cannotCombine'
                        )}
                      </li>
                      <li>
                        {t(
                          'terms.sections.coupons.usage.restrictions.points.noCashValue'
                        )}
                      </li>
                      <li>
                        {t(
                          'terms.sections.coupons.usage.restrictions.points.shopSpecific'
                        )}
                      </li>
                    </ul>
                  </div>

                  {/* Disclaimer */}
                  <div
                    className={`${isDark ? 'bg-yellow-900/20 border-yellow-500/30' : 'bg-yellow-50 border-yellow-200'} border rounded-lg p-3 sm:p-4`}
                  >
                    <h3
                      className={`font-semibold text-sm sm:text-base mb-2 ${isDark ? 'text-yellow-200' : 'text-yellow-800'}`}
                    >
                      {t('terms.sections.coupons.disclaimer.title')}
                    </h3>
                    <p
                      className={`text-xs sm:text-sm ${isDark ? 'text-yellow-100' : 'text-yellow-900'}`}
                    >
                      {t('terms.sections.coupons.disclaimer.description')}
                    </p>
                  </div>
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

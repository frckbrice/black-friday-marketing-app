'use client';

import { Footer } from '@/components/globals';
import { DesktopHeader } from '@/components/home/components/DesktopHeader';
import { MobileNavigation } from '@/components/home/components/MobileNavigation';
import { AnimatedSection } from '@/components/ui/AnimatedSection';
import { Button } from '@/components/ui/Button';
import {
  ArrowLeft,
  Code,
  ExternalLink,
  FileText,
  Heart,
  Shield,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

// License data for major dependencies
const licenses = [
  {
    name: 'Next.js',
    version: '15.x',
    license: 'MIT',
    author: 'Vercel',
    description: 'The React Framework for Production',
    url: 'https://nextjs.org/',
    licenseUrl: 'https://github.com/vercel/next.js/blob/canary/license.md',
  },
  {
    name: 'React',
    version: '19.x',
    license: 'MIT',
    author: 'Meta Platforms, Inc.',
    description: 'A JavaScript library for building user interfaces',
    url: 'https://reactjs.org/',
    licenseUrl: 'https://github.com/facebook/react/blob/main/LICENSE',
  },
  {
    name: 'TypeScript',
    version: '5.x',
    license: 'Apache-2.0',
    author: 'Microsoft Corporation',
    description: 'TypeScript is a language for application-scale JavaScript',
    url: 'https://www.typescriptlang.org/',
    licenseUrl: 'https://github.com/microsoft/TypeScript/blob/main/LICENSE.txt',
  },
  {
    name: 'Tailwind CSS',
    version: '3.x',
    license: 'MIT',
    author: 'Tailwind Labs',
    description: 'A utility-first CSS framework',
    url: 'https://tailwindcss.com/',
    licenseUrl:
      'https://github.com/tailwindlabs/tailwindcss/blob/master/LICENSE',
  },
  {
    name: 'shadcn/ui',
    version: '2.x',
    license: 'MIT',
    author: 'shadcn',
    description:
      'Beautifully designed components built with Radix UI and Tailwind CSS',
    url: 'https://ui.shadcn.com/',
    licenseUrl: 'https://github.com/shadcn-ui/ui/blob/main/LICENSE.md',
  },
  {
    name: 'Lucide React',
    version: '0.x',
    license: 'ISC',
    author: 'Lucide Contributors',
    description: 'Beautiful & consistent icon toolkit',
    url: 'https://lucide.dev/',
    licenseUrl: 'https://github.com/lucide-icons/lucide/blob/main/LICENSE',
  },
  {
    name: 'React Hook Form',
    version: '7.x',
    license: 'MIT',
    author: 'React Hook Form',
    description:
      'Performant, flexible and extensible forms with easy validation',
    url: 'https://react-hook-form.com/',
    licenseUrl:
      'https://github.com/react-hook-form/react-hook-form/blob/master/LICENSE',
  },
  {
    name: 'TanStack Query',
    version: '5.x',
    license: 'MIT',
    author: 'Tanner Linsley',
    description: 'Powerful asynchronous state management for React',
    url: 'https://tanstack.com/query/',
    licenseUrl: 'https://github.com/TanStack/query/blob/main/LICENSE',
  },
  {
    name: 'Firebase',
    version: '10.x',
    license: 'Apache-2.0',
    author: 'Google LLC',
    description: 'Firebase JavaScript SDK',
    url: 'https://firebase.google.com/',
    licenseUrl:
      'https://github.com/firebase/firebase-js-sdk/blob/master/LICENSE',
  },
  {
    name: 'React i18next',
    version: '13.x',
    license: 'MIT',
    author: 'i18next',
    description: 'Internationalization framework for React',
    url: 'https://react.i18next.com/',
    licenseUrl: 'https://github.com/i18next/react-i18next/blob/master/LICENSE',
  },
  {
    name: 'Zod',
    version: '3.x',
    license: 'MIT',
    author: 'Colin McDonnell',
    description: 'TypeScript-first schema validation library',
    url: 'https://zod.dev/',
    licenseUrl: 'https://github.com/colinhacks/zod/blob/master/LICENSE',
  },
];

const LicensesPage: React.FC = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const isDark = theme === 'dark';

  useEffect(() => {
    setMounted(true);
  }, []);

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
                  <FileText
                    className={`w-4 h-4 ${isDark ? 'text-orange-400' : 'text-orange-600'}`}
                  />
                  <span
                    className={`text-sm font-medium ${isDark ? 'text-orange-200' : 'text-orange-700'}`}
                  >
                    {t('licenses.hero.badge')}
                  </span>
                </div>

                <h1
                  className={`text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}
                >
                  {t('licenses.hero.title')}
                </h1>
                <p
                  className={`text-xl max-w-2xl mx-auto ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
                >
                  {t('licenses.hero.subtitle')}
                </p>
              </div>
            </div>
          </section>
        </AnimatedSection>

        {/* Attribution Section */}
        <AnimatedSection delay={0.2}>
          <section className='py-12 px-4 lg:px-8'>
            <div className='max-w-6xl mx-auto'>
              <div
                className={`${isDark ? 'bg-gray-800/50' : 'bg-white/80'} backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 border ${isDark ? 'border-gray-700/50' : 'border-gray-200/50'} mb-12`}
              >
                <div className='flex items-center gap-3 mb-4'>
                  <Heart
                    className={`w-6 h-6 ${isDark ? 'text-red-400' : 'text-red-500'}`}
                  />
                  <h2
                    className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}
                  >
                    {t('licenses.attribution.title')}
                  </h2>
                </div>
                <p
                  className={`${isDark ? 'text-gray-300' : 'text-gray-600'} leading-relaxed`}
                >
                  {t('licenses.attribution.description')}
                </p>
              </div>

              {/* Licenses Grid */}
              <div className='grid gap-6 md:grid-cols-2 lg:grid-cols-3'>
                {licenses.map((pkg, index) => (
                  <AnimatedSection key={pkg.name} delay={0.1 * index}>
                    <div
                      className={`${isDark ? 'bg-gray-800/50' : 'bg-white/80'} backdrop-blur-sm rounded-lg sm:rounded-xl p-4 sm:p-5 lg:p-6 border ${isDark ? 'border-gray-700/50' : 'border-gray-200/50'} hover:border-orange-500/50 transition-all duration-300 group h-full flex flex-col`}
                    >
                      {/* Package Header */}
                      <div className='flex items-start justify-between mb-4'>
                        <div className='flex items-center gap-3'>
                          <div
                            className={`w-10 h-10 rounded-lg ${isDark ? 'bg-gradient-to-br from-orange-500 to-red-500' : 'bg-gradient-to-br from-orange-400 to-red-400'} flex items-center justify-center`}
                          >
                            <Code className='w-5 h-5 text-white' />
                          </div>
                          <div>
                            <h3
                              className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'} group-hover:text-orange-500 transition-colors`}
                            >
                              {pkg.name}
                            </h3>
                            <span
                              className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}
                            >
                              v{pkg.version}
                            </span>
                          </div>
                        </div>
                        <div
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            pkg.license === 'MIT'
                              ? isDark
                                ? 'bg-green-500/20 text-green-400'
                                : 'bg-green-100 text-green-700'
                              : pkg.license === 'Apache-2.0'
                                ? isDark
                                  ? 'bg-blue-500/20 text-blue-400'
                                  : 'bg-blue-100 text-blue-700'
                                : isDark
                                  ? 'bg-purple-500/20 text-purple-400'
                                  : 'bg-purple-100 text-purple-700'
                          }`}
                        >
                          {pkg.license}
                        </div>
                      </div>

                      {/* Package Info */}
                      <p
                        className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'} mb-4 flex-1`}
                      >
                        {pkg.description}
                      </p>

                      <div
                        className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'} mb-4`}
                      >
                        by {pkg.author}
                      </div>

                      {/* Package Links */}
                      <div className='flex gap-2 mt-auto'>
                        <Button
                          asChild
                          variant='outline'
                          size='sm'
                          className={`flex-1 ${isDark ? 'border-gray-600 text-gray-300 hover:text-white hover:border-orange-500' : 'border-gray-300 text-gray-600 hover:text-gray-900 hover:border-orange-500'} transition-colors`}
                        >
                          <Link
                            href={pkg.url}
                            target='_blank'
                            rel='noopener noreferrer'
                          >
                            <ExternalLink className='w-3 h-3 mr-1' />
                            {t('licenses.actions.website')}
                          </Link>
                        </Button>
                        <Button
                          asChild
                          variant='outline'
                          size='sm'
                          className={`flex-1 ${isDark ? 'border-gray-600 text-gray-300 hover:text-white hover:border-orange-500' : 'border-gray-300 text-gray-600 hover:text-gray-900 hover:border-orange-500'} transition-colors`}
                        >
                          <Link
                            href={pkg.licenseUrl}
                            target='_blank'
                            rel='noopener noreferrer'
                          >
                            <Shield className='w-3 h-3 mr-1' />
                            {t('licenses.actions.license')}
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </AnimatedSection>
                ))}
              </div>

              {/* Additional Info */}
              <AnimatedSection delay={0.6}>
                <div
                  className={`mt-12 ${isDark ? 'bg-gray-800/50' : 'bg-white/80'} backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 border ${isDark ? 'border-gray-700/50' : 'border-gray-200/50'}`}
                >
                  <h3
                    className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}
                  >
                    {t('licenses.licenseTypes.title')}
                  </h3>
                  <div
                    className={`space-y-4 text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
                  >
                    <p>
                      <strong>MIT License:</strong>{' '}
                      {t('licenses.licenseTypes.mit')}
                    </p>
                    <p>
                      <strong>Apache 2.0:</strong>{' '}
                      {t('licenses.licenseTypes.apache')}
                    </p>
                    <p>
                      <strong>ISC License:</strong>{' '}
                      {t('licenses.licenseTypes.isc')}
                    </p>
                  </div>
                </div>
              </AnimatedSection>
            </div>
          </section>
        </AnimatedSection>
      </main>

      {/* Footer */}
      <Footer isDark={isDark} />
    </div>
  );
};

export default LicensesPage;

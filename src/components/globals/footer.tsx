'use client';

import {
  Award,
  CheckCircle,
  Clock,
  CreditCard,
  ExternalLink,
  Facebook,
  Gift,
  Instagram,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Shield,
  Twitter,
  Youtube,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

export const Footer = ({ isDark }: { isDark: boolean }) => {
  const { t } = useTranslation();
  const currentYear = new Date().getFullYear();

  // Newsletter subscription state
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !email.includes('@')) {
      setStatus('error');
      setMessage('Please enter a valid email address');
      return;
    }

    setIsLoading(true);
    setStatus('idle');
    setMessage('');

    try {
      const response = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        setStatus('success');
        setMessage(
          'Successfully subscribed! Check your email for confirmation.'
        );
        setEmail('');
      } else {
        setStatus('error');
        setMessage(data.error || 'Failed to subscribe. Please try again.');
      }
    } catch (error) {
      setStatus('error');
      setMessage('Network error. Please check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const footerLinks = {
    categories: [
      { name: t('footer.techPhones'), href: '#tech', disabled: true },
      { name: t('footer.fashionSneakers'), href: '#fashion', disabled: true },
      { name: t('footer.homeAppliances'), href: '#home', disabled: true },
      { name: t('footer.computers'), href: '#computers', disabled: true },
      { name: t('footer.premiumBrands'), href: '#brands', disabled: true },
    ],
    support: [
      { name: t('footer.helpCenter'), href: '/help' },
      { name: t('footer.contactUs'), href: '/contact' },
      { name: t('footer.faq'), href: '/help#faq' },
    ],
    company: [
      { name: t('footer.aboutUs'), href: '/about' },
      { name: t('footer.winnersGallery'), href: '/winners' },
      // { name: t('footer.careers'), href: '/careers' },
      // { name: t('footer.press'), href: '/press' },
      // { name: t('footer.partnerships'), href: '/partnerships' },
    ],
    legal: [
      { name: t('footer.termsOfService'), href: '/terms' },
      { name: t('footer.privacyPolicy'), href: '/privacy' },
      { name: t('footer.contestRules'), href: '/rules' },
      // { name: t('footer.security'), href: '#security' },
      { name: t('footer.licenses'), href: '/licenses' },
    ],
  };

  const socialLinks = [
    {
      name: 'Facebook',
      icon: Facebook,
      href: '#facebook',
      color: 'hover:text-blue-500',
      disabled: true,
    },
    {
      name: 'Twitter',
      icon: Twitter,
      href: '#twitter',
      color: 'hover:text-blue-400',
      disabled: true,
    },
    {
      name: 'Instagram',
      icon: Instagram,
      href: '#instagram',
      color: 'hover:text-pink-500',
      disabled: true,
    },
    {
      name: 'YouTube',
      icon: Youtube,
      href: '#youtube',
      color: 'hover:text-red-500',
      disabled: true,
    },
  ];

  const trustBadges = [
    {
      icon: Shield,
      text: t('footer.sslSecured'),
      description: t('footer.bankLevelEncryption'),
    },
    {
      icon: Award,
      text: t('footer.licensed'),
      description: t('footer.fullyRegulatedPlatform'),
    },
    {
      icon: Clock,
      text: t('footer.support24_7'),
      description: t('footer.roundTheClockAssistance'),
    },
    {
      icon: CreditCard,
      text: t('footer.securePayments'),
      description: t('footer.multiplePaymentOptions'),
    },
  ];

  return (
    <footer
      className={`${
        isDark
          ? 'bg-gradient-to-b from-gray-900 to-black border-t border-gray-800'
          : 'bg-gradient-to-b from-gray-50 to-white border-t border-gray-200'
      }`}
    >
      {/* Main Footer Content */}
      <div className='max-w-7xl mx-auto px-4 lg:px-8 py-16'>
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-8'>
          {/* Company Info - Spans 2 columns on large screens */}
          <div className='lg:col-span-2'>
            <div className='flex items-center space-x-2 mb-6'>
              <div className='w-10 h-10 bg-gradient-to-r from-orange-500 to-red-500 rounded-lg flex items-center justify-center'>
                <Gift className='w-6 h-6 text-white' />
              </div>
              <span
                className={`font-bold text-xl ${isDark ? 'text-white' : 'text-gray-900'}`}
              >
                {t('common.appName')}
              </span>
            </div>

            <p
              className={`text-sm mb-6 leading-relaxed ${
                isDark ? 'text-gray-400' : 'text-gray-600'
              }`}
            >
              {t('footer.companyDescription')}
            </p>

            {/* Contact Info */}
            <div className='space-y-3 mb-6'>
              <div
                className={`flex items-center space-x-3 text-sm ${
                  isDark ? 'text-gray-400' : 'text-gray-600'
                }`}
              >
                <Phone className='w-4 h-4' />
                <a
                  href='tel:+237658527973'
                  className='hover:text-orange-400 transition-colors'
                >
                  +237 658 527 973
                </a>
              </div>
              <div
                className={`flex items-center space-x-3 text-sm ${
                  isDark ? 'text-gray-400' : 'text-gray-600'
                }`}
              >
                <Mail className='w-4 h-4' />
                <a
                  href='mailto:frckbrice@gmail.com'
                  className='hover:text-orange-400 transition-colors'
                >
                  frckbrice@gmail.com
                </a>
              </div>
              <div
                className={`flex items-center space-x-3 text-sm ${
                  isDark ? 'text-gray-400' : 'text-gray-600'
                }`}
              >
                <MapPin className='w-4 h-4' />
                <span>Yaoundé, Cameroon</span>
              </div>
            </div>

            {/* Social Links */}
            <div className='flex space-x-4'>
              {socialLinks.map(social =>
                social.disabled ? (
                  <div
                    key={social.name}
                    className={`w-10 h-10 rounded-full flex items-center justify-center opacity-50 cursor-default ${
                      isDark
                        ? 'bg-gray-800 text-gray-500'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                    aria-label={`${social.name} (Coming Soon)`}
                  >
                    <social.icon className='w-4 h-4' />
                  </div>
                ) : (
                  <a
                    key={social.name}
                    href={social.href}
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 ${
                      isDark
                        ? 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    } ${social.color}`}
                    aria-label={social.name}
                  >
                    <social.icon className='w-4 h-4' />
                  </a>
                )
              )}
            </div>
          </div>

          {/* Categories */}
          <div>
            <h3
              className={`font-semibold text-sm uppercase tracking-wider mb-4 ${
                isDark ? 'text-white' : 'text-gray-900'
              }`}
            >
              Prize Categories
            </h3>
            <ul className='space-y-3'>
              {footerLinks.categories.map(link => (
                <li key={link.name}>
                  {link.disabled ? (
                    <span
                      className={`text-sm  cursor-default ${
                        isDark ? 'text-gray-500' : 'text-gray-500'
                      }`}
                    >
                      {link.name}
                    </span>
                  ) : (
                    <Link
                      href={link.href}
                      className={`text-sm transition-colors duration-200 ${
                        isDark
                          ? 'text-gray-400 hover:text-orange-400'
                          : 'text-gray-600 hover:text-orange-600'
                      }`}
                    >
                      {link.name}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3
              className={`font-semibold text-sm uppercase tracking-wider mb-4 ${
                isDark ? 'text-white' : 'text-gray-900'
              }`}
            >
              Support
            </h3>
            <ul className='space-y-3'>
              {footerLinks.support.map(link => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className={`text-sm transition-colors duration-200 ${
                      isDark
                        ? 'text-gray-400 hover:text-orange-400'
                        : 'text-gray-600 hover:text-orange-600'
                    }`}
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3
              className={`font-semibold text-sm uppercase tracking-wider mb-4 ${
                isDark ? 'text-white' : 'text-gray-900'
              }`}
            >
              Company
            </h3>
            <ul className='space-y-3'>
              {footerLinks.company.map(link => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className={`text-sm transition-colors duration-200 ${
                      isDark
                        ? 'text-gray-400 hover:text-orange-400'
                        : 'text-gray-600 hover:text-orange-600'
                    }`}
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3
              className={`font-semibold text-sm uppercase tracking-wider mb-4 ${
                isDark ? 'text-white' : 'text-gray-900'
              }`}
            >
              Legal
            </h3>
            <ul className='space-y-3'>
              {footerLinks.legal.map(link => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className={`text-sm transition-colors duration-200 flex items-center gap-1 ${
                      isDark
                        ? 'text-gray-400 hover:text-orange-400'
                        : 'text-gray-600 hover:text-orange-600'
                    }`}
                  >
                    {link.name}
                    {(link.name === 'Terms of Service' ||
                      link.name === 'Privacy Policy') && (
                      <ExternalLink className='w-3 h-3' />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Trust Badges - Mobile Optimized to prevent overflow */}
        <div
          className={`mt-8 sm:mt-12 pt-6 sm:pt-8 border-t ${
            isDark ? 'border-gray-800' : 'border-gray-200'
          }`}
        >
          <div className='grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3 md:gap-4 lg:gap-6'>
            {trustBadges.map((badge, index) => (
              <div key={index} className='text-center group px-1 sm:px-2'>
                <div
                  className={`w-9 h-9 sm:w-10 sm:h-10 md:w-12 md:h-12 mx-auto mb-1.5 sm:mb-2 md:mb-3 rounded-full flex items-center justify-center transition-all duration-200 ${
                    isDark
                      ? 'bg-gray-800 text-orange-400 group-hover:bg-gray-700'
                      : 'bg-gray-100 text-orange-600 group-hover:bg-gray-50'
                  }`}
                >
                  <badge.icon className='w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6' />
                </div>
                <h4
                  className={`font-semibold text-[10px] sm:text-xs md:text-sm mb-0.5 sm:mb-1 leading-tight break-words ${
                    isDark ? 'text-white' : 'text-gray-900'
                  }`}
                >
                  {badge.text}
                </h4>
                <p
                  className={`text-[9px] sm:text-[10px] md:text-xs leading-tight break-words ${
                    isDark ? 'text-gray-400' : 'text-gray-600'
                  }`}
                >
                  {badge.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Newsletter Signup */}
        <div
          className={`mt-12 pt-8 border-t ${
            isDark ? 'border-gray-800' : 'border-gray-200'
          }`}
        >
          <div className='max-w-md mx-auto text-center'>
            <h3
              className={`font-semibold text-lg mb-2 ${
                isDark ? 'text-white' : 'text-gray-900'
              }`}
            >
              {t('footer.stayUpdated')}
            </h3>
            <p
              className={`text-sm mb-4 ${
                isDark ? 'text-gray-400' : 'text-gray-600'
              }`}
            >
              {t('footer.newsletterDescription')}
            </p>

            <form onSubmit={handleNewsletterSubmit} className='space-y-3'>
              <div className='flex gap-2'>
                <input
                  type='email'
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder={t('footer.enterEmail')}
                  disabled={isLoading}
                  className={`flex-1 px-4 py-2 rounded-lg text-sm transition-colors duration-200 ${
                    isDark
                      ? 'bg-gray-800 border border-gray-700 text-white placeholder-gray-400 focus:border-orange-500'
                      : 'bg-white border border-gray-300 text-gray-900 placeholder-gray-500 focus:border-orange-500'
                  } focus:outline-none focus:ring-2 focus:ring-orange-500/20 ${
                    status === 'error'
                      ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                      : ''
                  } ${
                    status === 'success'
                      ? 'border-green-500 focus:border-green-500 focus:ring-green-500/20'
                      : ''
                  }`}
                />
                <button
                  type='submit'
                  disabled={isLoading || !email}
                  className='px-6 py-2 bg-gradient-to-r from-orange-500 to-red-500 text-white text-sm font-semibold rounded-lg hover:from-orange-600 hover:to-red-600 transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center gap-2'
                >
                  {isLoading ? (
                    <>
                      <Loader2 className='w-4 h-4 animate-spin' />
                      <span>Subscribing...</span>
                    </>
                  ) : (
                    <>
                      <Mail className='w-4 h-4' />
                      {t('footer.subscribe')}
                    </>
                  )}
                </button>
              </div>

              {/* Status Message */}
              {message && (
                <div
                  className={`flex items-center gap-2 p-3 rounded-lg text-sm font-medium ${
                    status === 'success'
                      ? 'bg-green-100 text-green-800 border border-green-200'
                      : status === 'error'
                        ? 'bg-red-100 text-red-800 border border-red-200'
                        : 'bg-blue-100 text-blue-800 border border-blue-200'
                  }`}
                >
                  {status === 'success' ? (
                    <CheckCircle className='w-4 h-4 flex-shrink-0' />
                  ) : status === 'error' ? (
                    <Mail className='w-4 h-4 flex-shrink-0' />
                  ) : (
                    <Loader2 className='w-4 h-4 flex-shrink-0 animate-spin' />
                  )}
                  <span>{message}</span>
                </div>
              )}
            </form>

            {/* Privacy Notice */}
            <p
              className={`text-xs mt-3 ${
                isDark ? 'text-gray-500' : 'text-gray-500'
              }`}
            >
              We respect your privacy. Unsubscribe at any time.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Bar - Mobile Optimized */}
      <div
        className={`border-t px-3 sm:px-4 lg:px-8 py-4 sm:py-6 ${
          isDark
            ? 'border-gray-800 bg-black/50'
            : 'border-gray-200 bg-gray-50/50'
        }`}
      >
        <div className='max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-3 sm:gap-4 md:gap-0'>
          <div
            className={`text-xs sm:text-sm text-center md:text-left ${isDark ? 'text-gray-400' : 'text-gray-600'}`}
          >
            © {currentYear} {t('common.appName')}.{' '}
            <span className='hidden sm:inline'>
              {t('footer.allRightsReserved')} | {t('footer.licensedPlatform')}
            </span>
            <span className='sm:hidden block mt-1'>
              {t('footer.allRightsReserved')}
            </span>
          </div>

          <div className='flex flex-col sm:flex-row items-center gap-3 sm:gap-6'>
            <div
              className={`text-xs ${
                isDark ? 'text-gray-500' : 'text-gray-500'
              }`}
            >
              {t('footer.playResponsibly')}
            </div>
            <div className='flex items-center gap-2 sm:gap-3 md:gap-4'>
              <img
                src='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iMzAiIHZpZXdCb3g9IjAgMCA2MCAzMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8cmVjdCB3aWR0aD0iNjAiIGhlaWdodD0iMzAiIHJ4PSI0IiBmaWxsPSIjMTEyNTM3Ii8+CiAgPHRleHQgeD0iMzAiIHk9IjIwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjRkZGIiBmb250LXNpemU9IjEwIiBmb250LWZhbWlseT0iQXJpYWwiPkxJQ0VOU0VEPC90ZXh0Pgo8L3N2Zz4='
                alt={t('footer.gamingLicense')}
                className='h-5 sm:h-6 opacity-60 hover:opacity-80 transition-opacity'
              />
              <img
                src='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iMzAiIHZpZXdCb3g9IjAgMCA2MCAzMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8cmVjdCB3aWR0aD0iNjAiIGhlaWdodD0iMzAiIHJ4PSI0IiBmaWxsPSIjMTU5NzU3Ii8+CiAgPHRleHQgeD0iMzAiIHk9IjIwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjRkZGIiBmb250LXNpemU9IjEwIiBmb250LWZhbWlseT0iQXJpYWwiPlNTTDwvdGV4dD4KPC9zdmc+'
                alt={t('footer.sslCertificate')}
                className='h-5 sm:h-6 opacity-60 hover:opacity-80 transition-opacity'
              />
              <img
                src='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iMzAiIHZpZXdCb3g9IjAgMCA2MCAzMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8cmVjdCB3aWR0aD0iNjAiIGhlaWdodD0iMzAiIHJ4PSI0IiBmaWxsPSIjMjU2M0VCIi8+CiAgPHRleHQgeD0iMzAiIHk9IjIwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjRkZGIiBmb250LXNpemU9IjEwIiBmb250LWZhbWlseT0iQXJpYWwiPlBDSTwvdGV4dD4KPC9zdmc+'
                alt={t('footer.pciCompliance')}
                className='h-5 sm:h-6 opacity-60 hover:opacity-80 transition-opacity'
              />
            </div>
          </div>
        </div>
      </div>

      {/* Responsible Gaming Banner */}
      {/* <div
        className={`text-center py-3 text-xs border-t ${
          isDark
            ? 'text-gray-500 bg-black/30 border-gray-900'
            : 'text-gray-500 bg-gray-100/50 border-gray-300'
        }`}
      >
        <div className='max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-center gap-2'>
          <span>{t('footer.gamblingWarning')}</span>
          <div className='flex items-center gap-4'>
            <a
              href='#responsible-gaming'
              className='underline hover:text-orange-500 transition-colors'
            >
              {t('footer.getHelp')}
            </a>
            <span>|</span>
            <a
              href='#gamcare'
              className='hover:text-orange-500 transition-colors'
            >
              GamCare.org.uk
            </a>
            <span>|</span>
            <a
              href='#gamblers-anonymous'
              className='hover:text-orange-500 transition-colors'
            >
              Gamblers Anonymous
            </a>
          </div>
        </div>
      </div> */}
    </footer>
  );
};

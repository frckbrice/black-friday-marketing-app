'use client';

import { Footer } from '@/components/globals';
import { DesktopHeader } from '@/components/home/components/DesktopHeader';
import { MobileNavigation } from '@/components/home/components/MobileNavigation';
import {
  AlertCircle,
  CheckCircle,
  Clock,
  FileText,
  Mail,
  Mail as MailIcon,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  User,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { logger } from '@/lib/utils/logger';

interface ContactPageClientProps {
  locale: string;
}

interface SupportCategory {
  id: string;
  value: string;
  label: {
    en: string;
    fr: string;
  };
  description: {
    en: string;
    fr: string;
  };
  isActive: boolean;
  sortOrder: number;
}

export function ContactPageClient({ locale }: ContactPageClientProps) {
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

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
    category: 'general',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<
    'idle' | 'success' | 'error'
  >('idle');
  const [submitMessage, setSubmitMessage] = useState('');
  const [supportCategories, setSupportCategories] = useState<SupportCategory[]>(
    []
  );
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  // Fetch support categories from database using existing Firestore pattern
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setCategoriesLoading(true);

        // Import dynamically to avoid SSR issues
        const { collection, query, where, orderBy, getDocs } = await import(
          'firebase/firestore'
        );
        const { db } = await import('@/lib/firebase/config');

        const categoriesRef = collection(db, 'supportCategories');
        const q = query(
          categoriesRef,
          where('isActive', '==', true),
          orderBy('sortOrder')
        );
        const snapshot = await getDocs(q);

        if (!snapshot.empty) {
          const categories = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          })) as SupportCategory[];
          setSupportCategories(categories);
        } else {
          // Use default fallback categories if none exist in DB
          setSupportCategories([
            {
              id: '1',
              value: 'general',
              label: { en: 'General Inquiry', fr: 'Demande générale' },
              description: {
                en: 'General questions',
                fr: 'Questions générales',
              },
              isActive: true,
              sortOrder: 1,
            },
            {
              id: '2',
              value: 'technical',
              label: { en: 'Technical Support', fr: 'Support technique' },
              description: {
                en: 'Technical issues',
                fr: 'Problèmes techniques',
              },
              isActive: true,
              sortOrder: 2,
            },
            {
              id: '3',
              value: 'billing',
              label: {
                en: 'Billing & Payments',
                fr: 'Facturation et paiements',
              },
              description: {
                en: 'Payment questions',
                fr: 'Questions sur les paiements',
              },
              isActive: true,
              sortOrder: 3,
            },
            {
              id: '4',
              value: 'account',
              label: { en: 'Account Issues', fr: 'Problèmes de compte' },
              description: { en: 'Account access', fr: 'Accès au compte' },
              isActive: true,
              sortOrder: 4,
            },
            {
              id: '5',
              value: 'prizes',
              label: { en: 'Prizes & Rewards', fr: 'Prix et récompenses' },
              description: {
                en: 'Prize questions',
                fr: 'Questions sur les prix',
              },
              isActive: true,
              sortOrder: 5,
            },
            {
              id: '6',
              value: 'other',
              label: { en: 'Other', fr: 'Autre' },
              description: { en: 'Other questions', fr: 'Autres questions' },
              isActive: true,
              sortOrder: 6,
            },
          ]);
        }
      } catch (error) {
        logger.error('Error fetching support categories:', error);
        // Set default fallback categories if fetch fails
        setSupportCategories([
          {
            id: '1',
            value: 'general',
            label: { en: 'General Inquiry', fr: 'Demande générale' },
            description: { en: 'General questions', fr: 'Questions générales' },
            isActive: true,
            sortOrder: 1,
          },
          {
            id: '2',
            value: 'technical',
            label: { en: 'Technical Support', fr: 'Support technique' },
            description: { en: 'Technical issues', fr: 'Problèmes techniques' },
            isActive: true,
            sortOrder: 2,
          },
          {
            id: '3',
            value: 'other',
            label: { en: 'Other', fr: 'Autre' },
            description: { en: 'Other questions', fr: 'Autres questions' },
            isActive: true,
            sortOrder: 3,
          },
        ]);
      } finally {
        setCategoriesLoading(false);
      }
    };

    if (mounted) {
      fetchCategories();
    }
  }, [mounted]);

  const contactInfo = [
    {
      icon: Phone,
      title: t('contact.info.phone.title'),
      details: '+237 658 527 973',
      description: t('contact.info.phone.description'),
      color: 'text-blue-500',
      link: 'tel:+237658527973',
    },
    {
      icon: Mail,
      title: t('contact.info.email.title'),
      details: 'frckbrice@gmail.com',
      description: t('contact.info.email.description'),
      color: 'text-green-500',
      link: 'mailto:frckbrice@gmail.com',
    },
    {
      icon: MapPin,
      title: t('contact.info.address.title'),
      details: t('contact.info.address.details'),
      description: t('contact.info.address.description'),
      color: 'text-red-500',
    },
    {
      icon: Clock,
      title: t('contact.info.hours.title'),
      details: t('contact.info.hours.details'),
      description: t('contact.info.hours.description'),
      color: 'text-purple-500',
    },
  ];

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus('idle');
    setSubmitMessage('');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        setSubmitStatus('success');
        setSubmitMessage(t('contact.form.successMessage'));
        setFormData({
          name: '',
          email: '',
          subject: '',
          message: '',
          category: 'general',
        });
      } else {
        setSubmitStatus('error');
        setSubmitMessage(data.error || t('contact.form.errorMessage'));
      }
    } catch (error) {
      setSubmitStatus('error');
      setSubmitMessage(t('contact.form.errorMessage'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!mounted) {
    return null;
  }

  return (
    <div className={`min-h-screen ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Header */}
      <DesktopHeader />

      {/* Mobile Navigation */}
      <MobileNavigation
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
      />

      <div className='pt-16 sm:pt-20'>
        {/* Hero Section */}
        <section
          className={`py-12 sm:py-16 lg:py-20 ${isDark ? 'bg-gradient-to-br from-gray-900 via-black to-gray-900' : 'bg-gradient-to-br from-orange-50 via-white to-red-50'}`}
        >
          <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
            <div className='text-center'>
              <h1
                className={`text-4xl md:text-6xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}
              >
                {t('contact.hero.title')}
              </h1>
              <p
                className={`text-xl md:text-2xl mb-8 max-w-3xl mx-auto ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
              >
                {t('contact.hero.subtitle')}
              </p>
            </div>
          </div>
        </section>

        {/* Contact Info Section */}
        <section className='py-16'>
          <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
            <div className='text-center mb-12'>
              <h2
                className={`text-3xl md:text-4xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}
              >
                {t('contact.info.title')}
              </h2>
              <p
                className={`text-lg max-w-3xl mx-auto ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
              >
                {t('contact.info.subtitle')}
              </p>
            </div>

            <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6'>
              {contactInfo.map((info, index) => (
                <div
                  key={index}
                  className={`p-6 rounded-xl text-center ${isDark ? 'bg-gray-800' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'} ${info.link ? 'hover:shadow-lg transition-shadow duration-200' : ''}`}
                >
                  <div
                    className={`w-16 h-16 mx-auto mb-4 rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-100'} flex items-center justify-center`}
                  >
                    <info.icon className={`w-8 h-8 ${info.color}`} />
                  </div>
                  <h3
                    className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}
                  >
                    {info.title}
                  </h3>
                  {info.link ? (
                    <a
                      href={info.link}
                      className={`text-sm font-medium mb-2 block hover:text-orange-500 transition-colors ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
                    >
                      {info.details}
                    </a>
                  ) : (
                    <p
                      className={`text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
                    >
                      {info.details}
                    </p>
                  )}
                  <p
                    className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                  >
                    {info.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Contact Form Section */}
        <section className={`py-16 ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
          <div className='max-w-4xl mx-auto px-4 sm:px-6 lg:px-8'>
            <div className='text-center mb-12'>
              <h2
                className={`text-3xl md:text-4xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}
              >
                {t('contact.form.title')}
              </h2>
              <p
                className={`text-lg max-w-3xl mx-auto ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
              >
                {t('contact.form.subtitle')}
              </p>
            </div>

            <div
              className={`p-8 rounded-2xl ${isDark ? 'bg-gray-700' : 'bg-gray-50'} border ${isDark ? 'border-gray-600' : 'border-gray-200'}`}
            >
              <form onSubmit={handleSubmit} className='space-y-6'>
                <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
                  <div>
                    <label
                      htmlFor='name'
                      className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}
                    >
                      {t('contact.form.name')} *
                    </label>
                    <div className='relative'>
                      <User
                        className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                      />
                      <input
                        type='text'
                        id='name'
                        name='name'
                        value={formData.name}
                        onChange={handleInputChange}
                        required
                        className={`w-full pl-10 pr-4 py-3 rounded-lg border ${isDark ? 'bg-gray-800 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'} focus:outline-none focus:ring-2 focus:ring-orange-500`}
                        placeholder={t('contact.form.namePlaceholder')}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor='email'
                      className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}
                    >
                      {t('contact.form.email')} *
                    </label>
                    <div className='relative'>
                      <MailIcon
                        className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                      />
                      <input
                        type='email'
                        id='email'
                        name='email'
                        value={formData.email}
                        onChange={handleInputChange}
                        required
                        className={`w-full pl-10 pr-4 py-3 rounded-lg border ${isDark ? 'bg-gray-800 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'} focus:outline-none focus:ring-2 focus:ring-orange-500`}
                        placeholder={t('contact.form.emailPlaceholder')}
                      />
                    </div>
                  </div>
                </div>

                <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
                  <div>
                    <label
                      htmlFor='category'
                      className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}
                    >
                      {t('contact.form.category')} *
                    </label>
                    <select
                      id='category'
                      name='category'
                      value={formData.category}
                      onChange={handleInputChange}
                      disabled={categoriesLoading}
                      className={`w-full px-4 py-3 rounded-lg border ${isDark ? 'bg-gray-800 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'} focus:outline-none focus:ring-2 focus:ring-orange-500 ${categoriesLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      {categoriesLoading ? (
                        <option value=''>Loading categories...</option>
                      ) : (
                        supportCategories.map(category => (
                          <option key={category.value} value={category.value}>
                            {locale === 'fr'
                              ? category.label.fr
                              : category.label.en}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor='subject'
                      className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}
                    >
                      {t('contact.form.subject')} *
                    </label>
                    <div className='relative'>
                      <FileText
                        className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                      />
                      <input
                        type='text'
                        id='subject'
                        name='subject'
                        value={formData.subject}
                        onChange={handleInputChange}
                        required
                        className={`w-full pl-10 pr-4 py-3 rounded-lg border ${isDark ? 'bg-gray-800 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'} focus:outline-none focus:ring-2 focus:ring-orange-500`}
                        placeholder={t('contact.form.subjectPlaceholder')}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor='message'
                    className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}
                  >
                    {t('contact.form.message')} *
                  </label>
                  <div className='relative'>
                    <MessageCircle
                      className={`absolute left-3 top-4 w-5 h-5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                    />
                    <textarea
                      id='message'
                      name='message'
                      value={formData.message}
                      onChange={handleInputChange}
                      required
                      rows={6}
                      className={`w-full pl-10 pr-4 py-3 rounded-lg border ${isDark ? 'bg-gray-800 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'} focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none`}
                      placeholder={t('contact.form.messagePlaceholder')}
                    />
                  </div>
                </div>

                {/* Submit Status */}
                {submitMessage && (
                  <div
                    className={`flex items-center gap-2 p-4 rounded-lg ${
                      submitStatus === 'success'
                        ? 'bg-green-100 text-green-800 border border-green-200'
                        : 'bg-red-100 text-red-800 border border-red-200'
                    }`}
                  >
                    {submitStatus === 'success' ? (
                      <CheckCircle className='w-5 h-5 flex-shrink-0' />
                    ) : (
                      <AlertCircle className='w-5 h-5 flex-shrink-0' />
                    )}
                    <span className='text-sm font-medium'>{submitMessage}</span>
                  </div>
                )}

                <div className='flex justify-center'>
                  <button
                    type='submit'
                    disabled={isSubmitting}
                    className={`px-8 py-3 rounded-lg font-semibold transition-all duration-200 flex items-center gap-2 ${
                      isSubmitting
                        ? 'bg-gray-400 text-gray-600 cursor-not-allowed'
                        : isDark
                          ? 'bg-orange-500 text-white hover:bg-orange-600'
                          : 'bg-orange-600 text-white hover:bg-orange-700'
                    }`}
                  >
                    {isSubmitting ? (
                      <>
                        <div className='w-5 h-5 border-2 border-gray-600 border-t-transparent rounded-full animate-spin'></div>
                        {t('contact.form.submitting')}
                      </>
                    ) : (
                      <>
                        <Send className='w-5 h-5' />
                        {t('contact.form.submit')}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>

        {/* Alternative Contact Methods */}
        <section className='py-16'>
          <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
            <div className='text-center mb-12'>
              <h2
                className={`text-3xl md:text-4xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}
              >
                {t('contact.alternative.title')}
              </h2>
              <p
                className={`text-lg max-w-3xl mx-auto ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
              >
                {t('contact.alternative.subtitle')}
              </p>
            </div>

            <div className='grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto'>
              <div
                className={`p-6 rounded-xl text-center ${isDark ? 'bg-gray-800' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}
              >
                <div
                  className={`w-16 h-16 mx-auto mb-4 rounded-full ${isDark ? 'bg-blue-500/20' : 'bg-blue-100'} flex items-center justify-center`}
                >
                  <Phone className='w-8 h-8 text-blue-500' />
                </div>
                <h3
                  className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}
                >
                  {t('contact.alternative.phone.title')}
                </h3>
                <p
                  className={`text-sm mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
                >
                  {t('contact.alternative.phone.description')}
                </p>
                <p
                  className={`text-base font-semibold mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}
                >
                  +237 658 527 973
                </p>
                <a
                  href='tel:+237658527973'
                  className={`inline-block px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${isDark ? 'bg-blue-500 text-white hover:bg-blue-600' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
                >
                  {t('contact.alternative.phone.action')}
                </a>
              </div>

              <div
                className={`p-6 rounded-xl text-center ${isDark ? 'bg-gray-800' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}
              >
                <div
                  className={`w-16 h-16 mx-auto mb-4 rounded-full ${isDark ? 'bg-purple-500/20' : 'bg-purple-100'} flex items-center justify-center`}
                >
                  <Mail className='w-8 h-8 text-purple-500' />
                </div>
                <h3
                  className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}
                >
                  {t('contact.alternative.support.title')}
                </h3>
                <p
                  className={`text-sm mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
                >
                  {t('contact.alternative.support.description')}
                </p>
                <p
                  className={`text-base font-semibold mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}
                >
                  frckbrice@gmail.com
                </p>
                <a
                  href='mailto:frckbrice@gmail.com'
                  className={`inline-block px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${isDark ? 'bg-purple-500 text-white hover:bg-purple-600' : 'bg-purple-600 text-white hover:bg-purple-700'}`}
                >
                  {t('contact.alternative.support.action')}
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section
          className={`py-12 sm:py-16 lg:py-20 ${isDark ? 'bg-gradient-to-r from-gray-900 to-black' : 'bg-gradient-to-r from-orange-600 to-red-600'}`}
        >
          <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center'>
            <h2
              className={`text-3xl md:text-4xl font-bold mb-6 ${isDark ? 'text-white' : 'text-white'}`}
            >
              {t('contact.cta.title')}
            </h2>
            <p
              className={`text-xl mb-8 max-w-3xl mx-auto ${isDark ? 'text-gray-300' : 'text-orange-100'}`}
            >
              {t('contact.cta.subtitle')}
            </p>
            <div className='flex flex-col sm:flex-row gap-4 justify-center'>
              <button
                className={`px-8 py-3 rounded-lg font-semibold transition-all duration-200 ${isDark ? 'bg-white text-gray-900 hover:bg-gray-100' : 'bg-white text-orange-600 hover:bg-orange-50'}`}
                onClick={() => {
                  router.push('/games');
                }}
              >
                {t('contact.cta.startPlaying')}
              </button>
              <button
                className={`px-8 py-3 rounded-lg font-semibold border-2 transition-all duration-200 ${isDark ? 'border-white text-white hover:bg-white hover:text-gray-900' : 'border-white text-white hover:bg-orange-700'}`}
              >
                {t('contact.cta.learnMore')}
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Footer */}
      <Footer isDark={isDark} />
    </div>
  );
}

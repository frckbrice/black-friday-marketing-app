'use client';

import { useTheme } from 'next-themes';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import {
  Search,
  MessageCircle,
  Phone,
  Mail,
  Clock,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  BookOpen,
  Shield,
  CreditCard,
  Gamepad2,
  Award,
  Users,
  Settings,
  FileText,
  ExternalLink,
} from 'lucide-react';

interface HelpCenterPageClientProps {
  locale: string;
}

export function HelpCenterPageClient({ locale }: HelpCenterPageClientProps) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const isDark = theme === 'dark';
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const categories = [
    {
      icon: Gamepad2,
      title: t('help.categories.gettingStarted.title'),
      description: t('help.categories.gettingStarted.description'),
      articles: 12,
      color: 'bg-blue-500',
    },
    {
      icon: CreditCard,
      title: t('help.categories.payments.title'),
      description: t('help.categories.payments.description'),
      articles: 8,
      color: 'bg-green-500',
    },
    {
      icon: Award,
      title: t('help.categories.prizes.title'),
      description: t('help.categories.prizes.description'),
      articles: 6,
      color: 'bg-yellow-500',
    },
    {
      icon: Shield,
      title: t('help.categories.security.title'),
      description: t('help.categories.security.description'),
      articles: 10,
      color: 'bg-red-500',
    },
    {
      icon: Users,
      title: t('help.categories.account.title'),
      description: t('help.categories.account.description'),
      articles: 15,
      color: 'bg-purple-500',
    },
    {
      icon: Settings,
      title: t('help.categories.technical.title'),
      description: t('help.categories.technical.description'),
      articles: 9,
      color: 'bg-indigo-500',
    },
  ];

  const faqs = [
    {
      question: t('help.faq.howToPlay.question'),
      answer: t('help.faq.howToPlay.answer'),
    },
    {
      question: t('help.faq.paymentMethods.question'),
      answer: t('help.faq.paymentMethods.answer'),
    },
    {
      question: t('help.faq.prizeClaim.question'),
      answer: t('help.faq.prizeClaim.answer'),
    },
    {
      question: t('help.faq.accountSecurity.question'),
      answer: t('help.faq.accountSecurity.answer'),
    },
    {
      question: t('help.faq.gameRules.question'),
      answer: t('help.faq.gameRules.answer'),
    },
    {
      question: t('help.faq.technicalIssues.question'),
      answer: t('help.faq.technicalIssues.answer'),
    },
  ];

  const popularArticles = [
    {
      title: t('help.popular.howToRegister.title'),
      description: t('help.popular.howToRegister.description'),
      category: t('help.categories.gettingStarted.title'),
      readTime: '3 min',
    },
    {
      title: t('help.popular.paymentMethods.title'),
      description: t('help.popular.paymentMethods.description'),
      category: t('help.categories.payments.title'),
      readTime: '5 min',
    },
    {
      title: t('help.popular.claimingPrizes.title'),
      description: t('help.popular.claimingPrizes.description'),
      category: t('help.categories.prizes.title'),
      readTime: '4 min',
    },
    {
      title: t('help.popular.accountSecurity.title'),
      description: t('help.popular.accountSecurity.description'),
      category: t('help.categories.security.title'),
      readTime: '6 min',
    },
  ];

  const contactMethods = [
    {
      icon: MessageCircle,
      title: t('help.contact.liveChat.title'),
      description: t('help.contact.liveChat.description'),
      availability: t('help.contact.liveChat.availability'),
      action: t('help.contact.liveChat.action'),
      color: 'text-green-500',
    },
    {
      icon: Phone,
      title: t('help.contact.phone.title'),
      description: t('help.contact.phone.description'),
      availability: t('help.contact.phone.availability'),
      action: t('help.contact.phone.action'),
      color: 'text-blue-500',
    },
    {
      icon: Mail,
      title: t('help.contact.email.title'),
      description: t('help.contact.email.description'),
      availability: t('help.contact.email.availability'),
      action: t('help.contact.email.action'),
      color: 'text-purple-500',
    },
  ];

  const toggleFaq = (index: number) => {
    setExpandedFaq(expandedFaq === index ? null : index);
  };

  return (
    <div className={`min-h-screen ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Hero Section */}
      <section
        className={`py-20 ${isDark ? 'bg-gradient-to-br from-gray-900 via-black to-gray-900' : 'bg-gradient-to-br from-orange-50 via-white to-red-50'}`}
      >
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
          <div className='text-center'>
            <h1
              className={`text-4xl md:text-6xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}
            >
              {t('help.hero.title')}
            </h1>
            <p
              className={`text-xl md:text-2xl mb-8 max-w-3xl mx-auto ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
            >
              {t('help.hero.subtitle')}
            </p>

            {/* Search Bar */}
            <div className='max-w-2xl mx-auto relative'>
              <div className='relative'>
                <Search
                  className={`absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                />
                <input
                  type='text'
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder={t('help.search.placeholder')}
                  className={`w-full pl-12 pr-4 py-4 rounded-lg text-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'} border focus:outline-none focus:ring-2 focus:ring-orange-500`}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className='py-16'>
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
          <div className='text-center mb-12'>
            <h2
              className={`text-3xl md:text-4xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}
            >
              {t('help.categories.title')}
            </h2>
            <p
              className={`text-lg max-w-3xl mx-auto ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
            >
              {t('help.categories.subtitle')}
            </p>
          </div>

          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
            {categories.map((category, index) => (
              <div
                key={index}
                className={`p-6 rounded-xl transition-all duration-200 hover:shadow-lg cursor-pointer ${isDark ? 'bg-gray-800 hover:bg-gray-700' : 'bg-white hover:bg-gray-50'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}
              >
                <div className='flex items-center mb-4'>
                  <div
                    className={`w-12 h-12 rounded-lg ${category.color} flex items-center justify-center mr-4`}
                  >
                    <category.icon className='w-6 h-6 text-white' />
                  </div>
                  <div>
                    <h3
                      className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}
                    >
                      {category.title}
                    </h3>
                    <p
                      className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                    >
                      {category.articles} articles
                    </p>
                  </div>
                </div>
                <p
                  className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
                >
                  {category.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Articles */}
      <section className={`py-16 ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
          <div className='text-center mb-12'>
            <h2
              className={`text-3xl md:text-4xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}
            >
              {t('help.popular.title')}
            </h2>
            <p
              className={`text-lg max-w-3xl mx-auto ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
            >
              {t('help.popular.subtitle')}
            </p>
          </div>

          <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
            {popularArticles.map((article, index) => (
              <div
                key={index}
                className={`p-6 rounded-xl transition-all duration-200 hover:shadow-lg cursor-pointer ${isDark ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-50 hover:bg-gray-100'} border ${isDark ? 'border-gray-600' : 'border-gray-200'}`}
              >
                <div className='flex items-start justify-between mb-3'>
                  <div className='flex-1'>
                    <h3
                      className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}
                    >
                      {article.title}
                    </h3>
                    <p
                      className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
                    >
                      {article.description}
                    </p>
                  </div>
                  <ExternalLink
                    className={`w-5 h-5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                  />
                </div>
                <div className='flex items-center justify-between'>
                  <span
                    className={`text-xs px-2 py-1 rounded-full ${isDark ? 'bg-gray-600 text-gray-300' : 'bg-gray-200 text-gray-600'}`}
                  >
                    {article.category}
                  </span>
                  <span
                    className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                  >
                    {article.readTime}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className='py-16'>
        <div className='max-w-4xl mx-auto px-4 sm:px-6 lg:px-8'>
          <div className='text-center mb-12'>
            <h2
              className={`text-3xl md:text-4xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}
            >
              {t('help.faq.title')}
            </h2>
            <p
              className={`text-lg max-w-3xl mx-auto ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
            >
              {t('help.faq.subtitle')}
            </p>
          </div>

          <div className='space-y-4'>
            {faqs.map((faq, index) => (
              <div
                key={index}
                className={`rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
              >
                <button
                  onClick={() => toggleFaq(index)}
                  className={`w-full p-6 text-left flex items-center justify-between transition-colors duration-200 ${isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}`}
                >
                  <h3
                    className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}
                  >
                    {faq.question}
                  </h3>
                  {expandedFaq === index ? (
                    <ChevronUp
                      className={`w-5 h-5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                    />
                  ) : (
                    <ChevronDown
                      className={`w-5 h-5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                    />
                  )}
                </button>
                {expandedFaq === index && (
                  <div
                    className={`px-6 pb-6 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
                  >
                    <p>{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section className={`py-16 ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
          <div className='text-center mb-12'>
            <h2
              className={`text-3xl md:text-4xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}
            >
              {t('help.contact.title')}
            </h2>
            <p
              className={`text-lg max-w-3xl mx-auto ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
            >
              {t('help.contact.subtitle')}
            </p>
          </div>

          <div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
            {contactMethods.map((method, index) => (
              <div
                key={index}
                className={`p-6 rounded-xl text-center ${isDark ? 'bg-gray-700' : 'bg-gray-50'} border ${isDark ? 'border-gray-600' : 'border-gray-200'}`}
              >
                <div
                  className={`w-16 h-16 mx-auto mb-4 rounded-full ${isDark ? 'bg-gray-600' : 'bg-gray-200'} flex items-center justify-center`}
                >
                  <method.icon className={`w-8 h-8 ${method.color}`} />
                </div>
                <h3
                  className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}
                >
                  {method.title}
                </h3>
                <p
                  className={`text-sm mb-3 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
                >
                  {method.description}
                </p>
                <p
                  className={`text-xs mb-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                >
                  {method.availability}
                </p>
                <button
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${isDark ? 'bg-orange-500 text-white hover:bg-orange-600' : 'bg-orange-600 text-white hover:bg-orange-700'}`}
                >
                  {method.action}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section
        className={`py-20 ${isDark ? 'bg-gradient-to-r from-gray-900 to-black' : 'bg-gradient-to-r from-orange-600 to-red-600'}`}
      >
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center'>
          <h2
            className={`text-3xl md:text-4xl font-bold mb-6 ${isDark ? 'text-white' : 'text-white'}`}
          >
            {t('help.cta.title')}
          </h2>
          <p
            className={`text-xl mb-8 max-w-3xl mx-auto ${isDark ? 'text-gray-300' : 'text-orange-100'}`}
          >
            {t('help.cta.subtitle')}
          </p>
          <div className='flex flex-col sm:flex-row gap-4 justify-center'>
            <button
              className={`px-8 py-3 rounded-lg font-semibold transition-all duration-200 ${isDark ? 'bg-white text-gray-900 hover:bg-gray-100' : 'bg-white text-orange-600 hover:bg-orange-50'}`}
            >
              {t('help.cta.contactSupport')}
            </button>
            <button
              className={`px-8 py-3 rounded-lg font-semibold border-2 transition-all duration-200 ${isDark ? 'border-white text-white hover:bg-white hover:text-gray-900' : 'border-white text-white hover:bg-orange-700'}`}
            >
              {t('help.cta.browseArticles')}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

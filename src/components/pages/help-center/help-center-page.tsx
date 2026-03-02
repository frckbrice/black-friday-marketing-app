'use client';

import { ArticleModal } from '@/components/features/help/ArticleModal';
import { Footer } from '@/components/globals';
import { DesktopHeader } from '@/components/home/components/DesktopHeader';
import { MobileNavigation } from '@/components/home/components/MobileNavigation';
import { HELP_ARTICLES_EN } from '@/lib/constants/helpArticles';
import type { HelpArticle } from '@/types/help';
import {
  Award,
  ChevronDown,
  Clock,
  CreditCard,
  ExternalLink,
  Gamepad2,
  Mail,
  MessageCircle,
  Phone,
  Search,
  Settings,
  Shield,
  Users,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface HelpCenterPageClientProps {
  locale: string;
}

export function HelpCenterPageClient({ locale }: HelpCenterPageClientProps) {
  const { theme, setTheme } = useTheme();
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<HelpArticle | null>(
    null
  );
  const [showArticleModal, setShowArticleModal] = useState(false);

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

  // Get article counts by category
  const articlesByCategory = useMemo(() => {
    return HELP_ARTICLES_EN.reduce(
      (acc, article) => {
        if (!acc[article.categoryId]) {
          acc[article.categoryId] = [];
        }
        acc[article.categoryId].push(article);
        return acc;
      },
      {} as Record<string, HelpArticle[]>
    );
  }, []);

  // Get featured/popular articles
  const popularArticles = useMemo(() => {
    return HELP_ARTICLES_EN.filter(article => article.featured);
  }, []);

  // Handle article click
  const handleArticleClick = (article: HelpArticle) => {
    setSelectedArticle(article);
    setShowArticleModal(true);
  };

  // Handle category click - show first article from that category
  const handleCategoryClick = (categoryId: string) => {
    const articles = articlesByCategory[categoryId];
    if (articles && articles.length > 0) {
      handleArticleClick(articles[0]);
    }
  };

  // Get category title from categoryId
  const getCategoryTitle = (categoryId: string) => {
    const categoryMap: Record<string, string> = {
      'getting-started': t('help.categories.gettingStarted.title'),
      payments: t('help.categories.payments.title'),
      prizes: t('help.categories.prizes.title'),
      security: t('help.categories.security.title'),
      account: t('help.categories.account.title'),
      technical: t('help.categories.technical.title'),
    };
    return categoryMap[categoryId] || categoryId;
  };

  if (!mounted) {
    return null;
  }

  const categories = [
    {
      id: 'getting-started',
      icon: Gamepad2,
      title: t('help.categories.gettingStarted.title'),
      description: t('help.categories.gettingStarted.description'),
      articles: articlesByCategory['getting-started']?.length || 0,
      color: 'bg-blue-500',
    },
    {
      id: 'payments',
      icon: CreditCard,
      title: t('help.categories.payments.title'),
      description: t('help.categories.payments.description'),
      articles: articlesByCategory['payments']?.length || 0,
      color: 'bg-green-500',
    },
    {
      id: 'prizes',
      icon: Award,
      title: t('help.categories.prizes.title'),
      description: t('help.categories.prizes.description'),
      articles: articlesByCategory['prizes']?.length || 0,
      color: 'bg-yellow-500',
    },
    {
      id: 'security',
      icon: Shield,
      title: t('help.categories.security.title'),
      description: t('help.categories.security.description'),
      articles: articlesByCategory['security']?.length || 0,
      color: 'bg-red-500',
    },
    {
      id: 'account',
      icon: Users,
      title: t('help.categories.account.title'),
      description: t('help.categories.account.description'),
      articles: articlesByCategory['account']?.length || 0,
      color: 'bg-purple-500',
    },
    {
      id: 'technical',
      icon: Settings,
      title: t('help.categories.technical.title'),
      description: t('help.categories.technical.description'),
      articles: articlesByCategory['technical']?.length || 0,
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

  const contactMethods = [
    {
      icon: Phone,
      title: t('help.contact.phone.title'),
      description: t('help.contact.phone.description'),
      availability: t('help.contact.phone.availability'),
      action: t('help.contact.phone.action'),
      color: 'text-blue-500',
      phoneNumber: '+237 658 527 973',
      isEnabled: true,
    },
    {
      icon: Mail,
      title: t('help.contact.email.title'),
      description: t('help.contact.email.description'),
      availability: t('help.contact.email.availability'),
      action: t('help.contact.email.action'),
      color: 'text-purple-500',
      email: 'frckbrice@gmail.com',
      isEnabled: true,
    },
  ];

  const toggleFaq = (index: number) => {
    setExpandedFaq(expandedFaq === index ? null : index);
  };

  // Filter content based on search query
  const filteredCategories = categories.filter(category => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      category.title.toLowerCase().includes(query) ||
      category.description.toLowerCase().includes(query)
    );
  });

  const filteredFaqs = faqs.filter(faq => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      faq.question.toLowerCase().includes(query) ||
      faq.answer.toLowerCase().includes(query)
    );
  });

  const filteredArticles = popularArticles.filter(article => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    const categoryTitle = getCategoryTitle(article.categoryId);
    return (
      article.title.toLowerCase().includes(query) ||
      article.description.toLowerCase().includes(query) ||
      categoryTitle.toLowerCase().includes(query)
    );
  });

  // Show no results message
  const hasResults =
    filteredCategories.length > 0 ||
    filteredFaqs.length > 0 ||
    filteredArticles.length > 0;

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
        {/* Breadcrumb */}
        <div
          className={`border-b ${isDark ? 'border-gray-800 bg-gray-900/50' : 'border-gray-200 bg-white/50'} backdrop-blur-sm`}
        >
          <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3'>
            <nav className='flex items-center gap-2 text-sm'>
              <button
                onClick={() => router.push('/')}
                className={`transition-colors hover:text-orange-500 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}
              >
                Home
              </button>
              <ChevronDown
                className={`w-4 h-4 -rotate-90 ${isDark ? 'text-gray-600' : 'text-gray-400'}`}
              />
              <span
                className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}
              >
                Help Center
              </span>
            </nav>
          </div>
        </div>

        {/* Hero Section - Enhanced with better spacing and modern design */}
        <section
          className={`py-16 sm:py-24 ${isDark ? 'bg-gradient-to-br from-gray-900 via-black to-gray-900' : 'bg-gradient-to-br from-orange-50 via-white to-red-50'}`}
        >
          <div className='max-w-5xl mx-auto px-4 sm:px-6 lg:px-8'>
            <div className='text-center'>
              {/* Badge/Tag */}
              <div className='inline-flex items-center gap-2 px-4 py-2 rounded-full bg-orange-500/10 border border-orange-500/20 mb-6'>
                <Shield className='w-4 h-4 text-orange-500' />
                <span
                  className={`text-sm font-medium ${isDark ? 'text-orange-400' : 'text-orange-600'}`}
                >
                  24/7 Support Available
                </span>
              </div>

              <h1
                className={`text-5xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight ${isDark ? 'text-white' : 'text-gray-900'}`}
              >
                {t('help.hero.title')}
              </h1>
              <p
                className={`text-lg md:text-xl mb-10 max-w-2xl mx-auto leading-relaxed ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
              >
                {t('help.hero.subtitle')}
              </p>

              {/* Enhanced Search Bar */}
              <div className='max-w-2xl mx-auto relative group'>
                <div className='relative'>
                  <Search
                    className={`absolute left-5 top-1/2 transform -translate-y-1/2 w-5 h-5 transition-colors ${isDark ? 'text-gray-400 group-focus-within:text-orange-400' : 'text-gray-500 group-focus-within:text-orange-500'}`}
                  />
                  <input
                    type='text'
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder={t('help.search.placeholder')}
                    className={`w-full pl-14 pr-4 py-5 rounded-2xl text-base shadow-lg transition-all duration-200 ${isDark ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-400' : 'bg-white border-gray-200 text-gray-900 placeholder-gray-500'} border-2 focus:outline-none focus:ring-4 focus:ring-orange-500/20 focus:border-orange-500`}
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className={`absolute right-4 top-1/2 transform -translate-y-1/2 text-sm font-medium ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'}`}
                    >
                      Clear
                    </button>
                  )}
                </div>
                {/* Search Results Count */}
                {searchQuery.trim() && (
                  <div
                    className={`mt-3 text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}
                  >
                    Found{' '}
                    {filteredCategories.length +
                      filteredFaqs.length +
                      filteredArticles.length}{' '}
                    results
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* No Results Message - Enhanced */}
        {searchQuery.trim() && !hasResults && (
          <section className='py-20'>
            <div className='max-w-3xl mx-auto px-4 sm:px-6 lg:px-8'>
              <div className='text-center'>
                <div
                  className={`inline-flex items-center justify-center w-20 h-20 rounded-2xl mb-6 ${isDark ? 'bg-gray-800 border border-gray-700' : 'bg-gray-100 border border-gray-200'}`}
                >
                  <Search
                    className={`w-10 h-10 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                  />
                </div>
                <h3
                  className={`text-3xl font-bold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}
                >
                  No results found for &quot;{searchQuery}&quot;
                </h3>
                <p
                  className={`text-lg mb-6 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}
                >
                  Try different keywords or browse our help categories below
                </p>
                <button
                  onClick={() => setSearchQuery('')}
                  className='px-6 py-3 bg-orange-500 text-white font-semibold rounded-lg hover:bg-orange-600 transition-colors duration-200'
                >
                  Clear Search
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Quick Actions - Common shortcuts (only show when no search) */}
        {!searchQuery.trim() && (
          <section className='py-12 -mt-8'>
            <div className='max-w-5xl mx-auto px-4 sm:px-6 lg:px-8'>
              <div
                className={`rounded-2xl p-8 border-2 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} shadow-xl`}
              >
                <h3
                  className={`text-lg font-bold mb-6 text-center ${isDark ? 'text-white' : 'text-gray-900'}`}
                >
                  Quick Actions
                </h3>
                <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3'>
                  <button
                    onClick={() => setSearchQuery('payment')}
                    className={`group flex items-center gap-3 p-4 rounded-xl transition-all duration-200 hover:-translate-y-0.5 ${isDark ? 'bg-gray-750 hover:bg-gray-700 border border-gray-600' : 'bg-gray-50 hover:bg-gray-100 border border-gray-200'}`}
                  >
                    <CreditCard
                      className={`w-5 h-5 ${isDark ? 'text-green-400' : 'text-green-600'} group-hover:scale-110 transition-transform`}
                    />
                    <span
                      className={`text-sm font-semibold ${isDark ? 'text-gray-300 group-hover:text-white' : 'text-gray-700 group-hover:text-gray-900'}`}
                    >
                      Payments
                    </span>
                  </button>
                  <button
                    onClick={() => setSearchQuery('account')}
                    className={`group flex items-center gap-3 p-4 rounded-xl transition-all duration-200 hover:-translate-y-0.5 ${isDark ? 'bg-gray-750 hover:bg-gray-700 border border-gray-600' : 'bg-gray-50 hover:bg-gray-100 border border-gray-200'}`}
                  >
                    <Users
                      className={`w-5 h-5 ${isDark ? 'text-purple-400' : 'text-purple-600'} group-hover:scale-110 transition-transform`}
                    />
                    <span
                      className={`text-sm font-semibold ${isDark ? 'text-gray-300 group-hover:text-white' : 'text-gray-700 group-hover:text-gray-900'}`}
                    >
                      Account
                    </span>
                  </button>
                  <button
                    onClick={() => setSearchQuery('prize')}
                    className={`group flex items-center gap-3 p-4 rounded-xl transition-all duration-200 hover:-translate-y-0.5 ${isDark ? 'bg-gray-750 hover:bg-gray-700 border border-gray-600' : 'bg-gray-50 hover:bg-gray-100 border border-gray-200'}`}
                  >
                    <Award
                      className={`w-5 h-5 ${isDark ? 'text-yellow-400' : 'text-yellow-600'} group-hover:scale-110 transition-transform`}
                    />
                    <span
                      className={`text-sm font-semibold ${isDark ? 'text-gray-300 group-hover:text-white' : 'text-gray-700 group-hover:text-gray-900'}`}
                    >
                      Prizes
                    </span>
                  </button>
                  <button
                    onClick={() => setSearchQuery('security')}
                    className={`group flex items-center gap-3 p-4 rounded-xl transition-all duration-200 hover:-translate-y-0.5 ${isDark ? 'bg-gray-750 hover:bg-gray-700 border border-gray-600' : 'bg-gray-50 hover:bg-gray-100 border border-gray-200'}`}
                  >
                    <Shield
                      className={`w-5 h-5 ${isDark ? 'text-red-400' : 'text-red-600'} group-hover:scale-110 transition-transform`}
                    />
                    <span
                      className={`text-sm font-semibold ${isDark ? 'text-gray-300 group-hover:text-white' : 'text-gray-700 group-hover:text-gray-900'}`}
                    >
                      Security
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Categories Section - Modern card design */}
        {filteredCategories.length > 0 && (
          <section className='py-20'>
            <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
              <div className='text-center mb-16'>
                <h2
                  className={`text-3xl md:text-5xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}
                >
                  {t('help.categories.title')}
                  {searchQuery.trim() && ` (${filteredCategories.length})`}
                </h2>
                <p
                  className={`text-lg max-w-2xl mx-auto ${isDark ? 'text-gray-400' : 'text-gray-600'}`}
                >
                  {t('help.categories.subtitle')}
                </p>
              </div>

              <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
                {filteredCategories.map((category, index) => (
                  <div
                    key={index}
                    role='button'
                    tabIndex={0}
                    onClick={() => handleCategoryClick(category.id)}
                    className={`group p-8 rounded-2xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1 ${isDark ? 'bg-gray-800 hover:bg-gray-750 hover:shadow-2xl hover:shadow-orange-500/10' : 'bg-white hover:shadow-2xl hover:shadow-gray-200'} border-2 ${isDark ? 'border-gray-700 hover:border-gray-600' : 'border-gray-100 hover:border-orange-200'}`}
                    onKeyDown={e =>
                      e.key === 'Enter' && e.currentTarget.click()
                    }
                  >
                    <div className='flex items-start mb-5'>
                      <div
                        className={`w-14 h-14 rounded-xl ${category.color} flex items-center justify-center mr-4 group-hover:scale-110 transition-transform duration-300 shadow-lg`}
                      >
                        <category.icon className='w-7 h-7 text-white' />
                      </div>
                      <div className='flex-1'>
                        <h3
                          className={`text-xl font-bold mb-1 group-hover:text-orange-500 transition-colors ${isDark ? 'text-white' : 'text-gray-900'}`}
                        >
                          {category.title}
                        </h3>
                        <div className='flex items-center gap-2'>
                          <p
                            className={`text-sm font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                          >
                            {category.articles} articles
                          </p>
                          <ExternalLink
                            className={`w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity ${isDark ? 'text-orange-400' : 'text-orange-500'}`}
                          />
                        </div>
                      </div>
                    </div>
                    <p
                      className={`text-sm leading-relaxed ${isDark ? 'text-gray-400' : 'text-gray-600'}`}
                    >
                      {category.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Popular Articles - Enhanced design */}
        {filteredArticles.length > 0 && (
          <section
            className={`py-20 ${isDark ? 'bg-gray-800/50' : 'bg-gray-50'}`}
          >
            <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
              <div className='text-center mb-16'>
                <h2
                  className={`text-3xl md:text-5xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}
                >
                  {t('help.popular.title')}
                  {searchQuery.trim() && ` (${filteredArticles.length})`}
                </h2>
                <p
                  className={`text-lg max-w-2xl mx-auto ${isDark ? 'text-gray-400' : 'text-gray-600'}`}
                >
                  {t('help.popular.subtitle')}
                </p>
              </div>

              <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
                {filteredArticles.map((article, index) => (
                  <div
                    key={index}
                    role='button'
                    tabIndex={0}
                    onClick={() => handleArticleClick(article)}
                    className={`group p-8 rounded-2xl transition-all duration-300 cursor-pointer hover:-translate-y-1 ${isDark ? 'bg-gray-800 hover:bg-gray-750 hover:shadow-2xl' : 'bg-white hover:shadow-2xl'} border-2 ${isDark ? 'border-gray-700 hover:border-gray-600' : 'border-gray-200 hover:border-orange-200'}`}
                    onKeyDown={e =>
                      e.key === 'Enter' && e.currentTarget.click()
                    }
                  >
                    <div className='flex items-start justify-between mb-4'>
                      <div className='flex-1'>
                        <h3
                          className={`text-xl font-bold mb-3 group-hover:text-orange-500 transition-colors ${isDark ? 'text-white' : 'text-gray-900'}`}
                        >
                          {article.title}
                        </h3>
                        <p
                          className={`text-sm leading-relaxed ${isDark ? 'text-gray-400' : 'text-gray-600'}`}
                        >
                          {article.description}
                        </p>
                      </div>
                      <ExternalLink
                        className={`w-5 h-5 ml-4 opacity-0 group-hover:opacity-100 transition-all duration-300 ${isDark ? 'text-orange-400' : 'text-orange-500'}`}
                      />
                    </div>
                    <div
                      className={`flex items-center justify-between pt-4 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}
                    >
                      <span
                        className={`text-xs px-3 py-1.5 rounded-full font-medium ${isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-700'}`}
                      >
                        {getCategoryTitle(article.categoryId)}
                      </span>
                      <div className='flex items-center gap-1.5'>
                        <Clock
                          className={`w-3.5 h-3.5 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}
                        />
                        <span
                          className={`text-xs font-medium ${isDark ? 'text-gray-500' : 'text-gray-500'}`}
                        >
                          {article.readTime}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* FAQ Section - Modern accordion design */}
        {filteredFaqs.length > 0 && (
          <section className='py-20'>
            <div className='max-w-4xl mx-auto px-4 sm:px-6 lg:px-8'>
              <div className='text-center mb-16'>
                <h2
                  className={`text-3xl md:text-5xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}
                >
                  {t('help.faq.title')}
                  {searchQuery.trim() && ` (${filteredFaqs.length})`}
                </h2>
                <p
                  className={`text-lg max-w-2xl mx-auto ${isDark ? 'text-gray-400' : 'text-gray-600'}`}
                >
                  {t('help.faq.subtitle')}
                </p>
              </div>

              <div className='space-y-4'>
                {filteredFaqs.map((faq, index) => {
                  const isExpanded = expandedFaq === index;
                  return (
                    <div
                      key={index}
                      className={`rounded-2xl border-2 overflow-hidden transition-all duration-300 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} ${isExpanded ? (isDark ? 'border-orange-500/50 shadow-lg shadow-orange-500/10' : 'border-orange-300 shadow-lg') : ''}`}
                    >
                      <button
                        onClick={() => toggleFaq(index)}
                        className={`w-full p-6 text-left flex items-center justify-between transition-all duration-200 ${isDark ? 'hover:bg-gray-750' : 'hover:bg-gray-50'} group`}
                        aria-expanded={isExpanded}
                        aria-controls={`faq-answer-${index}`}
                      >
                        <h3
                          className={`text-lg font-semibold pr-4 group-hover:text-orange-500 transition-colors ${isDark ? 'text-white' : 'text-gray-900'}`}
                        >
                          {faq.question}
                        </h3>
                        <div
                          className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-300 ${isExpanded ? 'bg-orange-500 rotate-180' : isDark ? 'bg-gray-700' : 'bg-gray-100'}`}
                        >
                          <ChevronDown
                            className={`w-5 h-5 transition-colors ${isExpanded ? 'text-white' : isDark ? 'text-gray-400' : 'text-gray-500'}`}
                          />
                        </div>
                      </button>
                      {isExpanded && (
                        <div
                          id={`faq-answer-${index}`}
                          className={`px-6 pb-6 animate-in slide-in-from-top-2 duration-300 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}
                        >
                          <div
                            className={`pt-4 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}
                          >
                            <p className='leading-relaxed'>{faq.answer}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Contact Section - Enhanced with better visual design */}
        <section className={`py-20 ${isDark ? 'bg-gray-800/50' : 'bg-white'}`}>
          <div className='max-w-5xl mx-auto px-4 sm:px-6 lg:px-8'>
            <div className='text-center mb-16'>
              <h2
                className={`text-3xl md:text-5xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}
              >
                {t('help.contact.title')}
              </h2>
              <p
                className={`text-lg max-w-2xl mx-auto ${isDark ? 'text-gray-400' : 'text-gray-600'}`}
              >
                {t('help.contact.subtitle')}
              </p>
            </div>

            <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
              {contactMethods.map((method, index) => (
                <div
                  key={index}
                  className={`group p-8 rounded-2xl text-center transition-all duration-300 hover:-translate-y-1 ${isDark ? 'bg-gray-800 hover:bg-gray-750 hover:shadow-2xl' : 'bg-gray-50 hover:bg-white hover:shadow-2xl'} border-2 ${isDark ? 'border-gray-700 hover:border-gray-600' : 'border-gray-200 hover:border-orange-200'}`}
                >
                  <div
                    className={`w-20 h-20 mx-auto mb-6 rounded-2xl ${isDark ? 'bg-gray-700 group-hover:bg-gray-600' : 'bg-white group-hover:bg-gray-50'} flex items-center justify-center shadow-lg group-hover:shadow-xl transition-all duration-300 border ${isDark ? 'border-gray-600' : 'border-gray-200'}`}
                  >
                    <method.icon
                      className={`w-10 h-10 ${method.color} group-hover:scale-110 transition-transform duration-300`}
                    />
                  </div>
                  <h3
                    className={`text-xl font-bold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}
                  >
                    {method.title}
                  </h3>
                  <p
                    className={`text-sm mb-4 leading-relaxed ${isDark ? 'text-gray-400' : 'text-gray-600'}`}
                  >
                    {method.description}
                  </p>
                  {'phoneNumber' in method && (
                    <p
                      className={`text-lg font-semibold mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}
                    >
                      {method.phoneNumber}
                    </p>
                  )}
                  {'email' in method && (
                    <p
                      className={`text-lg font-semibold mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}
                    >
                      {method.email}
                    </p>
                  )}
                  <p
                    className={`text-xs mb-5 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}
                  >
                    {method.availability}
                  </p>
                  {method.isEnabled && (
                    <>
                      {'phoneNumber' in method && (
                        <a
                          href={`tel:${method.phoneNumber}`}
                          className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 ${isDark ? 'bg-orange-500 text-white hover:bg-orange-600' : 'bg-orange-600 text-white hover:bg-orange-700'}`}
                        >
                          <Phone className='w-4 h-4' />
                          {method.action}
                        </a>
                      )}
                      {'email' in method && (
                        <a
                          href={`mailto:${method.email}`}
                          className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 ${isDark ? 'bg-orange-500 text-white hover:bg-orange-600' : 'bg-orange-600 text-white hover:bg-orange-700'}`}
                        >
                          <Mail className='w-4 h-4' />
                          {method.action}
                        </a>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section - Modern design with better spacing */}
        <section
          className={`py-24 relative overflow-hidden ${isDark ? 'bg-gradient-to-r from-gray-900 to-black' : 'bg-gradient-to-r from-orange-600 to-red-600'}`}
        >
          {/* Decorative elements */}
          <div className='absolute inset-0 opacity-10'>
            <div className='absolute top-10 left-10 w-32 h-32 bg-white rounded-full blur-3xl'></div>
            <div className='absolute bottom-10 right-10 w-40 h-40 bg-white rounded-full blur-3xl'></div>
          </div>

          <div className='relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center'>
            <div className='inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 mb-6'>
              <MessageCircle className='w-4 h-4 text-white' />
              <span className='text-sm font-medium text-white'>
                We&apos;re here to help
              </span>
            </div>

            <h2 className='text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-white leading-tight'>
              {t('help.cta.title')}
            </h2>
            <p
              className={`text-lg md:text-xl mb-10 max-w-2xl mx-auto leading-relaxed ${isDark ? 'text-gray-300' : 'text-orange-50'}`}
            >
              {t('help.cta.subtitle')}
            </p>
            <div className='flex flex-col sm:flex-row gap-4 justify-center'>
              <button
                onClick={() => router.push('/contact')}
                className={`px-8 py-4 rounded-xl font-bold text-base transition-all duration-200 shadow-2xl hover:shadow-white/20 transform hover:scale-105 ${isDark ? 'bg-white text-gray-900 hover:bg-gray-100' : 'bg-white text-orange-600 hover:bg-orange-50'}`}
              >
                {t('help.cta.contactSupport')}
              </button>
              <button
                onClick={() => router.push('/games')}
                className='px-8 py-4 rounded-xl font-bold text-base border-2 transition-all duration-200 transform hover:scale-105 border-white text-white hover:bg-white/10'
              >
                Browse Games
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Article Modal */}
      {selectedArticle && (
        <ArticleModal
          article={selectedArticle}
          isOpen={showArticleModal}
          onClose={() => {
            setShowArticleModal(false);
            setSelectedArticle(null);
          }}
        />
      )}

      {/* Footer */}
      <Footer isDark={isDark} />
    </div>
  );
}

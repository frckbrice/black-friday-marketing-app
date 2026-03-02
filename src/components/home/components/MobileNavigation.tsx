'use client';

import { LiveNotifications } from '@/components/features/realtime';
import { LocaleSwitcherCompact } from '@/components/ui/LocaleSwitcher';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/lib/contexts/AuthContext';
import { LogOut, Menu, ShoppingCart, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { logger } from '@/lib/utils/logger';

export interface MobileNavigationProps {
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
}

export function MobileNavigation({
  mobileMenuOpen,
  setMobileMenuOpen,
}: MobileNavigationProps) {
  const { user, loading, logout } = useAuth();
  const { t } = useTranslation();
  const router = useRouter();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { state } = useCart();
  const { itemCount } = state;
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Ensure we're mounted before accessing theme
  useEffect(() => {
    setMounted(true);
  }, []);

  // Use theme for proper theme detection
  const isDark = mounted && theme === 'dark';

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      setIsScrolled(scrollTop > 10);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      setMobileMenuOpen(false);
      await logout();
      toast.success(t('auth.logoutSuccess'));
    } catch (error) {
      logger.error('Logout error:', error);
      toast.error(t('auth.logoutError'));
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <nav
      className={`lg:hidden sticky top-0 z-40 transition-all duration-300 ${
        isScrolled
          ? `${isDark ? 'bg-black/80' : 'bg-white/80'} backdrop-blur-md border-b ${isDark ? 'border-gray-800/50' : 'border-slate-200/50'} shadow-lg`
          : `${isDark ? 'bg-transparent' : 'bg-transparent'}`
      }`}
    >
      <div className='flex items-center justify-between px-3 sm:px-4 md:px-6 py-2 sm:py-2.5 md:py-3'>
        {/* App Logo - Mobile Optimized */}
        <div
          onClick={() => router.push('/')}
          className='cursor-pointer group flex-shrink-0'
        >
          <div className='relative w-10 h-10 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-xl sm:rounded-2xl overflow-hidden shadow-lg group-hover:shadow-xl transition-all duration-300 group-hover:scale-105'>
            <Image
              src='/icons/lottery_logo.jpeg'
              alt='BlackFriday App Logo'
              fill
              className='object-cover'
              sizes='(max-width: 768px) 40px, 48px'
              priority
            />
          </div>
        </div>

        <div className='flex items-center gap-2 sm:gap-2.5 md:gap-3 flex-shrink-0'>
          {/* Cart Icon */}
          <Link
            href='/cart'
            className={`relative p-2 sm:p-2.5 rounded-full shadow-lg hover:scale-105 transition-all duration-300 ${
              isScrolled
                ? isDark
                  ? 'bg-gray-800/80 text-orange-400 hover:bg-gray-700/80'
                  : 'bg-white/80 text-orange-600 hover:bg-gray-50/80'
                : isDark
                  ? 'bg-black/20 text-orange-400 hover:bg-black/40'
                  : 'bg-white/20 text-orange-600 hover:bg-white/40'
            } border ${isDark ? 'border-gray-700/50' : 'border-gray-200/50'} backdrop-blur-sm`}
          >
            <ShoppingCart className='w-5 h-5' />
            {itemCount > 0 && (
              <span className='absolute -top-0.5 -right-0.5 sm:-top-1 sm:-right-1 bg-red-500 text-white text-xs rounded-full h-3.5 w-3.5 sm:h-4 sm:w-4 flex items-center justify-center font-bold text-[10px] sm:text-xs'>
                {itemCount > 99 ? '99+' : itemCount}
              </span>
            )}
          </Link>

          {/* Language Switcher - Always visible */}
          <LocaleSwitcherCompact />

          {/* Live Notifications - Always show for authenticated users */}
          {user && <LiveNotifications />}

          {/* Theme Toggle Button */}
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className={`p-2 sm:p-2.5 rounded-full shadow-lg hover:scale-105 transition-all duration-300 ${
              isScrolled
                ? isDark
                  ? 'bg-gray-800/80 text-yellow-400 hover:bg-gray-700/80'
                  : 'bg-white/80 text-gray-800 hover:bg-gray-50/80'
                : isDark
                  ? 'bg-black/20 text-yellow-400 hover:bg-black/40'
                  : 'bg-white/20 text-gray-800 hover:bg-white/40'
            } border ${isDark ? 'border-gray-700/50' : 'border-gray-200/50'} backdrop-blur-sm w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center`}
            aria-label={
              isDark
                ? t('common.switchToLightTheme')
                : t('common.switchToDarkTheme')
            }
          >
            <span className='text-lg sm:text-xl'>{isDark ? '☀️' : '🌙'}</span>
          </button>

          {/* Mobile Menu Button */}
          <button
            type='button'
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`p-2 sm:p-2.5 rounded-full shadow-lg hover:scale-105 transition-all duration-300 ${
              isScrolled
                ? isDark
                  ? 'bg-gray-800/80 text-slate-300 hover:bg-gray-700/80 hover:text-white'
                  : 'bg-white/80 text-slate-600 hover:bg-gray-50/80 hover:text-slate-900'
                : isDark
                  ? 'bg-black/20 text-white hover:bg-black/40 hover:text-orange-300'
                  : 'bg-white/20 text-slate-900 hover:bg-white/40 hover:text-orange-600'
            } border ${isDark ? 'border-gray-700/50' : 'border-gray-200/50'} backdrop-blur-sm`}
            aria-label={mobileMenuOpen ? t('common.close') : t('common.menu')}
          >
            {mobileMenuOpen ? (
              <X className='w-5 h-5' />
            ) : (
              <Menu className='w-5 h-5' />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div
          className={`px-3 sm:px-4 py-2 sm:py-3 border-t transition-all duration-300 ${
            isScrolled
              ? `${isDark ? 'border-gray-800/50 bg-black/80' : 'border-slate-200/50 bg-white/80'} backdrop-blur-md`
              : `${isDark ? 'border-gray-800/30 bg-black/40' : 'border-slate-200/30 bg-white/40'} backdrop-blur-sm`
          }`}
        >
          <div className='space-y-2 sm:space-y-3'>
            <Link
              href='/games'
              className={`block px-3 py-2 rounded-lg transition-all duration-300 ${
                isScrolled
                  ? isDark
                    ? 'text-slate-300 hover:bg-gray-800/80 hover:text-white'
                    : 'text-slate-600 hover:bg-gray-100/80 hover:text-slate-900'
                  : isDark
                    ? 'text-white hover:bg-black/20 hover:text-orange-300'
                    : 'text-slate-900 hover:bg-white/20 hover:text-orange-600'
              }`}
              onClick={() => setMobileMenuOpen(false)}
            >
              {t('common.games')}
            </Link>
            <Link
              href='/#how-it-works'
              className={`block px-3 py-2 rounded-lg transition-all duration-300 ${
                isScrolled
                  ? isDark
                    ? 'text-slate-300 hover:bg-gray-800/80 hover:text-white'
                    : 'text-slate-600 hover:bg-gray-100/80 hover:text-slate-900'
                  : isDark
                    ? 'text-white hover:bg-black/20 hover:text-orange-300'
                    : 'text-slate-900 hover:bg-white/20 hover:text-orange-600'
              }`}
              onClick={() => setMobileMenuOpen(false)}
            >
              {t('common.howItWorks')}
            </Link>
            <Link
              href='/winners'
              className={`block px-3 py-2 rounded-lg transition-all duration-300 ${
                isScrolled
                  ? isDark
                    ? 'text-slate-300 hover:bg-gray-800/80 hover:text-white'
                    : 'text-slate-600 hover:bg-gray-100/80 hover:text-slate-900'
                  : isDark
                    ? 'text-white hover:bg-black/20 hover:text-orange-300'
                    : 'text-slate-900 hover:bg-white/20 hover:text-orange-600'
              }`}
              onClick={() => setMobileMenuOpen(false)}
            >
              {t('common.winners')}
            </Link>
            <Link
              href='/about'
              className={`block px-3 py-2 rounded-lg transition-all duration-300 ${
                isScrolled
                  ? isDark
                    ? 'text-slate-300 hover:bg-gray-800/80 hover:text-white'
                    : 'text-slate-600 hover:bg-gray-100/80 hover:text-slate-900'
                  : isDark
                    ? 'text-white hover:bg-black/20 hover:text-orange-300'
                    : 'text-slate-900 hover:bg-white/20 hover:text-orange-600'
              }`}
              onClick={() => setMobileMenuOpen(false)}
            >
              {t('common.aboutUs')}
            </Link>
            {loading ? (
              // Loading state - show skeleton to prevent layout shift
              <div className='space-y-3'>
                <div className='h-10 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse'></div>
              </div>
            ) : user ? (
              <>
                <Link
                  href='/dashboard'
                  className={`block px-3 py-2 rounded-lg transition-all duration-300 ${
                    isScrolled
                      ? isDark
                        ? 'text-slate-300 hover:bg-gray-800/80 hover:text-white'
                        : 'text-slate-600 hover:bg-gray-100/80 hover:text-slate-900'
                      : isDark
                        ? 'text-white hover:bg-black/20 hover:text-orange-300'
                        : 'text-slate-900 hover:bg-white/20 hover:text-orange-600'
                  }`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {t('common.dashboard')}
                </Link>
                <Link
                  href='/profile'
                  className={`block px-3 py-2 rounded-lg transition-all duration-300 ${
                    isScrolled
                      ? isDark
                        ? 'text-slate-300 hover:bg-gray-800/80 hover:text-white'
                        : 'text-slate-600 hover:bg-gray-100/80 hover:text-slate-900'
                      : isDark
                        ? 'text-white hover:bg-black/20 hover:text-orange-300'
                        : 'text-slate-900 hover:bg-white/20 hover:text-orange-600'
                  }`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {t('common.profile')}
                </Link>
                <button
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className={`w-full text-left px-3 py-2 rounded-lg transition-all duration-300 flex items-center space-x-2 ${
                    isScrolled
                      ? isDark
                        ? 'text-red-400 hover:bg-red-900/30 hover:text-red-300'
                        : 'text-red-600 hover:bg-red-100/80 hover:text-red-700'
                      : isDark
                        ? 'text-red-400 hover:bg-red-900/20 hover:text-red-300'
                        : 'text-red-600 hover:bg-red-100/20 hover:text-red-700'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  <LogOut className='w-4 h-4' />
                  <span>
                    {isLoggingOut ? t('auth.loggingOut') : t('common.logout')}
                  </span>
                </button>
              </>
            ) : (
              <Link
                href='/auth/login'
                className={`block px-3 py-2 rounded-lg transition-all duration-300 ${
                  isScrolled
                    ? isDark
                      ? 'text-slate-300 hover:bg-gray-800/80 hover:text-white'
                      : 'text-slate-600 hover:bg-gray-100/80 hover:text-slate-900'
                    : isDark
                      ? 'text-white hover:bg-black/20 hover:text-orange-300'
                      : 'text-slate-900 hover:bg-white/20 hover:text-orange-600'
                }`}
                onClick={() => setMobileMenuOpen(false)}
              >
                {t('common.login')}
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}

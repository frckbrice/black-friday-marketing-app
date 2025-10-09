'use client';

import { Footer } from '@/components/globals/footer';
import { DesktopHeader } from '@/components/home/components/DesktopHeader';
import { MobileNavigation } from '@/components/home/components/MobileNavigation';
import { HOME_WINNERS } from '@/lib/constants';
import {
  Calendar,
  Crown,
  MapPin,
  Medal,
  Star,
  Trophy
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWinners } from '../api/queries';
import type { WinnerWithDetails } from '../api/types';

export function WinnersPage() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState('all');
  const [selectedWinner, setSelectedWinner] =
    useState<WinnerWithDetails | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Use the new query hook
  const {
    data: winnersResponse,
    isLoading: loading,
    error,
    refetch,
  } = useWinners(selectedPeriod, currentPage);

  // In development, use mock data if no real winners available
  const isDev = process.env.NODE_ENV === 'development';

  // Always prepare mock data
  const mockWinnersData: WinnerWithDetails[] = HOME_WINNERS.map((winner, index) => ({
    id: `mock-${index}`,
    userId: `user-${index}`,
    gameId: `game-${index}`,
    ticketId: `ticket-${index}`,
    prizeId: `prize-${index}`,
    prizeType: 'PRODUCT' as const,
    prizeName: winner.prize,
    prizeValue: 1000000 + index * 500000,
    prizeDescription: winner.amount,
    currency: 'XAF',
    status: 'DELIVERED' as const,
    isClaimed: true,
    claimMethod: 'AUTOMATIC' as const,
    createdAt: Date.now() - index * 86400000,
    updatedAt: Date.now() - index * 86400000,
    user: {
      firstName: winner.name.split(' ')[0],
      lastName: winner.name.split(' ').slice(1).join(' '),
      email: `${winner.name.toLowerCase().replace(/\s+/g, '.')}@example.com`,
      avatar: `/en/images/${winner.image}`,
      location: winner.country,
    },
    game: {
      title: winner.prize,
      category: 'Premium',
      endDate: Date.now() - index * 86400000,
    },
    ticket: {
      ticketNumber: `TKT-${String(index + 1).padStart(6, '0')}`,
      purchaseDate: Date.now() - index * 86400000,
    },
  }));

  // Use real data if available and has winners, otherwise use mock data in development
  const hasRealWinners = winnersResponse?.data && winnersResponse.data.length > 0;
  const winners = hasRealWinners ? winnersResponse.data : (isDev ? mockWinnersData : []);
  const totalWinners = hasRealWinners ? winnersResponse.total : (isDev ? mockWinnersData.length : 0);
  const hasMore = hasRealWinners ? winnersResponse.hasMore : false;

  // Ensure component is mounted before accessing theme
  useEffect(() => {
    setMounted(true);
  }, []);

  // Handle period change
  const handlePeriodChange = (period: string) => {
    setSelectedPeriod(period);
    setCurrentPage(1); // Reset to first page
  };

  // Handle page change
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Load more winners
  const loadMore = () => {
    if (hasMore && !loading) {
      setCurrentPage(prev => prev + 1);
    }
  };

  if (!mounted) {
    return null;
  }

  const isDark = theme === 'dark';

  const periods = [
    { id: 'all', name: t('winners.periods.allTime'), icon: Trophy },
    { id: 'monthly', name: t('winners.periods.thisMonth'), icon: Calendar },
    { id: 'weekly', name: t('winners.periods.thisWeek'), icon: Star },
    { id: 'daily', name: t('winners.periods.today'), icon: Medal },
  ];

  // Winner Card Component (DRY approach)
  const WinnerCard = ({ winner }: { winner: WinnerWithDetails }) => (
    <div className='bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 border border-gray-200 dark:border-gray-700'>
      {/* Winner Image */}
      <div className='relative mb-4'>
        <div className='w-full h-48 bg-gradient-to-br from-orange-100 to-red-100 dark:from-orange-900/20 dark:to-red-900/20 rounded-xl flex items-center justify-center'>
          <img
            src={
              winner.user.avatar ||
              winner.prizeImage ||
              '/en/images/winner1.png'
            }
            alt={`${winner.user.firstName} ${winner.user.lastName}`}
            className='w-32 h-32 rounded-full object-cover border-4 border-white dark:border-gray-700 shadow-lg'
          />
        </div>
        <div className='absolute top-2 right-2 bg-gradient-to-r from-yellow-400 to-orange-500 text-white px-3 py-1 rounded-full text-xs font-bold flex items-center space-x-1'>
          <Crown className='w-3 h-3' />
          <span>{t('winners.winner')}</span>
        </div>
      </div>

      {/* Winner Info */}
      <div className='text-center mb-4'>
        <h3 className='text-lg font-bold text-gray-900 dark:text-white mb-1'>
          {`${winner.user.firstName} ${winner.user.lastName}`}
        </h3>
        <p className='text-gray-600 dark:text-gray-400 text-sm flex items-center justify-center space-x-1'>
          <MapPin className='w-3 h-3' />
          <span>{(winner.user as any)?.location || winner.user.email}</span>
        </p>
      </div>

      {/* Prize Details */}
      <div className='space-y-3 mb-4'>
        <div className='bg-gradient-to-r from-orange-500 to-red-500 text-white px-3 py-2 rounded-lg text-center'>
          <div className='text-sm font-medium'>
            {winner.prizeName}
          </div>
          <div className='text-lg font-bold'>
            {winner.prizeValue.toLocaleString()} {winner.currency}
          </div>
        </div>

        <div className='bg-gray-50 dark:bg-gray-700 rounded-lg p-3 space-y-2'>
          <div className='flex justify-between text-sm'>
            <span className='text-gray-600 dark:text-gray-400'>
              {t('winners.game')}:
            </span>
            <span className='font-medium text-gray-900 dark:text-white'>
              {winner.game.title}
            </span>
          </div>
          <div className='flex justify-between text-sm'>
            <span className='text-gray-600 dark:text-gray-400'>
              {t('winners.category')}:
            </span>
            <span className='font-medium text-gray-900 dark:text-white'>
              {winner.game.category}
            </span>
          </div>
          <div className='flex justify-between text-sm'>
            <span className='text-gray-600 dark:text-gray-400'>
              {t('winners.ticket')}:
            </span>
            <span className='font-mono text-xs font-medium text-gray-900 dark:text-white'>
              {winner.ticket.ticketNumber}
            </span>
          </div>
          <div className='flex justify-between text-sm'>
            <span className='text-gray-600 dark:text-gray-400'>
              {t('winners.won')}:
            </span>
            <span className='font-medium text-gray-900 dark:text-white'>
              {new Date(winner.createdAt).toLocaleDateString()}
            </span>
          </div>
        </div>
      </div>

      {/* Action Button */}
      <button
        onClick={() => {
          setSelectedWinner(winner);
          setShowDetailsModal(true);
        }}
        className='w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white py-2 px-4 rounded-lg font-medium transition-all duration-200 transform hover:scale-105'
        aria-label={`View details for ${winner.user.firstName} ${winner.user.lastName}`}
      >
        {t('winners.viewDetails')}
      </button>
    </div>
  );

  return (
    <>
      <style suppressHydrationWarning global>{`
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>

      <div className='min-h-screen bg-white dark:bg-gray-900'>
        {/* Desktop Header */}
        <DesktopHeader />

        {/* Mobile Navigation */}
        <MobileNavigation
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
        />

        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
          {/* Header */}
          <div className='text-center mb-8'>
            <div className='w-20 h-20 mx-auto mb-4 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-full flex items-center justify-center'>
              <Crown className='w-10 h-10 text-white' />
            </div>
            <h1 className='text-3xl font-bold text-gray-900 dark:text-white mb-2'>
              {t('winners.title')}
            </h1>
            <p className='text-gray-600 dark:text-gray-300'>
              {t('winners.subtitle')}
            </p>
          </div>

          {/* Period Filters - Horizontal scroll on mobile */}
          <div className='mb-8 overflow-x-auto scrollbar-hide'>
            <div className='flex justify-start md:justify-center gap-3 min-w-max md:min-w-0 px-4 md:px-0'>
              {periods.map(period => {
                const IconComponent = period.icon;
                return (
                  <button
                    key={period.id}
                    onClick={() => handlePeriodChange(period.id)}
                    className={`flex items-center space-x-2 px-4 py-3 rounded-full text-sm font-medium transition-all duration-300 whitespace-nowrap ${
                      selectedPeriod === period.id
                        ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-lg scale-105'
                        : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                    }`}
                    aria-label={`Filter by ${period.name}`}
                  >
                    <IconComponent className='w-4 h-4' />
                    <span>{period.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Loading State */}
          {loading && currentPage === 1 && (
            <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8'>
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className='bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-xl animate-pulse'
                >
                  <div className='w-full h-48 bg-gray-200 dark:bg-gray-700 rounded-xl mb-4'></div>
                  <div className='space-y-3'>
                    <div className='h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4'></div>
                    <div className='h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2'></div>
                    <div className='h-4 bg-gray-200 dark:bg-gray-700 rounded w-2/3'></div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className='text-center py-12'>
              <div className='bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6 max-w-md mx-auto'>
                <p className='text-red-600 dark:text-red-400 mb-4'>
                  {error.message}
                </p>
                <button
                  onClick={() => refetch()}
                  className='bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition-colors'
                >
                  Try Again
                </button>
              </div>
            </div>
          )}

          {/* Winners Display */}
          {!loading && !error && (
            <>
              {/* Mobile: Horizontal Scroll */}
              <div className='md:hidden mb-8 overflow-x-auto scrollbar-hide'>
                <div className='flex gap-4 px-4 pb-4'>
                  {winners.map((winner: WinnerWithDetails) => (
                    <div key={winner.id} className='flex-shrink-0 w-[300px]'>
                      <WinnerCard winner={winner} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Desktop: Grid Layout */}
              <div className='hidden md:grid grid-cols-2 lg:grid-cols-3 gap-6 mb-8'>
                {winners.map((winner: WinnerWithDetails) => (
                  <WinnerCard key={winner.id} winner={winner} />
                ))}
              </div>

              {/* Pagination */}
              {totalWinners > 3 && (
                <div className='flex items-center justify-center space-x-2 mb-8'>
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className='px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors'
                  >
                    Previous
                  </button>

                  <span className='px-4 py-2 text-gray-600 dark:text-gray-400'>
                    Page {currentPage} of {Math.ceil(totalWinners / 3)}
                  </span>

                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={!hasMore}
                    className='px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors'
                  >
                    Next
                  </button>
                </div>
              )}

              {/* Load More Button */}
              {hasMore && (
                <div className='text-center mb-8'>
                  <button
                    onClick={loadMore}
                    disabled={loading}
                    className='bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed'
                  >
                    {loading ? 'Loading...' : 'Load More Winners'}
                  </button>
                </div>
              )}
            </>
          )}

          {/* No Winners Message */}
          {!loading && !error && winners.length === 0 && (
            <div className='text-center py-12'>
              <Trophy className='w-16 h-16 text-gray-400 dark:text-gray-500 mx-auto mb-4' />
              <h3 className='text-lg font-medium text-gray-900 dark:text-white mb-2'>
                {t('winners.noWinnersFound')}
              </h3>
              <p className='text-gray-600 dark:text-gray-300'>
                {t('winners.checkBackLater')}
              </p>
            </div>
          )}

          {/* Product Details Modal */}
          {showDetailsModal && selectedWinner && (
            <div className='fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4'>
              <div className='bg-white dark:bg-gray-800 rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl'>
                {/* Modal Header */}
                <div className='sticky top-0 bg-gradient-to-r from-orange-500 to-red-500 text-white p-6 rounded-t-3xl z-10'>
                  <div className='flex items-center justify-between'>
                    <h2 className='text-2xl font-bold'>
                      {t('winners.productDetails')}
                    </h2>
                    <button
                      onClick={() => setShowDetailsModal(false)}
                      className='w-10 h-10 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center transition-colors'
                      aria-label='Close modal'
                    >
                      <span className='text-white text-xl'>×</span>
                    </button>
                  </div>
                </div>

                {/* Modal Content */}
                <div className='p-6 space-y-6'>
                  {/* Winner Information */}
                  <div className='bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 rounded-2xl p-6'>
                    <h3 className='text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center'>
                      <Crown className='w-6 h-6 text-orange-500 mr-2' />
                      {t('winners.winnerInfo')}
                    </h3>
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                      <div className='flex items-center space-x-3'>
                        <div className='w-16 h-16 bg-gradient-to-br from-orange-100 to-red-100 dark:from-orange-900/20 dark:to-red-900/20 rounded-full flex items-center justify-center'>
                          <img
                            src={
                              selectedWinner.user.avatar ||
                              selectedWinner.prizeImage ||
                              '/en/images/winner1.png'
                            }
                            alt={`${selectedWinner.user.firstName} ${selectedWinner.user.lastName}`}
                            className='w-12 h-12 rounded-full object-cover'
                          />
                        </div>
                        <div>
                          <h4 className='font-bold text-gray-900 dark:text-white'>
                            {`${selectedWinner.user.firstName} ${selectedWinner.user.lastName}`}
                          </h4>
                          <p className='text-gray-600 dark:text-gray-400 flex items-center'>
                            <MapPin className='w-4 h-4 mr-1' />
                            {(selectedWinner.user as any)?.location || selectedWinner.user.email}
                          </p>
                        </div>
                      </div>
                      <div className='space-y-2'>
                        <div className='flex justify-between'>
                          <span className='text-gray-600 dark:text-gray-400'>
                            {t('winners.game')}:
                          </span>
                          <span className='font-medium text-gray-900 dark:text-white'>
                            {selectedWinner.game.title}
                          </span>
                        </div>
                        <div className='flex justify-between'>
                          <span className='text-gray-600 dark:text-gray-400'>
                            {t('winners.ticket')}:
                          </span>
                          <span className='font-mono text-sm font-medium text-gray-900 dark:text-white'>
                            {selectedWinner.ticket.ticketNumber}
                          </span>
                        </div>
                        <div className='flex justify-between'>
                          <span className='text-gray-600 dark:text-gray-400'>
                            {t('winners.won')}:
                          </span>
                          <span className='font-medium text-gray-900 dark:text-white'>
                            {new Date(
                              selectedWinner.createdAt
                            ).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Prize Details */}
                  <div className='bg-white dark:bg-gray-700 rounded-2xl p-6 border border-gray-200 dark:border-gray-600'>
                    <h3 className='text-xl font-bold text-gray-900 dark:text-white mb-4'>
                      🎁 {selectedWinner.prizeName}
                    </h3>
                    <div className='space-y-4'>
                      <div>
                        <h4 className='font-semibold text-gray-900 dark:text-white mb-2'>
                          Description
                        </h4>
                        <p className='text-gray-600 dark:text-gray-400'>
                          {selectedWinner.prizeDescription}
                        </p>
                      </div>
                      <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
                        <div className='text-center p-3 bg-gray-50 dark:bg-gray-600 rounded-xl'>
                          <div className='text-2xl font-bold text-orange-500'>
                            {selectedWinner.prizeValue.toLocaleString()}
                          </div>
                          <div className='text-sm text-gray-600 dark:text-gray-400'>
                            Value ({selectedWinner.currency})
                          </div>
                        </div>
                        <div className='text-center p-3 bg-gray-50 dark:bg-gray-600 rounded-xl'>
                          <div className='text-lg font-semibold text-gray-900 dark:text-white'>
                            {selectedWinner.prizeType}
                          </div>
                          <div className='text-sm text-gray-600 dark:text-gray-400'>
                            Prize Type
                          </div>
                        </div>
                        <div className='text-center p-3 bg-gray-50 dark:bg-gray-600 rounded-xl'>
                          <div className='text-lg font-semibold text-gray-900 dark:text-white'>
                            {selectedWinner.isClaimed ? 'Claimed' : 'Not Claimed'}
                          </div>
                          <div className='text-sm text-gray-600 dark:text-gray-400'>
                            Status
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Call to Action */}
                  <div className='text-center bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 rounded-2xl p-6 border border-orange-200 dark:border-orange-800'>
                    <h3 className='text-xl font-bold text-gray-900 dark:text-white mb-2'>
                      🎯 Want to Win Like {selectedWinner.user.firstName}?
                    </h3>
                    <p className='text-gray-600 dark:text-gray-400 mb-4'>
                      Join our games and start your journey to winning amazing prizes!
                    </p>
                    <button
                      onClick={() => setShowDetailsModal(false)}
                      className='bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white py-3 px-6 rounded-xl font-medium transition-all duration-200 transform hover:scale-105'
                    >
                      {t('winners.close')}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer - Full Width */}
      <Footer isDark={isDark} />
    </>
  );
}

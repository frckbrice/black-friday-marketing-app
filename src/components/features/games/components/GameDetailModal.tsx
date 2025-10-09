'use client';

import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/lib/utils/currency';
import { logger } from '@/lib/utils/logger';
import type { LotteryGame } from '@/types';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Users,
  X,
} from 'lucide-react';
import Image from 'next/image';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import EnhancedImageZoom from '../../../ui/enhanced-image-zoom';
import { PaymentModal } from './PaymentModal';

interface GameDetailModalProps {
  game: LotteryGame | null;
  isOpen: boolean;
  onClose: () => void;
}

export function GameDetailModal({
  game,
  isOpen,
  onClose,
}: GameDetailModalProps) {
  const { t } = useTranslation();
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  // Memoize expensive calculations
  const gameStats = useMemo(() => {
    if (!game) return null;

    const progress =
      game.maxParticipants > 0
        ? Math.max(0, (game.currentParticipants / game.maxParticipants) * 100)
        : 0;

    const timeRemaining =
      game.endDate > Date.now() ? Math.max(0, game.endDate - Date.now()) : 0;

    const days = Math.floor(timeRemaining / (1000 * 60 * 60 * 24));
    const hours = Math.floor(
      (timeRemaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
    );

    return {
      progress,
      timeRemaining: days > 0 ? `${days}d ${hours}h` : `${hours}h`,
      isHot: progress > 75,
      isAlmostFull: progress > 90,
      isNew: Date.now() - game.createdAt < 24 * 60 * 60 * 1000,
    };
  }, [game]);

  // Early return if no game
  if (!game || !isOpen) return null;

  // Get all available images (product images only)
  const allImages = [
    ...(game.product?.images || []).map((url, index) => ({
      url,
      id: `product-${index}`,
      type: 'product',
    })),
  ];

  // Debug logging for images (commented to prevent infinite loops)
  // logger.debug('GameDetailModal - Game:', game.title);
  // logger.debug('GameDetailModal - Product images:', game.product?.images);
  // logger.debug('GameDetailModal - All images:', allImages);
  // logger.debug(
  //   'GameDetailModal - Main image:',
  //   allImages[selectedImageIndex]?.url
  // );

  const mainImage = allImages[selectedImageIndex]?.url;
  const isSponsored = false; // Sponsor functionality not implemented yet

  // Navigation functions for image gallery
  const goToPreviousImage = () => {
    setSelectedImageIndex(prev => (prev > 0 ? prev - 1 : allImages.length - 1));
  };

  const goToNextImage = () => {
    setSelectedImageIndex(prev => (prev < allImages.length - 1 ? prev + 1 : 0));
  };

  // // Debug logging
  // console.log('GameDetailModal - Game data:', {
  //   title: game.title,
  //   images: game.product?.images,
  //   imageUrl: game.product?.images?.[0],
  //   product: game.product,
  //   mainImage,
  //   product_image: game.product?.images?.[0]
  // });
  // Ensure game has required properties with fallbacks
  const safeCategory = game.category || {
    id: 'general',
    name: 'General',
    description: 'General category',
    icon: '🎁',
    color: '#9E9E9E',
    isActive: true,
    sortOrder: 999,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center'>
      {/* Backdrop */}
      <div
        className='absolute inset-0 bg-black/60 backdrop-blur-sm'
        onClick={onClose}
      />

      {/* Modal */}
      <div className='relative w-full max-w-6xl max-h-[95vh] lg:max-h-[90vh] mx-2 sm:mx-4 bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden'>
        {/* Header - Hidden on mobile, visible on desktop */}
        <div className='hidden lg:flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700'>
          <div className='flex items-center space-x-3'>
            <h2 className='text-2xl font-bold text-gray-900 dark:text-white'>
              {game.title}
            </h2>
            {gameStats?.isNew && (
              <span className='bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full'>
                {t('games.gameCard.new')}
              </span>
            )}
            {gameStats?.isHot && (
              <span className='bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full animate-pulse'>
                {t('games.gameCard.hot')}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className='p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors'
          >
            <X className='w-6 h-6 text-gray-500 dark:text-gray-400' />
          </button>
        </div>

        {/* Mobile Header - Only close button */}
        <div className='lg:hidden absolute top-4 right-4 z-10'>
          <button
            onClick={onClose}
            className='p-2 bg-black/50 hover:bg-black/70 rounded-full transition-colors'
          >
            <X className='w-6 h-6 text-white' />
          </button>
        </div>

        {/* Content */}
        <div className='flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden lg:max-h-[calc(90vh-120px)]'>
          {/* Left Side - Image Section */}
          <div className='w-full lg:w-1/2 p-4 lg:p-6 bg-gray-50 dark:bg-gray-800 lg:overflow-y-auto'>
            <div className='relative'>
              {/* Image Container */}
              <div className='relative w-full aspect-square bg-white dark:bg-gray-700 rounded-xl overflow-hidden group flex items-center justify-center'>

                {mainImage ? (
                  <>
                    <EnhancedImageZoom
                      src={mainImage}
                      alt={game.title}
                      fill
                      className='w-full h-full object-contain'
                      sizes='(max-width: 768px) 100vw, 50vw'
                      priority
                      onLoad={() => {
                        logger.debug(
                          'Game image loaded successfully:',
                          mainImage
                        );
                      }}
                      onError={() => {
                        logger.error('Game image failed to load:', mainImage);
                      }}
                    />

                    {/* Navigation Arrows (only show if multiple images) */}
                    {allImages.length > 1 && (
                      <>
                        <button
                          onClick={goToPreviousImage}
                          className='absolute left-2 top-1/2 transform -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-200'
                        >
                          <ChevronLeft className='w-5 h-5' />
                        </button>
                        <button
                          onClick={goToNextImage}
                          className='absolute right-2 top-1/2 transform -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-200'
                        >
                          <ChevronRight className='w-5 h-5' />
                        </button>

                        {/* Image counter */}
                        <div className='absolute bottom-2 right-2 bg-black/70 text-white text-xs sm:text-sm px-2 py-1 rounded'>
                          {selectedImageIndex + 1} / {allImages.length}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <div className='w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800'>
                    <div className='text-center'>
                      <div className='text-8xl opacity-30 mb-4'>
                        {safeCategory.icon || '🎁'}
                      </div>
                      <p className='text-gray-500 dark:text-gray-400 text-sm'>
                        {t(
                          'games.gameDetail.noImagesAvailable',
                          'No images available'
                        )}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Enhanced Image Gallery (game images + product images) - Hidden on mobile */}
              {allImages.length > 1 && (
                <div className='hidden lg:block mt-4'>
                  <h4 className='text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                    {t('games.gameDetail.allImages', 'All Images')} (
                    {allImages.length})
                  </h4>
                  <div className='flex space-x-2 overflow-x-auto pb-2'>
                    {allImages.map((image, index) => (
                      <div
                        key={image.id}
                        onClick={() => setSelectedImageIndex(index)}
                        className={`flex-shrink-0 w-16 h-16 bg-white dark:bg-gray-700 rounded-lg overflow-hidden border-2 transition-colors cursor-pointer group relative ${
                          selectedImageIndex === index
                            ? 'border-orange-500 ring-2 ring-orange-200'
                            : 'border-transparent hover:border-orange-500'
                        }`}
                      >
                        <Image
                          src={image.url}
                          alt={`${game.title} - ${image.type === 'game' ? 'Game' : 'Product'} Image ${index + 1}`}
                          width={64}
                          height={64}
                          className='w-full h-full object-cover group-hover:scale-105 transition-transform duration-200'
                          onError={() => {
                            logger.error(
                              'Thumbnail image failed to load:',
                              image.url
                            );
                          }}
                        />
                        {/* Image type indicator */}
                        <div className='absolute top-1 right-1 bg-black/70 text-white text-xs px-1 py-0.5 rounded'>
                          {image.type === 'game' ? 'G' : 'P'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Mobile-only Play Now Button */}
            <div className='lg:hidden mt-6'>
              <Button
                onClick={() => setShowPaymentModal(true)}
                className='w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white py-4 px-6 rounded-xl font-bold text-lg transition-all duration-200 transform hover:scale-105 shadow-lg'
              >
                {t('games.gameCard.playNow')}
              </Button>
            </div>
          </div>

          {/* Right Side - Details Section - Hidden on mobile */}
          <div className='hidden lg:block lg:w-1/2 p-6 overflow-y-auto'>
            {/* Description */}
            <div className='mb-6'>
              <h3 className='text-lg font-semibold text-gray-900 dark:text-white mb-3'>
                {t('games.gameCard.description')}
              </h3>
              <p className='text-gray-600 dark:text-gray-300 leading-relaxed'>
                {game.description}
              </p>
            </div>

            {/* Game Stats */}
            <div className='grid grid-cols-2 gap-4 mb-6'>
              <div className='bg-gray-50 dark:bg-gray-800 p-4 rounded-xl'>
                <div className='text-sm text-gray-500 dark:text-gray-400 mb-1'>
                  {t('games.gameCard.ticketPrice')}
                </div>
                <div className='text-xl font-bold text-gray-900 dark:text-white'>
                  {formatCurrency(game.ticketPrice, game.currency)}
                </div>
              </div>

              <div className='bg-gray-50 dark:bg-gray-800 p-4 rounded-xl'>
                <div className='text-sm text-gray-500 dark:text-gray-400 mb-1'>
                  {t('games.gameCard.timeLeft')}
                </div>
                <div className='text-xl font-bold text-gray-900 dark:text-white flex items-center'>
                  <Clock className='w-5 h-5 mr-2 text-orange-500' />
                  {gameStats?.timeRemaining}
                </div>
              </div>
            </div>

            {/* Progress Section */}
            <div className='mb-6'>
              <div className='flex items-center justify-between text-sm mb-4'>
                <span className='text-gray-600 dark:text-gray-400 flex items-center'>
                  <Users className='w-4 h-4 mr-2' />
                  {t('games.gameCard.participants')}
                </span>
                <div className='flex items-center gap-2'>
                  <span className='font-semibold text-gray-900 dark:text-white'>
                    {game.currentParticipants}/{game.maxParticipants}
                  </span>
                  <span className='text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-full'>
                    {Math.round(gameStats?.progress || 0)}%
                  </span>
                </div>
              </div>

              <div className='relative'>
                <div className='w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden'>
                  <div
                    className={`h-full rounded-full transition-all duration-500 ease-out ${
                      gameStats?.isAlmostFull
                        ? 'bg-gradient-to-r from-red-500 to-red-600'
                        : gameStats?.isHot
                          ? 'bg-gradient-to-r from-orange-500 to-red-500'
                          : 'bg-gradient-to-r from-orange-400 to-orange-500'
                    }`}
                    style={{ width: `${gameStats?.progress || 0}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Sponsor Information */}
            {isSponsored && (
              <div className='mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800'>
                <div className='flex items-center justify-between'>
                  <div>
                    <div className='text-sm text-blue-600 dark:text-blue-400 font-medium mb-1'>
                      {t('games.gameCard.sponsoredBy')}
                    </div>
                    <div className='text-lg font-semibold text-blue-900 dark:text-blue-100'>
                      {'Sponsor Company'}
                    </div>
                    <p className='text-sm text-blue-700 dark:text-blue-300 mt-2'>
                      {'Sponsor description placeholder'}
                    </p>
                  </div>
                  <Button
                    onClick={() => window.open('https://example.com', '_blank')}
                    variant='outline'
                    size='sm'
                    className='border-blue-300 text-blue-600 hover:bg-blue-50 dark:border-blue-700 dark:text-blue-400 dark:hover:bg-blue-900/30'
                  >
                    <ExternalLink className='w-4 h-4 mr-2' />
                    {t('games.gameCard.visitWebsite')}
                  </Button>
                </div>
              </div>
            )}

            {/* Game Type & Category */}
            <div className='mb-6'>
              <div className='flex items-center space-x-4'>
                <div className='flex items-center space-x-2'>
                  <span className='text-sm text-gray-500 dark:text-gray-400'>
                    {t('games.gameCard.type')}:
                  </span>
                  <span className='px-3 py-1 bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 rounded-full text-sm font-medium'>
                    {game.type.toUpperCase()}
                  </span>
                </div>
                <div className='flex items-center space-x-2'>
                  <span className='text-sm text-gray-500 dark:text-gray-400'>
                    {t('games.gameCard.category')}:
                  </span>
                  <span
                    className='px-3 py-1 rounded-full text-sm font-medium text-white'
                    style={{ backgroundColor: safeCategory.color || '#9E9E9E' }}
                  >
                    {safeCategory.name || 'General'}
                  </span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className='flex space-x-3'>
              <Button
                onClick={() => setShowPaymentModal(true)}
                className='flex-1 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white py-3 px-6 rounded-xl font-semibold transition-all duration-200 transform hover:scale-105'
              >
                {t('games.gameCard.playNow')}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      {game && (
        <PaymentModal
          game={game}
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
        />
      )}
    </div>
  );
}

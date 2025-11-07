'use client';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/lib/contexts/AuthContext';
import { Star, Upload, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { logger } from '@/lib/utils/logger';

interface ReviewFormProps {
  shopId?: string;
  productId?: string;
  onSubmit: (reviewData: {
    rating: number;
    comment: string;
    images: string[];
  }) => void;
  isSubmitting?: boolean;
  onCancel?: () => void;
}

export function ReviewForm({
  shopId,
  productId,
  onSubmit,
  isSubmitting = false,
  onCancel,
}: ReviewFormProps) {
  const { t } = useTranslation();
  const { user, firebaseUser } = useAuth();
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    if (files.length + images.length > 5) {
      toast.error(t('reviews.maxImagesError'));
      return;
    }

    setIsUploading(true);
    const uploadedImages: string[] = [];

    try {
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) {
          toast.error(t('reviews.invalidImageType'));
          continue;
        }

        if (file.size > 5 * 1024 * 1024) {
          // 5MB limit
          toast.error(t('reviews.imageTooLarge'));
          continue;
        }

        // Create FormData for upload
        const formData = new FormData();
        formData.append('file', file);
        formData.append('folder', 'reviews');

        const response = await fetch('/api/upload', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${await firebaseUser?.getIdToken()}`,
          },
          body: formData,
        });

        if (response.ok) {
          const { url } = await response.json();
          uploadedImages.push(url);
        } else {
          toast.error(t('reviews.imageUploadError'));
        }
      }

      setImages(prev => [...prev, ...uploadedImages]);
    } catch (error) {
      logger.error('Image upload error:', error);
      toast.error(t('reviews.imageUploadError'));
    } finally {
      setIsUploading(false);
    }
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (rating === 0) {
      toast.error(t('reviews.ratingRequired'));
      return;
    }

    if (comment.trim().length < 10) {
      toast.error(t('reviews.commentTooShort'));
      return;
    }

    onSubmit({
      rating,
      comment: comment.trim(),
      images,
    });
  };

  if (!user) {
    return (
      <Card className='p-6 text-center'>
        <p className='text-gray-600 dark:text-gray-400 mb-4'>
          {t('reviews.loginToReview')}
        </p>
        <Button onClick={() => (window.location.href = '/auth/login')}>
          {t('auth.login')}
        </Button>
      </Card>
    );
  }

  return (
    <Card className='p-6'>
      <h3 className='text-lg font-semibold text-gray-900 dark:text-white mb-4'>
        {t('reviews.writeReview')}
      </h3>

      <form onSubmit={handleSubmit} className='space-y-6'>
        {/* Rating */}
        <div>
          <Label className='text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block'>
            {t('reviews.rating')} *
          </Label>
          <div className='flex items-center gap-1'>
            {[1, 2, 3, 4, 5].map(star => (
              <button
                key={star}
                type='button'
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoveredRating(star)}
                onMouseLeave={() => setHoveredRating(0)}
                className='p-1 transition-transform hover:scale-110'
              >
                <Star
                  className={`w-8 h-8 transition-colors ${
                    star <= (hoveredRating || rating)
                      ? 'text-yellow-400 fill-yellow-400'
                      : 'text-gray-300 dark:text-gray-600'
                  }`}
                />
              </button>
            ))}
            {rating > 0 && (
              <span className='ml-2 text-sm text-gray-600 dark:text-gray-400'>
                {rating === 1 && t('reviews.ratings.poor')}
                {rating === 2 && t('reviews.ratings.fair')}
                {rating === 3 && t('reviews.ratings.good')}
                {rating === 4 && t('reviews.ratings.veryGood')}
                {rating === 5 && t('reviews.ratings.excellent')}
              </span>
            )}
          </div>
        </div>

        {/* Comment */}
        <div>
          <Label
            htmlFor='comment'
            className='text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block'
          >
            {t('reviews.comment')} *
          </Label>
          <Textarea
            id='comment'
            value={comment}
            onChange={e => setComment(e.target.value)}
            placeholder={t('reviews.commentPlaceholder')}
            rows={4}
            className='w-full'
            maxLength={1000}
          />
          <div className='text-xs text-gray-500 dark:text-gray-400 text-right mt-1'>
            {comment.length}/1000
          </div>
        </div>

        {/* Images */}
        <div>
          <Label className='text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block'>
            {t('reviews.images')} ({t('reviews.optional')})
          </Label>

          {/* Upload Button */}
          <div className='mb-4'>
            <input
              type='file'
              multiple
              accept='image/*'
              onChange={handleImageUpload}
              className='hidden'
              id='image-upload'
              disabled={isUploading || images.length >= 5}
            />
            <Label
              htmlFor='image-upload'
              className={`inline-flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors ${
                isUploading || images.length >= 5
                  ? 'opacity-50 cursor-not-allowed'
                  : ''
              }`}
            >
              <Upload className='w-4 h-4' />
              {isUploading ? t('reviews.uploading') : t('reviews.addImages')}
            </Label>
            <p className='text-xs text-gray-500 dark:text-gray-400 mt-1'>
              {t('reviews.imageGuidelines')}
            </p>
          </div>

          {/* Image Preview */}
          {images.length > 0 && (
            <div className='grid grid-cols-2 sm:grid-cols-3 gap-3'>
              {images.map((image, index) => (
                <div key={index} className='relative group'>
                  <img
                    src={image}
                    alt={`Review image ${index + 1}`}
                    className='w-full h-24 object-cover rounded-lg border border-gray-200 dark:border-gray-700'
                  />
                  <button
                    type='button'
                    onClick={() => removeImage(index)}
                    className='absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity'
                  >
                    <X className='w-3 h-3' />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Submit Buttons */}
        <div className='flex gap-3 pt-4'>
          <Button
            type='submit'
            disabled={
              isSubmitting || rating === 0 || comment.trim().length < 10
            }
            className='flex-1'
          >
            {isSubmitting ? t('reviews.submitting') : t('reviews.submitReview')}
          </Button>
          {onCancel && (
            <Button
              type='button'
              variant='outline'
              onClick={onCancel}
              disabled={isSubmitting}
            >
              {t('common.cancel')}
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}

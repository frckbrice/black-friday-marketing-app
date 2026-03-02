'use client';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/card';
import { FileUpload } from '@/components/ui/file-upload';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { formatCurrency } from '@/lib/utils/index';
import { ShopSpecialOffer } from '@/types';
import {
  Calendar,
  DollarSign,
  Edit2,
  Percent,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import Image from 'next/image';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

interface SpecialOffersManagerProps {
  specialOffers: ShopSpecialOffer[];
  onSpecialOffersChange: (offers: ShopSpecialOffer[]) => void;
  shopId?: string;
}

export function SpecialOffersManager({
  specialOffers,
  onSpecialOffersChange,
  shopId,
}: SpecialOffersManagerProps) {
  const { t } = useTranslation();
  const [editingOffer, setEditingOffer] = useState<ShopSpecialOffer | null>(
    null
  );
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Form state for creating/editing offers
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    discountPercentage: '',
    discountAmount: '',
    originalPrice: '',
    offerPrice: '',
    currency: 'XAF',
    startDate: '',
    endDate: '',
    isActive: true,
    maxUses: '',
    conditions: '',
    imageUrl: '',
    order: specialOffers.length,
  });

  const resetForm = useCallback(() => {
    setFormData({
      title: '',
      description: '',
      discountPercentage: '',
      discountAmount: '',
      originalPrice: '',
      offerPrice: '',
      currency: 'XAF',
      startDate: '',
      endDate: '',
      isActive: true,
      maxUses: '',
      conditions: '',
      imageUrl: '',
      order: specialOffers.length,
    });
    setEditingOffer(null);
    setShowCreateForm(false);
  }, [specialOffers.length]);

  const handleCreateOffer = useCallback(() => {
    if (!formData.title.trim() || !formData.offerPrice.trim()) {
      toast.error(t('admin.specialOffers.titleAndPriceRequired'));
      return;
    }

    const newOffer: ShopSpecialOffer = {
      id: `offer_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      title: formData.title.trim(),
      description: formData.description.trim(),
      discountPercentage: formData.discountPercentage
        ? parseFloat(formData.discountPercentage)
        : undefined,
      discountAmount: formData.discountAmount
        ? parseFloat(formData.discountAmount)
        : undefined,
      originalPrice: formData.originalPrice
        ? parseFloat(formData.originalPrice)
        : undefined,
      offerPrice: parseFloat(formData.offerPrice),
      currency: formData.currency,
      startDate: formData.startDate
        ? new Date(formData.startDate).getTime()
        : Date.now(),
      endDate: formData.endDate
        ? new Date(formData.endDate).getTime()
        : Date.now() + 30 * 24 * 60 * 60 * 1000, // 30 days from now
      isActive: formData.isActive,
      maxUses: formData.maxUses ? parseInt(formData.maxUses) : undefined,
      currentUses: 0,
      conditions: formData.conditions.trim(),
      imageUrl: formData.imageUrl.trim(),
      order: formData.order,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    onSpecialOffersChange([...specialOffers, newOffer]);
    resetForm();
    toast.success(t('admin.specialOffers.offerCreated'));
  }, [formData, specialOffers, onSpecialOffersChange, t, resetForm]);

  const handleUpdateOffer = useCallback(() => {
    if (
      !editingOffer ||
      !formData.title.trim() ||
      !formData.offerPrice.trim()
    ) {
      toast.error(t('admin.specialOffers.titleAndPriceRequired'));
      return;
    }

    const updatedOffer: ShopSpecialOffer = {
      ...editingOffer,
      title: formData.title.trim(),
      description: formData.description.trim(),
      discountPercentage: formData.discountPercentage
        ? parseFloat(formData.discountPercentage)
        : undefined,
      discountAmount: formData.discountAmount
        ? parseFloat(formData.discountAmount)
        : undefined,
      originalPrice: formData.originalPrice
        ? parseFloat(formData.originalPrice)
        : undefined,
      offerPrice: parseFloat(formData.offerPrice),
      currency: formData.currency,
      startDate: formData.startDate
        ? new Date(formData.startDate).getTime()
        : editingOffer.startDate,
      endDate: formData.endDate
        ? new Date(formData.endDate).getTime()
        : editingOffer.endDate,
      isActive: formData.isActive,
      maxUses: formData.maxUses ? parseInt(formData.maxUses) : undefined,
      conditions: formData.conditions.trim(),
      imageUrl: formData.imageUrl.trim(),
      order: formData.order,
      updatedAt: Date.now(),
    };

    const updatedOffers = specialOffers.map(offer =>
      offer.id === editingOffer.id ? updatedOffer : offer
    );
    onSpecialOffersChange(updatedOffers);
    resetForm();
    toast.success(t('admin.specialOffers.offerUpdated'));
  }, [
    editingOffer,
    formData,
    specialOffers,
    onSpecialOffersChange,
    t,
    resetForm,
  ]);

  const handleEditOffer = useCallback((offer: ShopSpecialOffer) => {
    setEditingOffer(offer);
    setFormData({
      title: offer.title,
      description: offer.description,
      discountPercentage: offer.discountPercentage?.toString() || '',
      discountAmount: offer.discountAmount?.toString() || '',
      originalPrice: offer.originalPrice?.toString() || '',
      offerPrice: offer.offerPrice.toString(),
      currency: offer.currency,
      startDate: new Date(offer.startDate).toISOString().split('T')[0],
      endDate: new Date(offer.endDate).toISOString().split('T')[0],
      isActive: offer.isActive,
      maxUses: offer.maxUses?.toString() || '',
      conditions: offer.conditions || '',
      imageUrl: offer.imageUrl || '',
      order: offer.order,
    });
    setShowCreateForm(true);
  }, []);

  const handleDeleteOffer = useCallback(
    (offerId: string) => {
      const updatedOffers = specialOffers.filter(offer => offer.id !== offerId);
      onSpecialOffersChange(updatedOffers);
      toast.success(t('admin.specialOffers.offerDeleted'));
    },
    [specialOffers, onSpecialOffersChange, t]
  );

  const handleToggleActive = useCallback(
    (offerId: string) => {
      const updatedOffers = specialOffers.map(offer =>
        offer.id === offerId
          ? { ...offer, isActive: !offer.isActive, updatedAt: Date.now() }
          : offer
      );
      onSpecialOffersChange(updatedOffers);
    },
    [specialOffers, onSpecialOffersChange]
  );

  const isOfferActive = (offer: ShopSpecialOffer) => {
    const now = Date.now();
    return offer.isActive && now >= offer.startDate && now <= offer.endDate;
  };

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div>
          <h3 className='text-lg font-semibold text-gray-900 dark:text-white'>
            🎯 {t('admin.specialOffers.title')}
          </h3>
          <p className='text-sm text-gray-600 dark:text-gray-400'>
            {t('admin.specialOffers.description')}
          </p>
        </div>
        <Button
          onClick={() => {
            resetForm();
            setShowCreateForm(true);
          }}
          className='flex items-center gap-2'
        >
          <Plus className='h-4 w-4' />
          {t('admin.specialOffers.addOffer')}
        </Button>
      </div>

      {/* Create/Edit Form */}
      {showCreateForm && (
        <Card className='p-6'>
          <div className='flex items-center justify-between mb-4'>
            <h4 className='text-lg font-medium'>
              {editingOffer
                ? t('admin.specialOffers.editOffer')
                : t('admin.specialOffers.createOffer')}
            </h4>
            <Button variant='ghost' size='sm' onClick={resetForm}>
              <X className='h-4 w-4' />
            </Button>
          </div>

          <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
            <div className='md:col-span-2'>
              <Label htmlFor='title'>{t('admin.specialOffers.title')} *</Label>
              <Input
                id='title'
                value={formData.title}
                onChange={e =>
                  setFormData(prev => ({ ...prev, title: e.target.value }))
                }
                placeholder={t('admin.specialOffers.titlePlaceholder')}
              />
            </div>

            <div className='md:col-span-2'>
              <Label htmlFor='description'>
                {t('admin.specialOffers.description')}
              </Label>
              <Textarea
                id='description'
                value={formData.description}
                onChange={e =>
                  setFormData(prev => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder={t('admin.specialOffers.descriptionPlaceholder')}
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor='originalPrice'>
                {t('admin.specialOffers.originalPrice')}
              </Label>
              <Input
                id='originalPrice'
                type='number'
                value={formData.originalPrice}
                onChange={e =>
                  setFormData(prev => ({
                    ...prev,
                    originalPrice: e.target.value,
                  }))
                }
                placeholder='0'
              />
            </div>

            <div>
              <Label htmlFor='offerPrice'>
                {t('admin.specialOffers.offerPrice')} *
              </Label>
              <Input
                id='offerPrice'
                type='number'
                value={formData.offerPrice}
                onChange={e =>
                  setFormData(prev => ({ ...prev, offerPrice: e.target.value }))
                }
                placeholder='0'
              />
            </div>

            <div>
              <Label htmlFor='discountPercentage'>
                {t('admin.specialOffers.discountPercentage')}
              </Label>
              <div className='relative'>
                <Input
                  id='discountPercentage'
                  type='number'
                  value={formData.discountPercentage}
                  onChange={e =>
                    setFormData(prev => ({
                      ...prev,
                      discountPercentage: e.target.value,
                    }))
                  }
                  placeholder='0'
                />
                <Percent className='absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
              </div>
            </div>

            <div>
              <Label htmlFor='discountAmount'>
                {t('admin.specialOffers.discountAmount')}
              </Label>
              <Input
                id='discountAmount'
                type='number'
                value={formData.discountAmount}
                onChange={e =>
                  setFormData(prev => ({
                    ...prev,
                    discountAmount: e.target.value,
                  }))
                }
                placeholder='0'
              />
            </div>

            <div>
              <Label htmlFor='startDate'>
                {t('admin.specialOffers.startDate')}
              </Label>
              <Input
                id='startDate'
                type='date'
                value={formData.startDate}
                onChange={e =>
                  setFormData(prev => ({ ...prev, startDate: e.target.value }))
                }
              />
            </div>

            <div>
              <Label htmlFor='endDate'>
                {t('admin.specialOffers.endDate')}
              </Label>
              <Input
                id='endDate'
                type='date'
                value={formData.endDate}
                onChange={e =>
                  setFormData(prev => ({ ...prev, endDate: e.target.value }))
                }
              />
            </div>

            <div>
              <Label htmlFor='maxUses'>
                {t('admin.specialOffers.maxUses')}
              </Label>
              <Input
                id='maxUses'
                type='number'
                value={formData.maxUses}
                onChange={e =>
                  setFormData(prev => ({ ...prev, maxUses: e.target.value }))
                }
                placeholder={t('admin.specialOffers.unlimited')}
              />
            </div>

            <div>
              <Label htmlFor='order'>{t('admin.specialOffers.order')}</Label>
              <Input
                id='order'
                type='number'
                value={formData.order}
                onChange={e =>
                  setFormData(prev => ({
                    ...prev,
                    order: parseInt(e.target.value) || 0,
                  }))
                }
                placeholder='0'
              />
            </div>

            <div className='md:col-span-2'>
              <Label htmlFor='conditions'>
                {t('admin.specialOffers.conditions')}
              </Label>
              <Textarea
                id='conditions'
                value={formData.conditions}
                onChange={e =>
                  setFormData(prev => ({ ...prev, conditions: e.target.value }))
                }
                placeholder={t('admin.specialOffers.conditionsPlaceholder')}
                rows={2}
              />
            </div>

            <div className='md:col-span-2'>
              <Label htmlFor='imageUrl'>{t('admin.specialOffers.image')}</Label>
              <FileUpload
                folder={`lottery-app/shops/${shopId}/special-offers`}
                accept='image/*'
                placeholder={t('admin.specialOffers.imagePlaceholder')}
                validation={{
                  maxSize: 5 * 1024 * 1024, // 5MB
                  allowedTypes: ['image/'],
                  maxWidth: 1200,
                  maxHeight: 800,
                }}
                onUploadSuccess={url => {
                  setFormData(prev => ({ ...prev, imageUrl: url }));
                }}
                className='bg-orange-50 border-orange-200'
              />
              {formData.imageUrl && (
                <div className='mt-2'>
                  <div className='relative w-32 h-20 rounded-lg overflow-hidden border'>
                    <Image
                      src={formData.imageUrl}
                      alt='Offer preview'
                      fill
                      className='object-cover'
                    />
                  </div>
                </div>
              )}
            </div>

            <div className='md:col-span-2 flex items-center space-x-2'>
              <Switch
                id='isActive'
                checked={formData.isActive}
                onCheckedChange={checked =>
                  setFormData(prev => ({ ...prev, isActive: checked }))
                }
              />
              <Label htmlFor='isActive'>
                {t('admin.specialOffers.isActive')}
              </Label>
            </div>
          </div>

          <div className='flex justify-end gap-2 mt-6'>
            <Button variant='outline' onClick={resetForm}>
              {t('common.cancel')}
            </Button>
            <Button
              onClick={editingOffer ? handleUpdateOffer : handleCreateOffer}
            >
              {editingOffer ? t('common.update') : t('common.create')}
            </Button>
          </div>
        </Card>
      )}

      {/* Special Offers List */}
      <div className='space-y-4'>
        {specialOffers.length === 0 ? (
          <Card className='p-8 text-center'>
            <div className='text-gray-500 dark:text-gray-400'>
              <DollarSign className='h-12 w-12 mx-auto mb-4 opacity-50' />
              <p className='text-lg font-medium mb-2'>
                {t('admin.specialOffers.noOffers')}
              </p>
              <p className='text-sm'>
                {t('admin.specialOffers.noOffersDescription')}
              </p>
            </div>
          </Card>
        ) : (
          specialOffers
            .sort((a, b) => a.order - b.order)
            .map(offer => (
              <Card key={offer.id} className='p-4'>
                <div className='flex items-start gap-4'>
                  {/* Offer Image */}
                  <div className='flex-shrink-0'>
                    {offer.imageUrl ? (
                      <div className='relative w-20 h-20 rounded-lg overflow-hidden border'>
                        <Image
                          src={offer.imageUrl}
                          alt={offer.title}
                          fill
                          className='object-cover'
                        />
                      </div>
                    ) : (
                      <div className='w-20 h-20 rounded-lg bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center'>
                        <DollarSign className='h-8 w-8 text-white' />
                      </div>
                    )}
                  </div>

                  {/* Offer Details */}
                  <div className='flex-1 min-w-0'>
                    <div className='flex items-start justify-between'>
                      <div>
                        <h4 className='font-semibold text-gray-900 dark:text-white'>
                          {offer.title}
                        </h4>
                        <p className='text-sm text-gray-600 dark:text-gray-400 mt-1 line-clamp-2'>
                          {offer.description}
                        </p>
                      </div>
                      <div className='flex items-center gap-2 ml-4'>
                        <Switch
                          checked={offer.isActive}
                          onCheckedChange={() => handleToggleActive(offer.id)}
                        />
                        <Button
                          variant='ghost'
                          size='sm'
                          onClick={() => handleEditOffer(offer)}
                        >
                          <Edit2 className='h-4 w-4' />
                        </Button>
                        <Button
                          variant='ghost'
                          size='sm'
                          onClick={() => handleDeleteOffer(offer.id)}
                          className='text-red-600 hover:text-red-700'
                        >
                          <Trash2 className='h-4 w-4' />
                        </Button>
                      </div>
                    </div>

                    <div className='flex items-center gap-4 mt-3 text-sm'>
                      <div className='flex items-center gap-1'>
                        <DollarSign className='h-4 w-4 text-green-600' />
                        <span className='font-medium'>
                          {formatCurrency(offer.offerPrice, offer.currency)}
                        </span>
                        {offer.originalPrice && (
                          <span className='text-gray-500 line-through'>
                            {formatCurrency(
                              offer.originalPrice,
                              offer.currency
                            )}
                          </span>
                        )}
                      </div>

                      {offer.discountPercentage && (
                        <div className='flex items-center gap-1 text-orange-600'>
                          <Percent className='h-4 w-4' />
                          <span className='font-medium'>
                            -{offer.discountPercentage}%
                          </span>
                        </div>
                      )}

                      <div className='flex items-center gap-1 text-gray-500'>
                        <Calendar className='h-4 w-4' />
                        <span>
                          {new Date(offer.startDate).toLocaleDateString()} -{' '}
                          {new Date(offer.endDate).toLocaleDateString()}
                        </span>
                      </div>

                      {offer.maxUses && (
                        <div className='text-gray-500'>
                          {offer.currentUses || 0}/{offer.maxUses} uses
                        </div>
                      )}
                    </div>

                    {offer.conditions && (
                      <div className='mt-2 text-xs text-gray-500 bg-gray-50 dark:bg-gray-800 p-2 rounded'>
                        <strong>Conditions:</strong> {offer.conditions}
                      </div>
                    )}

                    <div className='flex items-center gap-2 mt-2'>
                      <div
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          isOfferActive(offer)
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                            : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                        }`}
                      >
                        {isOfferActive(offer)
                          ? t('admin.specialOffers.active')
                          : t('admin.specialOffers.inactive')}
                      </div>
                      <div className='text-xs text-gray-500'>
                        Order: {offer.order}
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            ))
        )}
      </div>
    </div>
  );
}

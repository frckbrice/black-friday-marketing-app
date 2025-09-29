'use client';

import { Badge } from '@/components/ui/badge';
import { BannerFileUpload } from '@/components/ui/banner-file-upload';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ShopBanner } from '@/types';
import {
  Edit2,
  GripVertical,
  ImageIcon,
  Link,
  Plus,
  Trash2,
} from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { toast } from 'sonner';

interface BannerManagerProps {
  banners: ShopBanner[];
  onBannersChange: (banners: ShopBanner[]) => void;
  shopWebsite?: string;
  className?: string;
}

interface BannerFormData {
  id: string;
  imageUrl: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  isActive: boolean;
  order: number;
}

export function BannerManager({
  banners,
  onBannersChange,
  shopWebsite,
  className = '',
}: BannerManagerProps) {
  const [showBannerModal, setShowBannerModal] = useState(false);
  const [editingBannerIndex, setEditingBannerIndex] = useState<number | null>(
    null
  );
  const [bannerFormData, setBannerFormData] = useState<BannerFormData>({
    id: '',
    imageUrl: '',
    title: '',
    subtitle: '',
    ctaText: '',
    ctaLink: '',
    isActive: true,
    order: 1,
  });

  // Validation function
  const validateBannerUrl = (
    url: string,
    shopWebsite?: string
  ): { isValid: boolean; message?: string } => {
    if (!url) return { isValid: false, message: 'URL is required' };

    try {
      const urlObj = new URL(url);

      // If shop has a website, ensure banner link is related to the shop
      if (shopWebsite) {
        const shopDomain = new URL(shopWebsite).hostname.replace('www.', '');
        const bannerDomain = urlObj.hostname.replace('www.', '');

        if (
          !bannerDomain.includes(shopDomain) &&
          !shopDomain.includes(bannerDomain)
        ) {
          return {
            isValid: false,
            message: 'Banner link must be related to the shop website',
          };
        }
      }

      return { isValid: true };
    } catch {
      return { isValid: false, message: 'Please enter a valid URL' };
    }
  };

  const resetBannerForm = () => {
    setBannerFormData({
      id: crypto.randomUUID(),
      imageUrl: '',
      title: '',
      subtitle: '',
      ctaText: '',
      ctaLink: '',
      isActive: true,
      order: banners.length + 1,
    });
  };

  const handleAddBanner = () => {
    resetBannerForm();
    setEditingBannerIndex(null);
    setShowBannerModal(true);
  };

  const handleEditBanner = (index: number) => {
    const banner = banners[index];
    if (banner) {
      setBannerFormData({ ...banner });
      setEditingBannerIndex(index);
      setShowBannerModal(true);
    }
  };

  const handleSaveBanner = () => {
    // Validate required fields
    if (!bannerFormData.title.trim()) {
      toast.error('Banner title is required');
      return;
    }

    if (!bannerFormData.imageUrl.trim()) {
      toast.error('Banner image is required. Please upload an image.');
      return;
    }

    // Validate CTA link if provided
    if (bannerFormData.ctaLink.trim()) {
      const validation = validateBannerUrl(bannerFormData.ctaLink, shopWebsite);

      if (!validation.isValid) {
        toast.error(validation.message || 'Invalid banner URL');
        return;
      }
    }

    const updatedBanners = [...banners];

    if (editingBannerIndex !== null) {
      // Edit existing banner
      updatedBanners[editingBannerIndex] = { ...bannerFormData };
    } else {
      // Add new banner
      updatedBanners.push({ ...bannerFormData });
    }

    // Reorder banners
    updatedBanners.forEach((banner, index) => {
      banner.order = index + 1;
    });

    onBannersChange(updatedBanners);
    setShowBannerModal(false);
    setEditingBannerIndex(null);
    resetBannerForm();

    toast.success(
      editingBannerIndex !== null
        ? 'Banner updated successfully'
        : 'Banner added successfully'
    );
  };

  const handleDeleteBanner = (index: number) => {
    const updatedBanners = banners.filter((_, i) => i !== index);

    // Reorder remaining banners
    updatedBanners.forEach((banner, i) => {
      banner.order = i + 1;
    });

    onBannersChange(updatedBanners);
    toast.success('Banner removed');
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <div className='flex items-center justify-between'>
        <Label className='text-base font-medium'>Shop Banners</Label>
        <Button
          type='button'
          variant='outline'
          size='sm'
          onClick={handleAddBanner}
          className='flex items-center gap-2'
        >
          <Plus className='w-4 h-4' />
          Add Banner
        </Button>
      </div>

      {banners && banners.length > 0 && (
        <div className='space-y-2'>
          {banners.map((banner, index) => (
            <Card
              key={banner.id}
              className='p-3 flex items-center gap-3 hover:shadow-md transition-shadow'
            >
              <GripVertical className='w-4 h-4 text-gray-400 cursor-move' />
              {banner.imageUrl && (
                <div className='relative w-12 h-8 rounded overflow-hidden'>
                  <Image
                    src={banner.imageUrl}
                    alt={banner.title}
                    fill
                    className='object-cover'
                  />
                </div>
              )}
              <div className='flex-1 min-w-0'>
                <p className='text-sm font-medium truncate'>{banner.title}</p>
                <p className='text-xs text-gray-500 truncate'>
                  {banner.subtitle || 'No subtitle'}
                </p>
                {banner.ctaText && (
                  <p className='text-xs text-blue-600 truncate'>
                    CTA: {banner.ctaText}
                  </p>
                )}
              </div>
              <Badge variant={banner.isActive ? 'default' : 'secondary'}>
                {banner.isActive ? 'Active' : 'Inactive'}
              </Badge>
              <div className='flex items-center gap-1'>
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  onClick={() => handleEditBanner(index)}
                >
                  <Edit2 className='w-3 h-3' />
                </Button>
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  onClick={() => handleDeleteBanner(index)}
                  className='text-red-600 hover:text-red-700'
                >
                  <Trash2 className='w-3 h-3' />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {(!banners || banners.length === 0) && (
        <div className='text-center py-6 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg'>
          <ImageIcon className='w-8 h-8 mx-auto text-gray-400 mb-2' />
          <p className='text-sm text-gray-500'>No banners added yet</p>
          <p className='text-xs text-gray-400'>
            Click &quot;Add Banner&quot; to create promotional banners
          </p>
        </div>
      )}

      {/* Banner Creation/Edit Modal */}
      <Dialog open={showBannerModal} onOpenChange={setShowBannerModal}>
        <DialogContent className='max-w-lg max-h-[90vh] overflow-y-auto'>
          <DialogHeader>
            <DialogTitle>
              {editingBannerIndex !== null ? 'Edit Banner' : 'Add New Banner'}
            </DialogTitle>
          </DialogHeader>

          <div className='space-y-4'>
            <div>
              <Label htmlFor='banner-title'>Title *</Label>
              <Input
                id='banner-title'
                value={bannerFormData.title}
                onChange={e =>
                  setBannerFormData({
                    ...bannerFormData,
                    title: e.target.value,
                  })
                }
                placeholder='e.g., Latest Tech Arrivals'
              />
            </div>

            <div>
              <Label htmlFor='banner-subtitle'>Subtitle</Label>
              <Input
                id='banner-subtitle'
                value={bannerFormData.subtitle}
                onChange={e =>
                  setBannerFormData({
                    ...bannerFormData,
                    subtitle: e.target.value,
                  })
                }
                placeholder='e.g., Up to 50% off on premium gadgets'
              />
            </div>

            <div className='space-y-3'>
              <Label className='text-sm font-medium'>Banner Image *</Label>
              <BannerFileUpload
                instanceId={`banner-upload-${bannerFormData.id}`}
                folder='lottery-app/shops/banners'
                accept='image/*'
                placeholder='Upload banner image (recommended: 800x400px)'
                validation={{
                  maxSize: 5 * 1024 * 1024, // 5MB
                  allowedTypes: ['image/'] as const,
                  maxWidth: 1800,
                  maxHeight: 700,
                }}
                onUploadSuccess={(url, file) => {
                  setBannerFormData(prev => ({
                    ...prev,
                    imageUrl: url,
                  }));
                  toast.success('Banner image uploaded successfully');
                }}
                onUploadError={(error, file) => {
                  toast.error(`Upload failed: ${error.message}`);
                }}
                className='w-full'
              />
              {/* {bannerFormData.imageUrl && (
                <div className='mt-3 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800'>
                  <div className='flex items-center justify-between mb-2'>
                    <span className='text-sm font-medium text-green-700 dark:text-green-300'>
                      ✅ Banner image uploaded
                    </span>
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      onClick={() => setBannerFormData({ ...bannerFormData, imageUrl: '' })}
                      className='text-red-600 hover:text-red-700'
                    >
                      <X className='w-3 h-3' />
                    </Button>
                  </div>
                  <div className='relative w-full h-24 rounded-lg overflow-hidden border'>
                    <Image
                      src={bannerFormData.imageUrl}
                      alt='Banner preview'
                      fill
                      className='object-cover'
                    />
                  </div>
                  <p className='text-xs text-green-600 dark:text-green-400 break-all mt-2'>
                    URL: {bannerFormData.imageUrl}
                  </p>
                </div>
              )} */}
            </div>

            <div>
              <Label htmlFor='banner-cta-text'>Call-to-Action Text</Label>
              <Input
                id='banner-cta-text'
                value={bannerFormData.ctaText}
                onChange={e =>
                  setBannerFormData({
                    ...bannerFormData,
                    ctaText: e.target.value,
                  })
                }
                placeholder='e.g., Shop Now'
              />
            </div>

            <div>
              <Label htmlFor='banner-cta-link'>
                Call-to-Action Link (Optional)
              </Label>
              <div className='flex items-center gap-2'>
                <Link className='w-4 h-4 text-gray-400' />
                <Input
                  id='banner-cta-link'
                  value={bannerFormData.ctaLink}
                  onChange={e =>
                    setBannerFormData({
                      ...bannerFormData,
                      ctaLink: e.target.value,
                    })
                  }
                  placeholder='https://shop-website.com/products'
                />
              </div>
              <p className='text-xs text-gray-500 mt-1'>
                Optional. If provided, link must be related to the shop website.
              </p>
            </div>

            <div className='flex items-center gap-2'>
              <Switch
                id='banner-active'
                checked={bannerFormData.isActive}
                onCheckedChange={checked =>
                  setBannerFormData({ ...bannerFormData, isActive: checked })
                }
              />
              <Label htmlFor='banner-active' className='text-sm'>
                Active Banner
              </Label>
            </div>

            <div className='flex gap-2 pt-4'>
              <Button
                type='button'
                variant='outline'
                onClick={() => {
                  setShowBannerModal(false);
                  setEditingBannerIndex(null);
                }}
                className='flex-1'
              >
                Cancel
              </Button>
              {editingBannerIndex !== null ? (
                <Button
                  type='button'
                  onClick={handleSaveBanner}
                  className='flex-1'
                >
                  Update Banner
                </Button>
              ) : (
                <div className='flex gap-2 flex-1'>
                  <Button
                    type='button'
                    onClick={handleSaveBanner}
                    variant='outline'
                    className='flex-1'
                  >
                    Add & Close
                  </Button>
                  <Button
                    type='button'
                    onClick={() => {
                      handleSaveBanner();
                      // Keep modal open for adding another banner
                      setTimeout(() => setShowBannerModal(true), 100);
                    }}
                    className='flex-1'
                  >
                    Add & Continue
                  </Button>
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/card';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { FileUpload } from '@/components/ui/file-upload';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ShopBannerUpload } from '@/components/ui/shop-banner-upload';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import {
  useCategories,
  useCreateShop,
  useDeleteShop,
  useShops,
  useUpdateShop,
} from '@/hooks/useApi';
import { useAuth } from '@/lib/contexts/AuthContext';
import { logger } from '@/lib/utils/logger';
import { Shop } from '@/types';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Building2,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Eye,
  Globe,
  Mail,
  MoreVertical,
  Package,
  Phone,
  Plus,
  Search,
  Star,
  Trash2,
  Users,
  Verified,
} from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import OptimizedImage from '../../../performance/OptimizedImage';
import { CreateShopData } from '../api/types';
import { BannerManager } from './BannerManager';
import { SpecialOffersManager } from './SpecialOffersManager';

export function AdminShopsPage({ locale }: { locale: string }) {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [selectedShop, setSelectedShop] = useState<Shop | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // State for improved UX
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'active' | 'inactive' | 'suspended' | 'banned'
  >('all');
  const [verificationFilter, setVerificationFilter] = useState<
    'all' | 'verified' | 'unverified'
  >('all');
  const [sortBy, setSortBy] = useState<
    'name' | 'rating' | 'followersCount' | 'createdAt'
  >('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [loadingShopId, setLoadingShopId] = useState<string | null>(null);

  // Form state for create/edit - consistent with Shop type
  const [formData, setFormData] = useState<CreateShopData>({
    name: '',
    description: '',
    logoUrl: '',
    bannerUrl: '',
    categories: [],
    tags: [],
    contactEmail: '',
    contactPhone: '',
    website: '',
    isVerified: false,
    isTopShop: false,
    status: 'active',
    ownerId: '',
    banners: [],
    specialOffers: [],
    // Add required Shop fields with default values
    contactInfo: {
      email: '',
      phone: '',
      website: '',
    },
    productsCount: 0,
    totalGames: 0,
    activeGamesCount: 0,
    totalSales: 0,
    ordersCount: 0,
    totalRevenue: 0,
    viewCount: 0,
  });

  // TanStack Query hooks
  const {
    data: shops = [],
    isLoading: loadingShops,
    error: shopsError,
  } = useShops();
  const { data: categories = [], isLoading: loadingCategories } =
    useCategories();
  const createShopMutation = useCreateShop();
  const updateShopMutation = useUpdateShop();
  const deleteShopMutation = useDeleteShop();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Auth protection
  useEffect(() => {
    if (!loading && (!user || user.role !== 'ADMIN')) {
      router.replace(`/${locale}`);
    }
  }, [user, loading, router]);

  // Filtered and sorted shops
  const filteredShops = useMemo(() => {
    let filtered = shops.filter(shop => {
      const shopName = shop.name || '';
      const shopDescription = shop.description || '';

      const matchesSearch =
        !searchTerm.trim() ||
        shopName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        shopDescription.toLowerCase().includes(searchTerm.toLowerCase()) ||
        shop.tags?.some((tag: string) =>
          tag.toLowerCase().includes(searchTerm.toLowerCase())
        );

      const matchesStatus =
        statusFilter === 'all' || shop.status === statusFilter;

      const matchesVerification =
        verificationFilter === 'all' ||
        (verificationFilter === 'verified' && shop.isVerified) ||
        (verificationFilter === 'unverified' && !shop.isVerified);

      return matchesSearch && matchesStatus && matchesVerification;
    });

    // Sort shops
    filtered.sort((a, b) => {
      let aValue, bValue;

      switch (sortBy) {
        case 'name':
          aValue = a.name?.toLowerCase() || '';
          bValue = b.name?.toLowerCase() || '';
          break;
        case 'rating':
          aValue = a.rating || 0;
          bValue = b.rating || 0;
          break;
        case 'followersCount':
          aValue = a.followersCount || 0;
          bValue = b.followersCount || 0;
          break;
        case 'createdAt':
        default:
          aValue = a.createdAt || 0;
          bValue = b.createdAt || 0;
          break;
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [shops, searchTerm, statusFilter, verificationFilter, sortBy, sortOrder]);

  // Pagination
  const totalPages = Math.ceil(filteredShops.length / itemsPerPage);
  const paginatedShops = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredShops.slice(start, start + itemsPerPage);
  }, [filteredShops, currentPage, itemsPerPage]);

  // Reset form data to initial empty state
  const resetFormData = () => {
    setFormData({
      name: '',
      description: '',
      logoUrl: '',
      bannerUrl: '',
      categories: [],
      tags: [],
      contactEmail: '',
      contactPhone: '',
      website: '',
      isVerified: false,
      isTopShop: false,
      status: 'active',
      ownerId: '',
      banners: [],
      specialOffers: [],
    });
  };

  const handleCreateShop = async () => {
    if (!formData.logoUrl) {
      toast.error(t('admin.shops.logoRequired'));
      return;
    }
    if (!formData.bannerUrl) {
      toast.error(t('admin.shops.bannerRequired'));
      return;
    }

    try {
      // Ensure ownerId is always set for consistency
      const shopData = {
        ...formData,
        ownerId: formData.ownerId || user?.id || 'admin', // Fallback hierarchy: form > current user > "admin"
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      logger.log('Creating shop with ownerId:', shopData.ownerId); // Debug log

      await createShopMutation.mutateAsync(shopData);
      setShowCreateModal(false);
      resetFormData();
      toast.success(t('admin.shops.shopCreatedSuccessfully'));
    } catch (error) {
      logger.error('Failed to create shop:', error);
      toast.error(t('admin.shops.failedToCreateShop'));
    }
  };

  const handleNavigateToProductsPage = (shopId: string) => {
    router.push(`/${locale}/admin/products?shopId=${shopId}`);
    // window.location.href = `/admin/products?shopId=${shopId}`;
  };

  const handleEditShop = async () => {
    if (!selectedShop) return;

    try {
      // Transform data to match Firebase structure
      const updateData = {
        name: formData.name,
        description: formData.description,
        logoUrl: formData.logoUrl,
        bannerUrl: formData.bannerUrl,
        categories: formData.categories,
        tags: formData.tags,
        // Save contact info as direct properties (matching Firebase structure)
        contactEmail: formData.contactEmail,
        contactPhone: formData.contactPhone,
        website: formData.website,
        isVerified: formData.isVerified,
        isTopShop: formData.isTopShop,
        status: formData.status,
        ownerId: formData.ownerId || user?.id, // Use current admin as owner if not specified
        banners: formData.banners,
        specialOffers: formData.specialOffers,
        updatedAt: Date.now(),
      };

      await updateShopMutation.mutateAsync({
        id: selectedShop.id,
        data: updateData,
      });
      setShowEditModal(false);
      setSelectedShop(null);
      resetFormData();
      toast.success(t('admin.shops.shopUpdatedSuccessfully'));
    } catch (error) {
      toast.error(t('admin.shops.failedToUpdateShop'));
    }
  };

  const handleDeleteShop = async (shopId: string) => {
    try {
      await deleteShopMutation.mutateAsync(shopId);
      // Toast is handled by the mutation's onSuccess callback
    } catch (error) {
      // Toast is handled by the mutation's onError callback
    }
  };

  const queryClient = useQueryClient();

  const handleToggleStatus = async (shop: Shop) => {
    setLoadingShopId(shop.id);
    const newStatus = shop.status === 'active' ? 'inactive' : 'active';

    // Optimistically update the shop status in the cache
    const previousShops = queryClient.getQueryData(['shops']);

    // Update the shops cache immediately for better UX
    queryClient.setQueryData(['shops'], (oldShops: Shop[] | undefined) => {
      if (!oldShops) return oldShops;
      return oldShops.map(s =>
        s.id === shop.id ? { ...s, status: newStatus } : s
      );
    });

    try {
      await updateShopMutation.mutateAsync({
        id: shop.id,
        data: { status: newStatus, updatedAt: Date.now() },
      });

      // Show success toast
      toast.success(
        newStatus === 'active'
          ? t('admin.shops.shopActivated') ||
              `Shop "${shop.name}" has been activated`
          : t('admin.shops.shopDeactivated') ||
              `Shop "${shop.name}" has been deactivated`
      );
    } catch (error) {
      // Revert the optimistic update on error
      queryClient.setQueryData(['shops'], previousShops);

      logger.error('Failed to toggle shop status:', error);
      toast.error(
        t('admin.shops.failedToUpdateShopStatus') ||
          'Failed to update shop status. Please try again.'
      );
    } finally {
      setLoadingShopId(null);
    }
  };

  const openCreateModal = () => {
    resetFormData();
    setSelectedShop(null);
    setShowCreateModal(true);
  };

  const openEditModal = (shop: Shop) => {
    setSelectedShop(shop);
    setFormData({
      name: shop.name || '',
      description: shop.description || '',
      logoUrl: shop.logoUrl || '',
      bannerUrl: shop.bannerUrl || '',
      categories: Array.isArray(shop.categories) ? shop.categories : [],
      tags: Array.isArray((shop as any).tags) ? (shop as any).tags : [],
      // Handle both structures: direct properties and nested contactInfo
      contactEmail: (shop as any).contactEmail || shop.contactInfo?.email || '',
      contactPhone: (shop as any).contactPhone || shop.contactInfo?.phone || '',
      website: (shop as any).website || shop.contactInfo?.website || '',
      isVerified: shop.isVerified || false,
      isTopShop: (shop as any).isTopShop || false,
      status: shop.status || 'active',
      ownerId: shop.ownerId || '',
      banners: shop.banners || [],
      specialOffers: shop.specialOffers || [],
    });
    setShowEditModal(true);
  };

  if (!mounted || loading) {
    return (
      <div className='flex items-center justify-center min-h-screen'>
        <div className='animate-spin rounded-full h-32 w-32 border-b-2 border-orange-500'></div>
      </div>
    );
  }

  // Component to render image previews
  const ImagePreviews = () => {
    if (
      (!formData.logoUrl || formData.logoUrl.trim() === '') &&
      (!formData.bannerUrl || formData.bannerUrl.trim() === '')
    ) {
      return null;
    }

    return (
      <div className='mt-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700'>
        <h4 className='text-sm font-medium text-gray-900 dark:text-white mb-4'>
          Image Previews
        </h4>
        <div className='flex flex-col md:flex-row gap-6'>
          {/* Logo Preview */}
          {formData.logoUrl && (
            <div className='flex-1 space-y-3'>
              <div className='flex items-center justify-between'>
                <h5 className='text-xs font-medium text-gray-700 dark:text-gray-300'>
                  Logo Preview
                </h5>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() =>
                    setFormData(prev => ({ ...prev, logoUrl: '' }))
                  }
                  className='h-6 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50'
                >
                  <Trash2 className='h-3 w-3 mr-1' />
                  Remove
                </Button>
              </div>
              <div className='relative w-full h-32 rounded-lg border-2 border-blue-300 dark:border-blue-700 overflow-hidden bg-white dark:bg-gray-700'>
                <Image
                  src={formData.logoUrl}
                  alt={t('admin.shops.shopLogoPreview')}
                  fill
                  className='object-contain p-2'
                />
              </div>
              <p className='text-xs text-gray-500 dark:text-gray-400 break-all'>
                {formData.logoUrl}
              </p>
            </div>
          )}

          {/* Banner Preview */}
          {formData.bannerUrl && (
            <div className='flex-1 space-y-3'>
              <div className='flex items-center justify-between'>
                <h5 className='text-xs font-medium text-gray-700 dark:text-gray-300'>
                  Banner Preview
                </h5>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() =>
                    setFormData(prev => ({ ...prev, bannerUrl: '' }))
                  }
                  className='h-6 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50'
                >
                  <Trash2 className='h-3 w-3 mr-1' />
                  Remove
                </Button>
              </div>
              <div className='relative w-full h-32 rounded-lg border-2 border-green-300 dark:border-green-700 overflow-hidden bg-white dark:bg-gray-700'>
                <Image
                  src={formData.bannerUrl}
                  alt={t('admin.shops.shopBannerPreview')}
                  fill
                  className='object-cover'
                />
              </div>
              <p className='text-xs text-gray-500 dark:text-gray-400 break-all'>
                {formData.bannerUrl}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  };

  if (!user || user.role !== 'ADMIN') {
    return null;
  }

  return (
    <div className='min-h-screen bg-gray-50 dark:bg-gray-900'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {/* Header */}
        <div className='mb-8'>
          <div className='flex items-center gap-4 mb-4'>
            <Button
              variant='ghost'
              size='sm'
              onClick={() => router.back()}
              className='flex items-center gap-2'
            >
              <ArrowLeft className='h-4 w-4' />
              {t('common.back')}
            </Button>
          </div>

          <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
            <div>
              <h1 className='text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3'>
                <Building2 className='h-8 w-8 text-orange-500' />
                {t('admin.shops.title')}
              </h1>
              <p className='text-gray-600 dark:text-gray-400 mt-1'>
                {t('admin.shops.description')}
              </p>
            </div>

            <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
              <DialogTrigger asChild>
                <Button
                  className='flex items-center gap-2'
                  onClick={openCreateModal}
                >
                  <Plus className='h-4 w-4' />
                  {t('admin.shops.createShop')}
                </Button>
              </DialogTrigger>
              <DialogContent className='max-w-2xl max-h-[90vh] overflow-y-auto'>
                <DialogHeader>
                  <DialogTitle>{t('admin.shops.createNewShop')}</DialogTitle>
                </DialogHeader>
                <div className='space-y-4'>
                  <div>
                    <Label htmlFor='name'>{t('admin.shops.shopName')} *</Label>
                    <Input
                      id='name'
                      value={formData.name}
                      onChange={e =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      placeholder={t('admin.shops.shopNamePlaceholder')}
                    />
                  </div>

                  <div>
                    <Label htmlFor='description'>
                      {t('admin.shops.description')}
                    </Label>
                    <Textarea
                      id='description'
                      value={formData.description}
                      onChange={e =>
                        setFormData({
                          ...formData,
                          description: e.target.value,
                        })
                      }
                      placeholder={t('admin.shops.descriptionPlaceholder')}
                      rows={3}
                    />
                  </div>

                  {/* Logo and Banner Upload Section */}
                  <div className='space-y-6'>
                    <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
                      {/* Logo Upload */}
                      <div className='space-y-3'>
                        <Label className='text-sm font-medium'>
                          {t('admin.shops.logoUpload')}
                        </Label>
                        <FileUpload
                          key='logo-upload'
                          folder='lottery-app/shops/logos'
                          accept='image/*'
                          placeholder={t('admin.shops.logoUploadPlaceholder')}
                          validation={{
                            maxSize: 5 * 1024 * 1024, // 5MB
                            allowedTypes: ['image/'],
                            maxWidth: 1024,
                            maxHeight: 1024,
                          }}
                          onUploadSuccess={url => {
                            // logger.log(
                            //   'from admin-shops Logo upload success:',
                            //   url
                            // );
                            setFormData(prev => {
                              const updated = {
                                ...prev,
                                logoUrl: url,
                              };
                              // logger.log(
                              //   'Updated formData with logoUrl:',
                              //   updated
                              // );
                              return updated;
                            });
                          }}
                          className='bg-lottery-700/50 border-lottery-600/50'
                          // Firebase fallback props
                          directory='shops/logos'
                          userId={user?.id}
                        />
                      </div>

                      {/* Banner Upload */}
                      <div className='space-y-3'>
                        <Label className='text-sm font-medium'>
                          {t('admin.shops.bannerUpload')}
                        </Label>
                        <ShopBannerUpload
                          key='banner-upload'
                          folder='lottery-app/shops/banners'
                          accept='image/*'
                          placeholder={t('admin.shops.bannerUploadPlaceholder')}
                          validation={{
                            maxSize: 15 * 1024 * 1024, // 15MB
                            allowedTypes: ['image/'],
                            maxWidth: 2560,
                            maxHeight: 1440,
                          }}
                          onUploadSuccess={url => {
                            // logger.log(
                            //   'from admin-shops Banner upload success:',
                            //   url
                            // );
                            setFormData(prev => {
                              const updated = {
                                ...prev,
                                bannerUrl: url,
                              };
                              // logger.log(
                              //   'Updated formData with bannerUrl:',
                              //   updated
                              // );
                              return updated;
                            });
                          }}
                          className='bg-lottery-700/50 border-lottery-600/50'
                          // Firebase fallback props
                          directory='shops/banners'
                          userId={user?.id}
                        />
                      </div>
                    </div>

                    {/* Aligned Image Previews */}
                    <ImagePreviews />
                  </div>

                  <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                    <div>
                      <Label htmlFor='contactEmail'>
                        {t('admin.shops.contactEmail')} *
                      </Label>
                      <Input
                        id='contactEmail'
                        type='email'
                        value={formData.contactEmail}
                        onChange={e =>
                          setFormData({
                            ...formData,
                            contactEmail: e.target.value,
                          })
                        }
                        placeholder={t('admin.shops.contactEmailPlaceholder')}
                      />
                    </div>

                    <div>
                      <Label htmlFor='contactPhone'>
                        {t('admin.shops.contactPhone')}
                      </Label>
                      <Input
                        id='contactPhone'
                        value={formData.contactPhone}
                        onChange={e =>
                          setFormData({
                            ...formData,
                            contactPhone: e.target.value,
                          })
                        }
                        placeholder={t('admin.shops.contactPhonePlaceholder')}
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor='website'>{t('admin.shops.website')}</Label>
                    <Input
                      id='website'
                      value={formData.website}
                      onChange={e =>
                        setFormData({ ...formData, website: e.target.value })
                      }
                      placeholder={t('admin.shops.websitePlaceholder')}
                    />
                  </div>

                  {/* Banner Management Section */}
                  <BannerManager
                    banners={formData.banners || []}
                    onBannersChange={banners =>
                      setFormData(prev => ({ ...prev, banners }))
                    }
                    shopWebsite={formData.website}
                  />

                  {/* Special Offers Management Section */}
                  <SpecialOffersManager
                    specialOffers={formData.specialOffers || []}
                    onSpecialOffersChange={specialOffers =>
                      setFormData(prev => ({ ...prev, specialOffers }))
                    }
                    shopId={user?.id}
                  />

                  <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                    <div>
                      <Label htmlFor='categories'>
                        {t('admin.shops.categories')}
                      </Label>
                      <Select
                        value={
                          formData.categories.length > 0
                            ? formData.categories[0]
                            : ''
                        }
                        onValueChange={value => {
                          if (value && !formData.categories.includes(value)) {
                            setFormData({
                              ...formData,
                              categories: [...formData.categories, value],
                            });
                          }
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue
                            placeholder={t('admin.shops.categoriesPlaceholder')}
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map(category => (
                            <SelectItem key={category.id} value={category.name}>
                              {category.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {formData.categories.length > 0 && (
                        <div className='mt-2 flex flex-wrap gap-1'>
                          {formData.categories.map((category, index) => (
                            <span
                              key={index}
                              className='inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-md'
                            >
                              {category}
                              <button
                                type='button'
                                onClick={() => {
                                  const newCategories =
                                    formData.categories.filter(
                                      (_, i) => i !== index
                                    );
                                  setFormData({
                                    ...formData,
                                    categories: newCategories,
                                  });
                                }}
                                className='ml-1 text-blue-600 hover:text-blue-800'
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                      <p className='text-xs text-gray-500 mt-1'>
                        {t('admin.shops.categoriesHint')}
                      </p>
                    </div>

                    <div>
                      <Label htmlFor='tags'>{t('admin.shops.tags')}</Label>
                      <Input
                        id='tags'
                        value={formData.tags.join(', ')}
                        onChange={e => {
                          const tags = e.target.value
                            .split(',')
                            .map(tag => tag.trim())
                            .filter(Boolean);
                          setFormData({ ...formData, tags });
                        }}
                        placeholder={t('admin.shops.tagsPlaceholder')}
                      />
                      <p className='text-xs text-gray-500 mt-1'>
                        {t('admin.shops.tagsHint')}
                      </p>
                    </div>
                  </div>

                  {/* Shop Status */}
                  <div>
                    <Label htmlFor='status'>{t('admin.shops.status')}</Label>
                    <Select
                      value={formData.status}
                      onValueChange={value =>
                        setFormData({
                          ...formData,
                          status: value as
                            | 'active'
                            | 'inactive'
                            | 'suspended'
                            | 'banned',
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue
                          placeholder={t('admin.shops.selectStatus')}
                        />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value='active'>
                          {t('admin.active')}
                        </SelectItem>
                        <SelectItem value='inactive'>
                          {t('admin.inactive')}
                        </SelectItem>
                        <SelectItem value='suspended'>
                          {t('admin.suspended')}
                        </SelectItem>
                        <SelectItem value='banned'>
                          {t('admin.banned')}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Admin Features */}
                  <div className='space-y-4 p-4 border rounded-lg bg-blue-50 dark:bg-blue-900/20'>
                    <h4 className='text-sm font-medium text-blue-800 dark:text-blue-200'>
                      🎯 {t('admin.shops.adminFeatures')}
                    </h4>

                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                      <div className='flex items-center space-x-2'>
                        <Switch
                          id='isVerified'
                          checked={formData.isVerified}
                          onCheckedChange={checked =>
                            setFormData({ ...formData, isVerified: checked })
                          }
                        />
                        <Label htmlFor='isVerified'>
                          ✅ {t('admin.shops.verifiedShop')}
                        </Label>
                      </div>

                      <div className='flex items-center space-x-2'>
                        <Switch
                          id='isTopShop'
                          checked={formData.isTopShop}
                          onCheckedChange={checked =>
                            setFormData({ ...formData, isTopShop: checked })
                          }
                        />
                        <Label htmlFor='isTopShop'>
                          ⭐ {t('admin.shops.topShop')}
                        </Label>
                      </div>
                    </div>

                    <p className='text-xs text-blue-600 dark:text-blue-400'>
                      {t('admin.shops.adminFeaturesHint')}
                    </p>
                  </div>

                  <div className='flex justify-end gap-2 pt-4'>
                    <Button
                      variant='outline'
                      onClick={() => {
                        setShowCreateModal(false);
                        resetFormData();
                      }}
                    >
                      {t('common.cancel')}
                    </Button>
                    <Button
                      onClick={handleCreateShop}
                      disabled={createShopMutation.isPending}
                    >
                      {createShopMutation.isPending
                        ? t('common.creating')
                        : t('admin.shops.createShop')}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Filters and Search */}
        <Card className='p-6 mb-6'>
          <div className='grid grid-cols-1 md:grid-cols-4 gap-4'>
            <div>
              <Label htmlFor='search'>{t('common.search')}</Label>
              <div className='relative'>
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
                <Input
                  id='search'
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder={t('admin.shops.searchPlaceholder')}
                  className='pl-10'
                />
              </div>
            </div>

            <div>
              <Label>{t('admin.status')}</Label>
              <Select
                value={statusFilter}
                onValueChange={value => setStatusFilter(value as any)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>{t('admin.allStatuses')}</SelectItem>
                  <SelectItem value='active'>{t('admin.active')}</SelectItem>
                  <SelectItem value='inactive'>
                    {t('admin.inactive')}
                  </SelectItem>
                  <SelectItem value='suspended'>
                    {t('admin.suspended')}
                  </SelectItem>
                  <SelectItem value='banned'>{t('admin.banned')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>{t('admin.verification')}</Label>
              <Select
                value={verificationFilter}
                onValueChange={value => setVerificationFilter(value as any)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>{t('admin.allShops')}</SelectItem>
                  <SelectItem value='verified'>
                    {t('admin.verified')}
                  </SelectItem>
                  <SelectItem value='unverified'>
                    {t('admin.unverified')}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>{t('admin.sortBy')}</Label>
              <Select
                value={sortBy}
                onValueChange={value => setSortBy(value as any)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='createdAt'>
                    {t('admin.sortByOptions.createdAt')}
                  </SelectItem>
                  <SelectItem value='name'>
                    {t('admin.sortByOptions.name')}
                  </SelectItem>
                  <SelectItem value='rating'>
                    {t('admin.sortByOptions.rating')}
                  </SelectItem>
                  <SelectItem value='followersCount'>
                    {t('admin.sortByOptions.followers')}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>

        {/* Shops Table */}
        <Card>
          <div className='overflow-x-auto'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className='w-[300px]'>
                    {t('admin.shops.shopInfo')}
                  </TableHead>
                  <TableHead className='w-[200px]'>
                    {t('admin.contact')}
                  </TableHead>
                  <TableHead className='w-[150px]'>
                    {t('admin.stats')}
                  </TableHead>
                  <TableHead className='w-[100px]'>
                    {t('admin.status')}
                  </TableHead>
                  <TableHead className='w-[150px]'>
                    {t('admin.details')}
                  </TableHead>
                  <TableHead className='text-right w-[100px]'>
                    {t('admin.actions')}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingShops ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell colSpan={6}>
                        <div className='animate-pulse flex items-center gap-3'>
                          <div className='h-10 w-10 bg-gray-200 rounded-lg'></div>
                          <div className='space-y-2 flex-1'>
                            <div className='h-4 bg-gray-200 rounded w-1/2'></div>
                            <div className='h-3 bg-gray-100 rounded w-3/4'></div>
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : paginatedShops.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className='text-center py-8'>
                      <div className='flex flex-col items-center gap-2'>
                        <Building2 className='h-8 w-8 text-gray-400' />
                        <p className='text-gray-500'>
                          {t('admin.shops.noShopsFound')}
                        </p>
                        <p className='text-sm text-gray-400'>
                          {t('admin.shops.noShopsHint')}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedShops.map(shop => (
                    <TableRow key={shop.id}>
                      <TableCell>
                        <div className='flex items-center gap-3'>
                          {shop.logoUrl ? (
                            <OptimizedImage
                              src={shop.logoUrl}
                              alt={shop.name}
                              width={40}
                              height={40}
                              className='h-10 w-10 rounded-lg object-cover border border-gray-200 dark:border-gray-700'
                            />
                          ) : (
                            <div className='h-10 w-10 rounded-lg bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center'>
                              <Building2 className='h-5 w-5 text-white' />
                            </div>
                          )}
                          <div className='min-w-0 flex-1'>
                            <div className='flex items-center gap-2'>
                              <div className='font-medium text-gray-900 dark:text-white truncate'>
                                {shop.name}
                              </div>
                              {shop.isVerified && (
                                <Verified className='h-4 w-4 text-blue-500 flex-shrink-0' />
                              )}
                              {(shop as any).isTopShop && (
                                <Star className='h-4 w-4 text-yellow-500 flex-shrink-0' />
                              )}
                            </div>
                            <div className='text-sm text-gray-500 truncate max-w-[200px]'>
                              {shop.description ||
                                t('admin.shops.noDescription')}
                            </div>
                            {shop.categories &&
                              Array.isArray(shop.categories) &&
                              shop.categories.length > 0 && (
                                <div className='flex gap-1 mt-1'>
                                  {shop.categories
                                    .slice(0, 2)
                                    .map((category, idx) => (
                                      <span
                                        key={idx}
                                        className='inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                                      >
                                        {category}
                                      </span>
                                    ))}
                                  {shop.categories.length > 2 && (
                                    <span className='text-xs text-gray-400'>
                                      +{shop.categories.length - 2} more
                                    </span>
                                  )}
                                </div>
                              )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className='space-y-1'>
                          {((shop as any).contactEmail ||
                            shop.contactInfo?.email) && (
                            <div className='flex items-center gap-1 text-sm'>
                              <Mail className='h-3 w-3 text-gray-400' />
                              <span className='truncate max-w-[150px]'>
                                {(shop as any).contactEmail ||
                                  shop.contactInfo?.email}
                              </span>
                            </div>
                          )}
                          {((shop as any).contactPhone ||
                            shop.contactInfo?.phone) && (
                            <div className='flex items-center gap-1 text-sm'>
                              <Phone className='h-3 w-3 text-gray-400' />
                              <span>
                                {(shop as any).contactPhone ||
                                  shop.contactInfo?.phone}
                              </span>
                            </div>
                          )}
                          {((shop as any).website ||
                            shop.contactInfo?.website) && (
                            <div className='flex items-center gap-1 text-sm'>
                              <Globe className='h-3 w-3 text-gray-400' />
                              <span className='truncate max-w-[150px]'>
                                {(shop as any).website ||
                                  shop.contactInfo?.website}
                              </span>
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className='space-y-1'>
                          <div className='flex items-center gap-1 text-sm'>
                            <Star className='h-3 w-3 text-yellow-500' />
                            <span>{shop.rating?.toFixed(1) || '0.0'}</span>
                            <span className='text-xs text-gray-400'>
                              ({shop.reviewsCount || 0})
                            </span>
                          </div>
                          <div className='flex items-center gap-1 text-sm'>
                            <Users className='h-3 w-3 text-blue-500' />
                            <span>{shop.followersCount || 0} followers</span>
                          </div>
                          <div className='flex items-center gap-1 text-sm'>
                            <Package className='h-3 w-3 text-green-500' />
                            <span>{shop.productsCount || 0} products</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className='flex flex-col items-start gap-2'>
                          <Badge
                            variant={
                              shop.status === 'active'
                                ? 'default'
                                : shop.status === 'suspended'
                                  ? 'destructive'
                                  : 'secondary'
                            }
                          >
                            {shop.status}
                          </Badge>
                          {(shop.status === 'active' ||
                            shop.status === 'inactive') && (
                            <div className='flex items-center gap-2 p-1 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors duration-200 group'>
                              <div className='relative'>
                                <Switch
                                  checked={shop.status === 'active'}
                                  onCheckedChange={() =>
                                    handleToggleStatus(shop)
                                  }
                                  disabled={loadingShopId === shop.id}
                                  className='scale-75'
                                />
                                {loadingShopId === shop.id && (
                                  <div className='absolute inset-0 flex items-center justify-center'>
                                    <div className='w-3 h-3 border border-gray-400 border-t-transparent rounded-full animate-spin'></div>
                                  </div>
                                )}
                              </div>
                              <span
                                className={`text-xs transition-colors duration-200 ${
                                  loadingShopId === shop.id
                                    ? 'text-orange-500'
                                    : 'text-gray-500 group-hover:text-gray-700 dark:group-hover:text-gray-300'
                                }`}
                              >
                                {loadingShopId === shop.id
                                  ? t('admin.updating') || 'Updating...'
                                  : shop.status === 'active'
                                    ? t('admin.active')
                                    : t('admin.inactive')}
                              </span>
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className='space-y-1'>
                          <div className='text-xs text-gray-500'>
                            Created:{' '}
                            {new Date(shop.createdAt || 0).toLocaleDateString()}
                          </div>
                          {shop.ownerId && (
                            <div className='text-xs text-gray-500'>
                              Owner: {shop.ownerId.substring(0, 8)}...
                            </div>
                          )}
                          {(shop as any).tags &&
                            Array.isArray((shop as any).tags) &&
                            (shop as any).tags.length > 0 && (
                              <div className='flex flex-wrap gap-1'>
                                {(shop as any).tags
                                  .slice(0, 2)
                                  .map((tag: string, idx: number) => (
                                    <span
                                      key={idx}
                                      className='inline-flex items-center px-1 py-0.5 rounded text-xs bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                                    >
                                      #{tag}
                                    </span>
                                  ))}
                                {(shop as any).tags.length > 2 && (
                                  <span className='text-xs text-gray-400'>
                                    +{(shop as any).tags.length - 2}
                                  </span>
                                )}
                              </div>
                            )}
                        </div>
                      </TableCell>
                      <TableCell className='text-right'>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant='ghost' size='sm'>
                              <MoreVertical className='h-4 w-4' />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align='end'>
                            <DropdownMenuItem
                              onClick={() => openEditModal(shop)}
                            >
                              <Edit2 className='h-4 w-4 mr-2' />
                              {t('admin.edit')}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                handleNavigateToProductsPage(shop.id)
                              }
                            >
                              <Eye className='h-4 w-4 mr-2' />
                              {t('admin.shops.viewProducts')}
                            </DropdownMenuItem>
                            <ConfirmationDialog
                              trigger={
                                <DropdownMenuItem
                                  onSelect={e => e.preventDefault()}
                                  className='text-red-600 focus:text-red-600'
                                >
                                  <Trash2 className='h-4 w-4 mr-2' />
                                  {t('admin.delete')}
                                </DropdownMenuItem>
                              }
                              title={t('admin.shops.deleteShop')}
                              description={t(
                                'admin.shops.deleteShopConfirmation',
                                { name: shop.name }
                              )}
                              confirmText={t('admin.delete')}
                              onConfirm={() => handleDeleteShop(shop.id)}
                            />
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-4 sm:px-6 py-4 border-t'>
              <div className='text-sm text-gray-500 order-2 sm:order-1 text-center sm:text-left'>
                {t('admin.showing')} {(currentPage - 1) * itemsPerPage + 1}{' '}
                {t('admin.to')}{' '}
                {Math.min(currentPage * itemsPerPage, filteredShops.length)}{' '}
                {t('admin.of')} {filteredShops.length} {t('admin.shops.shops')}
              </div>
              <div className='flex items-center gap-2 overflow-x-auto order-1 sm:order-2 justify-center sm:justify-end'>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => setCurrentPage(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className='h-4 w-4' />
                  {t('common.previous')}
                </Button>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => setCurrentPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  {t('common.next')}
                  <ChevronRight className='h-4 w-4' />
                </Button>
              </div>
            </div>
          )}
        </Card>

        {/* Edit Modal */}
        <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
          <DialogContent className='max-w-2xl max-h-[90vh] overflow-y-auto'>
            <DialogHeader>
              <DialogTitle>{t('admin.shops.editShop')}</DialogTitle>
            </DialogHeader>
            <div className='space-y-4'>
              <div>
                <Label htmlFor='edit-name'>{t('admin.shops.shopName')} *</Label>
                <Input
                  id='edit-name'
                  value={formData.name}
                  onChange={e =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                />
              </div>

              <div>
                <Label htmlFor='edit-description'>
                  {t('admin.shops.description')}
                </Label>
                <Textarea
                  id='edit-description'
                  value={formData.description}
                  onChange={e =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  rows={3}
                />
              </div>

              <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                <div>
                  <Label htmlFor='edit-contactEmail'>
                    {t('admin.shops.contactEmail')} *
                  </Label>
                  <Input
                    id='edit-contactEmail'
                    type='email'
                    value={formData.contactEmail}
                    onChange={e =>
                      setFormData({ ...formData, contactEmail: e.target.value })
                    }
                  />
                </div>

                <div>
                  <Label htmlFor='edit-contactPhone'>
                    {t('admin.shops.contactPhone')}
                  </Label>
                  <Input
                    id='edit-contactPhone'
                    value={formData.contactPhone}
                    onChange={e =>
                      setFormData({ ...formData, contactPhone: e.target.value })
                    }
                  />
                </div>
              </div>

              <div>
                <Label htmlFor='edit-website'>{t('admin.shops.website')}</Label>
                <Input
                  id='edit-website'
                  value={formData.website}
                  onChange={e =>
                    setFormData({ ...formData, website: e.target.value })
                  }
                />
              </div>

              {/* Banner Management Section */}
              <BannerManager
                banners={formData.banners || []}
                onBannersChange={banners =>
                  setFormData(prev => ({ ...prev, banners }))
                }
                shopWebsite={formData.website}
              />

              {/* Special Offers Management Section */}
              <SpecialOffersManager
                specialOffers={formData.specialOffers || []}
                onSpecialOffersChange={specialOffers =>
                  setFormData(prev => ({ ...prev, specialOffers }))
                }
                shopId={selectedShop?.id}
              />

              <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                <div>
                  <Label htmlFor='edit-categories'>
                    {t('admin.shops.categories')}
                  </Label>
                  <Select
                    value={
                      formData.categories.length > 0
                        ? formData.categories[0]
                        : ''
                    }
                    onValueChange={value => {
                      if (value && !formData.categories.includes(value)) {
                        setFormData({
                          ...formData,
                          categories: [...formData.categories, value],
                        });
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue
                        placeholder={t('admin.shops.categoriesPlaceholder')}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(category => (
                        <SelectItem key={category.id} value={category.name}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {formData.categories.length > 0 && (
                    <div className='mt-2 flex flex-wrap gap-1'>
                      {formData.categories.map((category, index) => (
                        <span
                          key={index}
                          className='inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-md'
                        >
                          {category}
                          <button
                            type='button'
                            onClick={() => {
                              const newCategories = formData.categories.filter(
                                (_, i) => i !== index
                              );
                              setFormData({
                                ...formData,
                                categories: newCategories,
                              });
                            }}
                            className='ml-1 text-blue-600 hover:text-blue-800'
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  <p className='text-xs text-gray-500 mt-1'>
                    {t('admin.shops.categoriesHint')}
                  </p>
                </div>

                <div>
                  <Label htmlFor='edit-tags'>{t('admin.shops.tags')}</Label>
                  <Input
                    id='edit-tags'
                    value={formData.tags.join(', ')}
                    onChange={e => {
                      const tags = e.target.value
                        .split(',')
                        .map(tag => tag.trim())
                        .filter(Boolean);
                      setFormData({ ...formData, tags });
                    }}
                    placeholder={t('admin.shops.tagsPlaceholder')}
                  />
                  <p className='text-xs text-gray-500 mt-1'>
                    {t('admin.shops.tagsHint')}
                  </p>
                </div>
              </div>

              {/* Logo and Banner Upload Section */}
              <div className='space-y-6'>
                <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
                  {/* Logo Upload */}
                  <div className='space-y-3'>
                    <Label className='text-sm font-medium'>
                      {t('admin.shops.logoUpload')}
                    </Label>
                    <FileUpload
                      key='edit-logo-upload'
                      folder='lottery-app/shops/logos'
                      accept='image/*'
                      placeholder={t('admin.shops.logoUploadPlaceholder')}
                      validation={{
                        maxSize: 5 * 1024 * 1024, // 5MB
                        allowedTypes: ['image/'],
                        maxWidth: 1024,
                        maxHeight: 1024,
                      }}
                      onUploadSuccess={url => {
                        setFormData(prev => ({
                          ...prev,
                          logoUrl: url,
                        }));
                      }}
                      className='bg-lottery-700/50 border-lottery-600/50'
                      // Firebase fallback props
                      directory='shops/logos'
                      userId={user?.id}
                    />
                    {/* Logo Preview */}
                    {formData.logoUrl && (
                      <div className='mt-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800'>
                        <div className='flex items-center justify-between mb-2'>
                          <p className='text-xs font-medium text-blue-800 dark:text-blue-200'>
                            🖼️ Logo Preview:
                          </p>
                          <Button
                            variant='outline'
                            size='sm'
                            onClick={() =>
                              setFormData(prev => ({ ...prev, logoUrl: '' }))
                            }
                            className='h-6 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50'
                          >
                            <Trash2 className='h-3 w-3 mr-1' />
                            Remove
                          </Button>
                        </div>
                        <div className='flex items-center gap-3'>
                          <div className='relative w-16 h-16 rounded-lg border-2 border-blue-300 dark:border-blue-700 overflow-hidden bg-white dark:bg-gray-800'>
                            <Image
                              src={formData.logoUrl}
                              alt={t('admin.shops.shopLogoPreview')}
                              fill
                              className='object-cover'
                            />
                          </div>
                          <div className='flex-1'>
                            <p className='text-xs text-blue-600 dark:text-blue-400 break-all'>
                              URL: {formData.logoUrl}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Banner Upload */}
                  <div className='space-y-3'>
                    <Label className='text-sm font-medium'>
                      {t('admin.shops.bannerUpload')}
                    </Label>
                    <ShopBannerUpload
                      key='edit-banner-upload'
                      folder='lottery-app/shops/banners'
                      accept='image/*'
                      placeholder={t('admin.shops.bannerUploadPlaceholder')}
                      validation={{
                        maxSize: 15 * 1024 * 1024, // 15MB
                        allowedTypes: ['image/'],
                        maxWidth: 2560,
                        maxHeight: 1440,
                      }}
                      onUploadSuccess={url => {
                        setFormData(prev => ({
                          ...prev,
                          bannerUrl: url,
                        }));
                      }}
                      className='bg-lottery-700/50 border-lottery-600/50'
                      // Firebase fallback props
                      directory='shops/banners'
                      userId={user?.id}
                    />
                    {/* Banner Preview */}
                    {formData.bannerUrl && (
                      <div className='mt-3 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800'>
                        <div className='flex items-center justify-between mb-2'>
                          <p className='text-xs font-medium text-green-800 dark:text-green-200'>
                            🖼️ Banner Preview:
                          </p>
                          <Button
                            variant='outline'
                            size='sm'
                            onClick={() =>
                              setFormData(prev => ({ ...prev, bannerUrl: '' }))
                            }
                            className='h-6 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50'
                          >
                            <Trash2 className='h-3 w-3 mr-1' />
                            Remove
                          </Button>
                        </div>
                        <div className='space-y-2'>
                          <div className='relative w-full h-20 rounded-lg border-2 border-green-300 dark:border-green-700 overflow-hidden bg-white dark:bg-gray-800'>
                            <Image
                              src={formData.bannerUrl}
                              alt={t('admin.shops.shopBannerPreview')}
                              fill
                              className='object-cover'
                            />
                          </div>
                          <p className='text-xs text-green-600 dark:text-green-400 break-all'>
                            URL: {formData.bannerUrl}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Shop Status */}
              <div>
                <Label htmlFor='edit-status'>{t('admin.shops.status')}</Label>
                <Select
                  value={formData.status}
                  onValueChange={value =>
                    setFormData({
                      ...formData,
                      status: value as
                        | 'active'
                        | 'inactive'
                        | 'suspended'
                        | 'banned',
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t('admin.shops.selectStatus')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='active'>{t('admin.active')}</SelectItem>
                    <SelectItem value='inactive'>
                      {t('admin.inactive')}
                    </SelectItem>
                    <SelectItem value='suspended'>
                      {t('admin.suspended')}
                    </SelectItem>
                    <SelectItem value='banned'>{t('admin.banned')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Admin Features */}
              <div className='space-y-4 p-4 border rounded-lg bg-blue-50 dark:bg-blue-900/20'>
                <h4 className='text-sm font-medium text-blue-800 dark:text-blue-200'>
                  🎯 {t('admin.shops.adminFeatures')}
                </h4>

                <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                  <div className='flex items-center space-x-2'>
                    <Switch
                      id='edit-isVerified'
                      checked={formData.isVerified}
                      onCheckedChange={checked =>
                        setFormData({ ...formData, isVerified: checked })
                      }
                    />
                    <Label htmlFor='edit-isVerified'>
                      ✅ {t('admin.shops.verifiedShop')}
                    </Label>
                  </div>

                  <div className='flex items-center space-x-2'>
                    <Switch
                      id='edit-isTopShop'
                      checked={formData.isTopShop}
                      onCheckedChange={checked =>
                        setFormData({ ...formData, isTopShop: checked })
                      }
                    />
                    <Label htmlFor='edit-isTopShop'>
                      ⭐ {t('admin.shops.topShop')}
                    </Label>
                  </div>
                </div>

                <p className='text-xs text-blue-600 dark:text-blue-400'>
                  {t('admin.shops.adminFeaturesHint')}
                </p>
              </div>

              <div className='flex justify-end gap-2 pt-4'>
                <Button
                  variant='outline'
                  onClick={() => {
                    setShowEditModal(false);
                    resetFormData();
                  }}
                >
                  {t('common.cancel')}
                </Button>
                <Button
                  onClick={handleEditShop}
                  disabled={
                    !formData.name.trim() || updateShopMutation.isPending
                  }
                >
                  {updateShopMutation.isPending
                    ? t('common.updating')
                    : t('admin.shops.updateShop')}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

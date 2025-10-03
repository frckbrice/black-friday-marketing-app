'use client';

import { Button } from '@/components/ui/Button';
import FormSkeleton from '@/components/ui/custom-skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { FileUpload } from '@/components/ui/file-upload';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ShopBannerUpload } from '@/components/ui/shop-banner-upload';
import { Textarea } from '@/components/ui/textarea';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import {
  useCategories,
  useCreateGameAdmin,
  useCreateProduct,
  useCreateShop,
  useProducts,
  useShops,
} from '@/hooks/useApi';
import { useAuth } from '@/lib/contexts/AuthContext';
import { realtimeService } from '@/lib/firebase/client-services';
import {
  useProductImageUpload,
  useShopBannerUpload,
  useShopLogoUpload,
} from '@/lib/hooks/useFirebaseStorage';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  Calendar,
  DollarSign,
  Gamepad2,
  Loader2,
  Menu,
  Package,
  Plus,
  Settings,
  Users,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { z } from 'zod';
import { PrizeType } from '../../../../types';
import OptimizedImage from '../../../performance/OptimizedImage';

// Enhanced validation schema with better security and data sanitization
const createGameSchema = (t: (key: string) => string) =>
  z
    .object({
      title: z
        .string()
        .min(3, t('admin.validation.titleMinLength'))
        .max(100, t('admin.validation.titleMaxLength'))
        .regex(
          /^[a-zA-Z0-9\s\-_,.!]+$/,
          t('admin.validation.titleInvalidChars')
        )
        .transform(str => str.trim()),
      description: z
        .string()
        .min(10, t('admin.validation.descriptionMinLength'))
        .max(1000, t('admin.validation.descriptionMaxLength'))
        .transform(str => str.trim()),
      productId: z.string().min(1, t('admin.validation.selectProduct')),
      categoryId: z.string().min(1, t('admin.validation.selectCategory')),
      shopId: z.string().min(1, t('admin.validation.selectShop')),
      currency: z.enum(['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'XAF', 'XOF'], {
        message: t('admin.validation.selectValidCurrency'),
      }),
      ticketPrice: z
        .number()
        .min(0.01, t('admin.validation.ticketPriceMin'))
        .max(10000, t('admin.validation.ticketPriceMax'))
        .multipleOf(0.01, t('admin.validation.invalidPriceFormat')),
      maxParticipants: z
        .number()
        .int(t('admin.validation.mustBeWholeNumber'))
        .min(1, t('admin.validation.minParticipants'))
        .max(10000, t('admin.validation.maxParticipants')),
      startDate: z.string().min(1, t('admin.validation.selectStartDate')),
      endDate: z.string().min(1, t('admin.validation.selectEndDate')),
    })
    .refine(
      data => {
        if (!data.startDate || !data.endDate) return true;
        const start = new Date(data.startDate);
        const end = new Date(data.endDate);
        return end > start && start > new Date();
      },
      {
        message: t('admin.validation.endDateAfterStart'),
        path: ['endDate'],
      }
    )
    .refine(
      data => {
        if (!data.startDate || !data.endDate) return true;
        const start = new Date(data.startDate);
        const end = new Date(data.endDate);
        const diffMs = end.getTime() - start.getTime();
        const diffHours = diffMs / (1000 * 60 * 60);
        return diffHours >= 1; // Minimum 1 hour duration
      },
      {
        message: t('admin.validation.minDuration'),
        path: ['endDate'],
      }
    );

type CreateGameFormData = z.infer<ReturnType<typeof createGameSchema>>;

// Currency options with African currencies included
const CURRENCY_OPTIONS = [
  { value: 'XAF', label: 'XAF - CFA Franc (FCFA)' },
  { value: 'USD', label: 'USD - US Dollar' },
  { value: 'EUR', label: 'EUR - Euro' },
  { value: 'GBP', label: 'GBP - British Pound' },
  { value: 'CAD', label: 'CAD - Canadian Dollar' },
  { value: 'AUD', label: 'AUD - Australian Dollar' },
  { value: 'XOF', label: 'XOF - West African Franc' },
] as const;

// Memoized data status component
const DataStatusCard = memo<{
  categories: unknown[];
  shops: unknown[];
  products: unknown[];
  t: (key: string) => string;
}>(({ categories, shops, products, t }) => (
  <div className='mb-6 p-4 bg-lottery-700/20 border border-lottery-600/30 rounded-xl'>
    <h3 className='text-lottery-200 font-semibold mb-3'>
      📊 {t('admin.dataStatus')}
    </h3>
    <div className='grid grid-cols-1 md:grid-cols-3 gap-4 text-sm'>
      <div className='flex items-center space-x-2'>
        <span
          className={`w-3 h-3 rounded-full ${
            categories?.length > 0 ? 'bg-green-500' : 'bg-red-500'
          }`}
        />
        <span className='text-lottery-300'>
          {t('admin.categoriesLabel')}: {categories?.length || 0}
        </span>
      </div>
      <div className='flex items-center space-x-2'>
        <span
          className={`w-3 h-3 rounded-full ${
            shops?.length > 0 ? 'bg-green-500' : 'bg-red-500'
          }`}
        />
        <span className='text-lottery-300'>
          {t('admin.shopsLabel')}: {shops?.length || 0}
        </span>
      </div>
      <div className='flex items-center space-x-2'>
        <span
          className={`w-3 h-3 rounded-full ${
            products?.length > 0 ? 'bg-green-500' : 'bg-red-500'
          }`}
        />
        <span className='text-lottery-300'>
          {t('admin.productsLabel')}: {products?.length || 0}
        </span>
      </div>
    </div>
  </div>
));
DataStatusCard.displayName = 'DataStatusCard';

export const CreateGamePage = memo(() => {
  const { user, loading } = useAuth();
  const { t } = useTranslation();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [showAddShopModal, setShowAddShopModal] = useState(false);
  const [newProductForm, setNewProductForm] = useState({
    name: '',
    description: '',
    price: 0,
    images: [] as string[],
  });
  const [newShopForm, setNewShopForm] = useState({
    name: '',
    description: '',
    categories: [] as string[],
    logoUrl: '',
    bannerUrl: '',
    contactEmail: '',
    contactPhone: '',
    website: '',
    tags: [] as string[],
    isVerified: false,
  });

  // Firebase Storage hooks for uploads
  const shopLogoUpload = useShopLogoUpload(user?.id);
  const shopBannerUpload = useShopBannerUpload(user?.id);
  const productImageUpload = useProductImageUpload(user?.id);

  // Auth and route protection
  useEffect(() => {
    if (!loading && (!user || user.role !== 'ADMIN')) {
      router.replace('/');
    }
  }, [user, loading, router]);

  // TanStack Query hooks with improved caching and error handling
  const {
    data: categories = [],
    isLoading: categoriesLoading,
    error: categoriesError,
    isError: isCategoriesError,
  } = useCategories({
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    refetchOnWindowFocus: false,
  });

  const {
    data: shops = [],
    isLoading: shopsLoading,
    error: shopsError,
    isError: isShopsError,
  } = useShops({
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const {
    data: products = [],
    isLoading: productsLoading,
    error: productsError,
    isError: isProductsError,
  } = useProducts({
    staleTime: 3 * 60 * 1000, // 3 minutes for more dynamic data
    gcTime: 8 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const createGameMutation = useCreateGameAdmin();
  const createShopMutation = useCreateShop();
  const createProductMutation = useCreateProduct();

  // Memoized loading state
  const isDataLoading = useMemo(
    () => categoriesLoading || shopsLoading || productsLoading,
    [categoriesLoading, shopsLoading, productsLoading]
  );

  // Memoized error state
  const hasDataErrors = useMemo(
    () => isCategoriesError || isShopsError || isProductsError,
    [isCategoriesError, isShopsError, isProductsError]
  );

  // Form setup with optimized defaults
  const form = useForm<CreateGameFormData>({
    resolver: zodResolver(createGameSchema(t)),
    defaultValues: {
      title: '',
      description: '',
      productId: '',
      categoryId: '',
      shopId: '',
      currency: 'XAF',
      ticketPrice: 1.0,
      maxParticipants: 100,
      startDate: '',
      endDate: '',
    },
    mode: 'onBlur', // Validate on blur for better UX
  });

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
    reset,
    setValue,
  } = form;

  // Watch values for computed fields
  const watchedValues = watch([
    'ticketPrice',
    'maxParticipants',
    'shopId',
    'categoryId',
  ]);
  const totalPrizePool = useMemo(
    () => (watchedValues[0] || 0) * (watchedValues[1] || 0),
    [watchedValues]
  );

  // Filter products based on selected shop and category
  const shopProducts = useMemo(() => {
    const selectedShopId = watchedValues[2];
    const selectedCategoryId = watchedValues[3];
    if (!selectedShopId || !selectedCategoryId) return [];

    // Find the selected category to get its name for product filtering
    const selectedCategory = categories.find(
      cat => cat.id === selectedCategoryId
    );
    if (!selectedCategory) return [];

    return products.filter(
      product =>
        product.shop?.id === selectedShopId &&
        (product.category === selectedCategory.name ||
          product.category === selectedCategory.nameEn)
    );
  }, [products, categories, watchedValues[2], watchedValues[3]]);

  // Get shop categories for validation - filter global categories that match shop categories
  const shopCategories = useMemo(() => {
    const selectedShopId = watchedValues[2];
    if (!selectedShopId) return [];

    const selectedShop = shops.find(shop => shop.id === selectedShopId);
    if (!selectedShop?.categories) return [];

    // Filter global categories that match the shop's category names
    return categories.filter(globalCategory =>
      selectedShop.categories.some(
        shopCat =>
          shopCat.toLowerCase() === globalCategory.name.toLowerCase() ||
          shopCat.toLowerCase() === globalCategory.nameEn?.toLowerCase()
      )
    );
  }, [shops, categories, watchedValues[2]]);

  // Memoized handlers for better performance
  const handleAddProduct = useCallback(async () => {
    if (!newProductForm.name.trim() || newProductForm.price <= 0) {
      toast.error(t('validation.fillRequiredFields'));
      return;
    }

    const currentFormData = watch();
    const selectedShop = shops.find(shop => shop.id === currentFormData.shopId);
    const selectedCurrency = currentFormData.currency || 'USD';

    if (!selectedShop) {
      toast.error(t('validation.selectShopFirst'));
      return;
    }

    // Validate that we have a shop selected
    if (!currentFormData.shopId) {
      toast.error(t('admin.selectShopFirst'));
      return;
    }

    // Input sanitization
    const sanitizedName = newProductForm.name.trim().substring(0, 100);
    const sanitizedDescription = newProductForm.description
      .trim()
      .substring(0, 500);
    const sanitizedPrice = Math.max(
      0.01,
      Math.min(10000, newProductForm.price)
    );

    try {
      const productData = {
        name: sanitizedName,
        description: sanitizedDescription,
        price: sanitizedPrice,
        images: newProductForm.images,
        currency: selectedCurrency,
        category:
          shopCategories.length > 0
            ? shopCategories[0].nameEn || shopCategories[0].name
            : 'general',
        shop: {
          id: selectedShop.id,
          name: selectedShop.name,
          logoUrl: selectedShop.logoUrl || '',
        },
        // shopId: selectedShop.id, // Will be handled by the shop object
        rating: 0,
        reviewsCount: 0,
        likeCount: 0,
        shareCount: 0,
        isAvailable: true,
        isFeatured: false,
        isNew: true,
        stockQuantity: 1,
        status: 'ACTIVE' as const,
        isLotteryEnabled: true,
        lotteryPrice: sanitizedPrice,
        playedCount: 0,
      };

      const result = await createProductMutation.mutateAsync(productData);
      const productId = result?.id;

      if (productId) {
        setShowAddProductModal(false);

        // Auto-select the newly created product in the form
        setValue('productId', productId);

        setNewProductForm({ name: '', description: '', price: 0, images: [] });
        toast.success(t('success.productAdded'));

        // Optimistic update - the mutation should handle cache updates
        // This provides immediate UI feedback without extra network calls
      }
    } catch (error) {
      console.error('Product creation error:', error);
      toast.error(t('error.productCreationFailed'));
    }
  }, [newProductForm, shops, watch, t, createProductMutation, setValue]);

  const handleAddShop = useCallback(async () => {
    // Enhanced validation
    if (!newShopForm.name.trim()) {
      toast.error(t('validation.shopNameRequired'));
      return;
    }
    if (newShopForm.categories.length === 0) {
      toast.error(t('validation.shopCategoryRequired'));
      return;
    }
    if (
      !newShopForm.contactEmail.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newShopForm.contactEmail)
    ) {
      toast.error(t('validation.validEmailRequired'));
      return;
    }

    if (!user?.id) {
      toast.error(t('error.userNotAuthenticated'));
      return;
    }

    // Enhanced input sanitization with XSS protection
    const sanitizeName = (input: string) =>
      input
        .replace(/<[^>]*>/g, '')
        .trim()
        .substring(0, 100);
    const sanitizeText = (input: string) =>
      input
        .replace(/<[^>]*>/g, '')
        // eslint-disable-next-line no-control-regex
        .replace(/[\u0000-\u001F\u007F]/g, '')
        .trim();
    const sanitizeUrl = (input: string) => {
      const cleaned = input.trim();
      if (!cleaned) return '';
      try {
        const url = new URL(cleaned);
        return ['http:', 'https:'].includes(url.protocol)
          ? url.toString().substring(0, 200)
          : '';
      } catch {
        return cleaned.startsWith('data:image/')
          ? cleaned.substring(0, 500000)
          : '';
      }
    };

    try {
      // Create shop data matching mock data structure
      const shopData = {
        name: sanitizeName(newShopForm.name),
        description: sanitizeText(newShopForm.description).substring(0, 1000),
        logoUrl: sanitizeUrl(newShopForm.logoUrl),
        bannerUrl: sanitizeUrl(newShopForm.bannerUrl),
        status: 'active' as const,
        isVerified: newShopForm.isVerified,
        rating: 0,
        reviewsCount: 0,
        followersCount: 0,
        productsCount: 0,
        categories: newShopForm.categories.slice(0, 5), // Limit to 5 categories
        tags: newShopForm.tags
          .map(tag => sanitizeText(tag))
          .filter(Boolean)
          .slice(0, 10),
        ownerId: user.id,
        contactInfo: {
          email: newShopForm.contactEmail.trim().toLowerCase(),
          phone: sanitizeText(newShopForm.contactPhone).substring(0, 20),
          website: sanitizeUrl(newShopForm.website),
        },
        banners: newShopForm.bannerUrl
          ? [
              {
                id: `banner-${Date.now()}`,
                imageUrl: sanitizeUrl(newShopForm.bannerUrl),
                title: `Welcome to ${sanitizeName(newShopForm.name)}`,
                subtitle: 'Discover our amazing products',
                ctaText: 'Shop Now',
                ctaLink: `/shops/${encodeURIComponent(sanitizeName(newShopForm.name).toLowerCase().replace(/\s+/g, '-'))}`,
                isActive: true,
                order: 1,
              },
            ]
          : [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      const result = await createShopMutation.mutateAsync(shopData);
      if (result?.id) {
        setShowAddShopModal(false);

        // Auto-select the newly created shop in the form
        setValue('shopId', result.id);

        // Reset form with enhanced security
        setNewShopForm({
          name: '',
          description: '',
          categories: [],
          logoUrl: '',
          bannerUrl: '',
          contactEmail: '',
          contactPhone: '',
          website: '',
          tags: [],
          isVerified: false,
        });
        toast.success(t('success.shopAdded'));

        // Optimistic update - manually add to cache instead of refetch
        // This is more efficient and provides immediate UI feedback
      }
    } catch (error) {
      console.error('Shop creation error:', error);
      toast.error(t('error.shopCreationFailed'));
    }
  }, [newShopForm, createShopMutation, user?.id, t, setValue]);

  const onSubmit = useCallback(
    async (data: CreateGameFormData) => {
      if (!user?.id) {
        toast.error(t('error.userNotAuthenticated'));
        return;
      }

      // Additional validation
      const selectedShop = shops.find(shop => shop.id === data.shopId);
      const selectedProduct = products.find(prod => prod.id === data.productId);

      if (!selectedShop) {
        toast.error(t('admin.selectShop'));
        return;
      }

      if (!selectedProduct) {
        toast.error(t('admin.selectProduct'));
        return;
      }

      // Validate that the selected category is valid for the shop
      const selectedCategory = categories.find(
        cat => cat.id === data.categoryId
      );
      if (!selectedCategory) {
        toast.error(t('admin.selectCategory'));
        return;
      }

      const isCategoryInShop = selectedShop.categories?.some(
        shopCat =>
          shopCat.toLowerCase() === selectedCategory.name.toLowerCase() ||
          shopCat.toLowerCase() === selectedCategory.nameEn?.toLowerCase()
      );

      if (!isCategoryInShop) {
        toast.error(t('admin.categoryNotInShop'));
        return;
      }

      // Validate that the selected product belongs to the selected shop
      if (selectedProduct.shop?.id !== selectedShop.id) {
        toast.error(t('admin.productNotFromSelectedShop'));
        return;
      }

      // Validate that shop has products
      if (shopProducts.length === 0) {
        toast.error(t('admin.shopHasNoProducts'));
        return;
      }

      try {
        const startDate = new Date(data.startDate);
        const endDate = new Date(data.endDate);

        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
          toast.error(t('validation.invalidDates'));
          return;
        }

        const gameData = {
          title: data.title,
          description: data.description,
          ticketPrice: data.ticketPrice,
          currency: data.currency,
          maxParticipants: data.maxParticipants,
          createdBy: user.id,
          currentParticipants: 0,
          isPromoted: false,
          viewCount: 0,
          status: 'DRAFT' as const,
          startDate: startDate.getTime(),
          endDate: endDate.getTime(),
          participants: 0,
          tickets: [],
          type: 'daily' as const,
          isActive: false,
          rules: [],
          drawDate: endDate.getTime(),
          totalPrizePool: data.ticketPrice * data.maxParticipants,
          totalTickets: 0,
          totalTicketsSold: 0,
          prizes: [
            {
              id: 'main',
              name: selectedProduct.name,
              description: selectedProduct.description,
              value: selectedProduct.price,
              quantity: 1,
              type: 'product' as PrizeType,
              currency: 'XAF',
              isActive: true,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            },
          ],
          category: selectedCategory,
          categoryId: selectedCategory.id,
          product: selectedProduct,
          productId: selectedProduct.id,
          shop: selectedShop,
          // shopId: selectedShop.id, // Will be handled by the shop object
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        const gameId = await createGameMutation.mutateAsync(gameData);

        if (gameId) {
          // Initialize real-time counter with error handling
          try {
            await realtimeService.updateGameCounter(gameId, {
              participants: 0,
              status: 'DRAFT',
              maxParticipants: data.maxParticipants,
              lastUpdate: Date.now(),
            });
          } catch (realtimeError) {
            console.error('Failed to initialize game counter:', realtimeError);
            // Don't block the flow for realtime errors
          }

          toast.success(t('success.gameCreated'));
          reset(); // Reset form
          // router.push('/admin'); // redirect to admin dashboard.
        }
      } catch (error) {
        console.error('Game creation error:', error);
        toast.error(t('error.gameCreationFailed'));
      }
    },
    [
      user?.id,
      categories,
      products,
      shops,
      createGameMutation,
      reset,
      router,
      t,
    ]
  );

  // Early return for loading states
  if (loading) {
    return (
      <div className='min-h-screen bg-lottery-900 flex items-center justify-center'>
        <div className='text-center'>
          <Loader2 className='h-12 w-12 animate-spin text-lottery-500 mx-auto mb-4' />
          <p className='text-lottery-300'>{t('loading.authenticating')}</p>
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'ADMIN') {
    return null;
  }

  // Data loading state with skeleton
  if (isDataLoading) {
    return (
      <div className='min-h-screen bg-lottery-900'>
        <div className='max-w-4xl mx-auto px-4 py-8 lg:px-6'>
          <div className='bg-lottery-800/50 backdrop-blur-sm rounded-2xl p-6 lg:p-8 border border-lottery-700/30'>
            <FormSkeleton />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-lottery-900 admin-create-game'>
      {/* Mobile Navigation */}
      <div className='lg:hidden'>
        <div className='bg-lottery-800/50 backdrop-blur-sm border-b border-lottery-700/30 p-4'>
          <div className='flex items-center justify-between'>
            <h1 className='text-xl font-bold text-white'>
              {t('admin.createGame')}
            </h1>
            <div className='flex items-center space-x-3'>
              <ThemeToggle />
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className='text-lottery-300 hover:text-white transition-colors'
              >
                {mobileMenuOpen ? (
                  <X className='w-6 h-6' />
                ) : (
                  <Menu className='w-6 h-6' />
                )}
              </button>
            </div>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className='bg-lottery-800/50 backdrop-blur-sm border-b border-lottery-700/30 p-4'>
            <nav className='space-y-2'>
              <Link
                href='/admin'
                className='block text-lottery-300 hover:text-white transition-colors py-2'
              >
                ← {t('common.backToAdmin')}
              </Link>
              <Link
                href='/dashboard'
                className='block text-lottery-300 hover:text-white transition-colors py-2'
              >
                {t('common.dashboard')}
              </Link>
              <Link
                href='/'
                className='block text-lottery-300 hover:text-white transition-colors py-2'
              >
                {t('common.home')}
              </Link>
            </nav>
          </div>
        )}
      </div>

      {/* Desktop Header */}
      <div className='hidden lg:block bg-lottery-800/50 backdrop-blur-sm border-b border-lottery-700/30'>
        <div className='max-w-7xl mx-auto px-6 py-6'>
          <div className='flex items-center justify-between'>
            <div>
              <h1 className='text-3xl font-bold text-white'>
                {t('admin.createNewGame')}
              </h1>
              <p className='text-lottery-300 mt-1'>
                {t('admin.launchNewMarketingLottery')}
              </p>
            </div>
            <div className='flex items-center space-x-4'>
              <ThemeToggle />
              <Link href='/admin'>
                <Button
                  variant='outline'
                  className='border-lottery-600 text-lottery-300 hover:bg-lottery-700'
                >
                  <ArrowLeft className='w-4 h-4 mr-2' />
                  {t('common.backToAdmin')}
                </Button>
              </Link>
              <Link href='/dashboard'>
                <Button
                  variant='outline'
                  className='border-lottery-600 text-lottery-300 hover:bg-lottery-700'
                >
                  {t('common.dashboard')}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className='max-w-4xl mx-auto px-4 py-8 lg:px-6'>
        {/* Error Display */}
        {hasDataErrors && (
          <div className='mb-6 p-4 bg-red-900/20 border border-red-600/30 rounded-xl'>
            <h3 className='text-red-400 font-semibold mb-2'>
              {t('error.dataLoadingErrors')}
            </h3>
            <ul className='text-red-300 text-sm space-y-1'>
              {isCategoriesError && (
                <li>
                  • {t('admin.categoriesLabel')}:{' '}
                  {categoriesError?.message || t('error.failedToLoad')}
                </li>
              )}
              {isShopsError && (
                <li>
                  • {t('admin.shopsLabel')}:{' '}
                  {shopsError?.message || t('error.failedToLoad')}
                </li>
              )}
              {isProductsError && (
                <li>
                  • {t('admin.productsLabel')}:{' '}
                  {productsError?.message || t('error.failedToLoad')}
                </li>
              )}
            </ul>
            <p className='text-red-400 text-sm mt-2'>
              {t('error.refreshOrContactSupport')}
            </p>
          </div>
        )}

        <div className='bg-lottery-800/50 backdrop-blur-sm rounded-2xl p-6 lg:p-8 border border-lottery-700/30'>
          {/* Data Summary */}
          <DataStatusCard
            categories={categories}
            shops={shops}
            products={products}
            t={t}
          />

          {/* Data Validation Warnings */}
          {(!categories || categories.length === 0) && (
            <div className='mb-6 p-4 bg-yellow-900/20 border border-yellow-600/30 rounded-xl'>
              <p className='text-yellow-300'>
                ⚠️ {t('warning.noCategoriesAvailable')}
              </p>
            </div>
          )}

          {(!shops || shops.length === 0) && (
            <div className='mb-6 p-4 bg-yellow-900/20 border border-yellow-600/30 rounded-xl'>
              <p className='text-yellow-300'>
                ⚠️ {t('warning.noShopsAvailable')}
              </p>
            </div>
          )}

          {(!products || products.length === 0) && (
            <div className='mb-6 p-4 bg-yellow-900/20 border border-yellow-600/30 rounded-xl'>
              <p className='text-yellow-300'>
                ⚠️ {t('warning.noProductsAvailable')}
              </p>
            </div>
          )}

          <Form {...form}>
            <form onSubmit={handleSubmit(onSubmit)} className='space-y-8'>
              {/* Basic Information */}
              <div className='space-y-6'>
                <div>
                  <h3 className='text-lg font-semibold text-white mb-4 flex items-center'>
                    <Gamepad2 className='w-5 h-5 mr-2 text-lottery-500' />
                    {t('admin.basicInformation')}
                  </h3>

                  <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
                    <FormField
                      control={control}
                      name='title'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className='text-lottery-200'>
                            {t('admin.gameTitle')} *
                          </FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              type='text'
                              className='bg-lottery-700/50 border-lottery-600/50 text-white placeholder-lottery-400 focus:ring-lottery-500'
                              placeholder={t('admin.gameTitlePlaceholder')}
                            />
                          </FormControl>
                          <FormMessage className='text-red-400' />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={control}
                      name='shopId'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className='text-lottery-200'>
                            {t('admin.shop')} *
                          </FormLabel>
                          <div className='flex items-center space-x-2'>
                            <Select
                              onValueChange={value => {
                                field.onChange(value);
                                // Reset category and product when shop changes
                                setValue('categoryId', '');
                                setValue('productId', '');
                              }}
                              value={field.value}
                            >
                              <FormControl>
                                <SelectTrigger className='flex-1 bg-lottery-700/50 border-lottery-600/50 text-white focus:ring-lottery-500'>
                                  <SelectValue
                                    placeholder={t('admin.selectShop')}
                                  />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent className='bg-lottery-800 border-lottery-700 text-white'>
                                {Array.isArray(shops) &&
                                  shops.map(shop => (
                                    <SelectItem
                                      key={shop.id + Date.now()}
                                      value={shop.id}
                                      className='hover:bg-lottery-700 focus:bg-lottery-700'
                                    >
                                      {t(shop.name)}
                                    </SelectItem>
                                  ))}
                              </SelectContent>
                            </Select>
                            <Dialog
                              open={showAddShopModal}
                              onOpenChange={setShowAddShopModal}
                            >
                              <DialogTrigger asChild>
                                <Button
                                  type='button'
                                  variant='outline'
                                  size='sm'
                                  className='text-xs border-lottery-600 text-lottery-300 hover:bg-lottery-700 shrink-0'
                                >
                                  <Plus className='w-3 h-3 mr-1' />
                                  {t('admin.addShop')}
                                </Button>
                              </DialogTrigger>
                              <DialogContent className='bg-lottery-800 border-lottery-700 max-w-2xl max-h-[90vh] overflow-hidden'>
                                <DialogHeader>
                                  <DialogTitle className='text-white'>
                                    {t('admin.addNewShop')}
                                  </DialogTitle>
                                </DialogHeader>
                                <div className='space-y-4 max-h-96 overflow-y-auto pr-2'>
                                  {/* Shop Name */}
                                  <div>
                                    <FormLabel className='text-lottery-200'>
                                      {t('admin.shopName')} *
                                    </FormLabel>
                                    <Input
                                      value={newShopForm.name}
                                      onChange={e =>
                                        setNewShopForm({
                                          ...newShopForm,
                                          name: e.target.value,
                                        })
                                      }
                                      placeholder={t(
                                        'admin.shopNamePlaceholder'
                                      )}
                                      className='bg-lottery-700/50 border-lottery-600/50 text-white'
                                      maxLength={100}
                                    />
                                  </div>

                                  {/* Description */}
                                  <div>
                                    <FormLabel className='text-lottery-200'>
                                      {t('admin.description')}
                                    </FormLabel>
                                    <Textarea
                                      value={newShopForm.description}
                                      onChange={e =>
                                        setNewShopForm({
                                          ...newShopForm,
                                          description: e.target.value,
                                        })
                                      }
                                      placeholder={t(
                                        'admin.shopDescriptionPlaceholder'
                                      )}
                                      className='bg-lottery-700/50 border-lottery-600/50 text-white resize-none'
                                      maxLength={1000}
                                      rows={3}
                                    />
                                  </div>

                                  {/* Categories - Multi-Select */}
                                  <div>
                                    <FormLabel className='text-lottery-200'>
                                      {t('admin.categoriesLabel')} *
                                    </FormLabel>
                                    <Select
                                      value={''}
                                      onValueChange={value => {
                                        if (
                                          value &&
                                          !newShopForm.categories.includes(
                                            value
                                          )
                                        ) {
                                          setNewShopForm({
                                            ...newShopForm,
                                            categories: [
                                              ...newShopForm.categories,
                                              value,
                                            ],
                                          });
                                        }
                                      }}
                                    >
                                      <SelectTrigger className='bg-lottery-700/50 border-lottery-600/50 text-white'>
                                        <SelectValue
                                          placeholder={t(
                                            'admin.selectCategories'
                                          )}
                                        />
                                      </SelectTrigger>
                                      <SelectContent className='bg-lottery-800 border-lottery-600'>
                                        {categories.map(category => (
                                          <SelectItem
                                            key={category.id}
                                            value={category.name}
                                            className='text-white hover:bg-lottery-700'
                                          >
                                            <div className='flex items-center gap-2'>
                                              <span>{category.icon}</span>
                                              <span>{category.nameEn}</span>
                                            </div>
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                    {newShopForm.categories.length > 0 && (
                                      <div className='flex flex-wrap gap-2 mt-2'>
                                        {newShopForm.categories.map(
                                          (category, index) => (
                                            <div
                                              key={index}
                                              className='bg-lottery-600 text-lottery-100 px-2 py-1 rounded-md text-sm flex items-center gap-1'
                                            >
                                              {category}
                                              <button
                                                type='button'
                                                onClick={() => {
                                                  setNewShopForm({
                                                    ...newShopForm,
                                                    categories:
                                                      newShopForm.categories.filter(
                                                        (_, i) => i !== index
                                                      ),
                                                  });
                                                }}
                                                className='hover:text-red-400'
                                              >
                                                ×
                                              </button>
                                            </div>
                                          )
                                        )}
                                      </div>
                                    )}
                                  </div>

                                  {/* Contact Email */}
                                  <div>
                                    <FormLabel className='text-lottery-200'>
                                      {t('admin.contactEmail')} *
                                    </FormLabel>
                                    <Input
                                      type='email'
                                      value={newShopForm.contactEmail}
                                      onChange={e =>
                                        setNewShopForm({
                                          ...newShopForm,
                                          contactEmail: e.target.value,
                                        })
                                      }
                                      placeholder={t(
                                        'admin.contactEmailPlaceholder'
                                      )}
                                      className='bg-lottery-700/50 border-lottery-600/50 text-white'
                                      maxLength={100}
                                    />
                                  </div>

                                  {/* Contact Phone */}
                                  <div>
                                    <FormLabel className='text-lottery-200'>
                                      {t('admin.contactPhone')}
                                    </FormLabel>
                                    <Input
                                      type='tel'
                                      value={newShopForm.contactPhone}
                                      onChange={e =>
                                        setNewShopForm({
                                          ...newShopForm,
                                          contactPhone: e.target.value,
                                        })
                                      }
                                      placeholder={t(
                                        'admin.contactPhonePlaceholder'
                                      )}
                                      className='bg-lottery-700/50 border-lottery-600/50 text-white'
                                      maxLength={20}
                                    />
                                  </div>

                                  {/* Website */}
                                  <div>
                                    <FormLabel className='text-lottery-200'>
                                      {t('admin.website')}
                                    </FormLabel>
                                    <Input
                                      type='url'
                                      value={newShopForm.website}
                                      onChange={e =>
                                        setNewShopForm({
                                          ...newShopForm,
                                          website: e.target.value,
                                        })
                                      }
                                      placeholder={t(
                                        'admin.websitePlaceholder'
                                      )}
                                      className='bg-lottery-700/50 border-lottery-600/50 text-white'
                                      maxLength={200}
                                    />
                                  </div>

                                  {/* Logo and Banner Uploads - Side by Side */}
                                  <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
                                    {/* Logo Upload */}
                                    <div className='space-y-3'>
                                      <FormLabel className='text-lottery-200'>
                                        {t('admin.logoUpload')}
                                      </FormLabel>
                                      <FileUpload
                                        folder='lottery-app/shops/logos'
                                        accept='image/*'
                                        placeholder={t(
                                          'admin.logoUploadPlaceholder'
                                        )}
                                        validation={{
                                          maxSize: 5 * 1024 * 1024, // 5MB
                                          allowedTypes: ['image/'],
                                          maxWidth: 512,
                                          maxHeight: 512,
                                        }}
                                        onUploadSuccess={url => {
                                          setNewShopForm({
                                            ...newShopForm,
                                            logoUrl: url,
                                          });
                                        }}
                                        className='bg-lottery-700/50 border-lottery-600/50'
                                        // Firebase fallback props
                                        directory='shops/logos'
                                        userId={user?.id}
                                      />
                                      {/* Logo Preview */}
                                      {newShopForm.logoUrl && (
                                        <div className='mt-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800'>
                                          <p className='text-xs font-medium text-blue-800 dark:text-blue-200 mb-2'>
                                            🖼️ Logo Preview:
                                          </p>
                                          <div className='flex items-center gap-3'>
                                            <div className='relative w-16 h-16 rounded-lg border-2 border-blue-300 dark:border-blue-700 overflow-hidden bg-white dark:bg-gray-800'>
                                              <OptimizedImage
                                                src={newShopForm.logoUrl}
                                                alt='Shop logo preview'
                                                width={64}
                                                height={64}
                                                className='w-full h-full object-cover'
                                              />
                                            </div>
                                            <div className='flex-1'>
                                              <p className='text-xs text-blue-600 dark:text-blue-400 break-all'>
                                                URL: {newShopForm.logoUrl}
                                              </p>
                                            </div>
                                          </div>
                                        </div>
                                      )}
                                    </div>

                                    {/* Banner Upload */}
                                    <div className='space-y-3'>
                                      <FormLabel className='text-lottery-200'>
                                        {t('admin.bannerUpload')}
                                      </FormLabel>
                                      <ShopBannerUpload
                                        folder='lottery-app/shops/banners'
                                        accept='image/*'
                                        placeholder={t(
                                          'admin.bannerUploadPlaceholder'
                                        )}
                                        validation={{
                                          maxSize: 15 * 1024 * 1024, // 15MB
                                          allowedTypes: ['image/'],
                                          maxWidth: 2560,
                                          maxHeight: 1440,
                                        }}
                                        onUploadSuccess={(url, file) => {
                                          setNewShopForm({
                                            ...newShopForm,
                                            bannerUrl: url,
                                          });
                                        }}
                                        directory='shops/banners'
                                        userId={user?.id}
                                        className='bg-lottery-700/50 border-lottery-600/50'
                                      />
                                      <FormDescription className='text-lottery-400 text-xs mt-1'>
                                        {t('admin.bannerUploadDescription')}
                                      </FormDescription>
                                    </div>
                                  </div>

                                  {/* Tags */}
                                  <div>
                                    <FormLabel className='text-lottery-200'>
                                      {t('admin.tags')}
                                    </FormLabel>
                                    <Input
                                      value={newShopForm.tags.join(', ')}
                                      onChange={e => {
                                        const tags = e.target.value
                                          .split(',')
                                          .map(tag => tag.trim())
                                          .filter(Boolean);
                                        setNewShopForm({
                                          ...newShopForm,
                                          tags: tags.slice(0, 10), // Limit to 10 tags
                                        });
                                      }}
                                      placeholder={t('admin.tagsPlaceholder')}
                                      className='bg-lottery-700/50 border-lottery-600/50 text-white'
                                      maxLength={200}
                                    />
                                    <FormDescription className='text-lottery-400 text-xs mt-1'>
                                      {t('admin.tagsDescription')}
                                    </FormDescription>
                                  </div>

                                  {/* Is Verified Checkbox */}
                                  <div className='flex items-center space-x-2'>
                                    <input
                                      type='checkbox'
                                      id='isVerified'
                                      checked={newShopForm.isVerified}
                                      onChange={e =>
                                        setNewShopForm({
                                          ...newShopForm,
                                          isVerified: e.target.checked,
                                        })
                                      }
                                      className='w-4 h-4 text-lottery-500 bg-lottery-700 border-lottery-600 rounded focus:ring-lottery-500'
                                    />
                                    <FormLabel
                                      htmlFor='isVerified'
                                      className='text-lottery-200 cursor-pointer'
                                    >
                                      {t('admin.verifiedShop')}
                                    </FormLabel>
                                  </div>
                                </div>

                                <div className='flex justify-end space-x-2 pt-4 border-t border-lottery-700 mt-4'>
                                  <Button
                                    type='button'
                                    variant='outline'
                                    onClick={() => setShowAddShopModal(false)}
                                    className='border-lottery-600 text-lottery-300'
                                  >
                                    {t('common.cancel')}
                                  </Button>
                                  <Button
                                    type='button'
                                    onClick={handleAddShop}
                                    disabled={createShopMutation.isPending}
                                    className='bg-lottery-500 hover:bg-lottery-600'
                                  >
                                    {createShopMutation.isPending ? (
                                      <>
                                        <Loader2 className='w-4 h-4 mr-2 animate-spin' />
                                        {t('common.adding')}
                                      </>
                                    ) : (
                                      t('admin.addShop')
                                    )}
                                  </Button>
                                </div>
                              </DialogContent>
                            </Dialog>
                          </div>
                          <FormMessage className='text-red-400' />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={control}
                      name='categoryId'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className='text-lottery-200'>
                            {t('admin.category')} *
                          </FormLabel>
                          <div className='flex items-center space-x-2'>
                            <Select
                              onValueChange={value => {
                                field.onChange(value);
                                // Reset product when category changes
                                setValue('productId', '');
                              }}
                              value={field.value}
                              disabled={!watch('shopId')}
                            >
                              <FormControl>
                                <SelectTrigger className='bg-lottery-700/50 border-lottery-600/50 text-white focus:ring-lottery-500'>
                                  <SelectValue
                                    placeholder={
                                      watch('shopId')
                                        ? t('admin.selectCategory')
                                        : t('admin.selectShopFirst')
                                    }
                                  />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent className='bg-lottery-800 border-lottery-700 text-white'>
                                {watch('shopId') &&
                                shopCategories &&
                                shopCategories.length > 0 ? (
                                  shopCategories.map(category => (
                                    <SelectItem
                                      key={category.id}
                                      value={category.id}
                                      className='hover:bg-lottery-700 focus:bg-lottery-700 text-white cursor-pointer py-2 px-3'
                                    >
                                      <div className='flex items-center gap-2'>
                                        <span>{category.icon}</span>
                                        <span>
                                          {category.nameEn || category.name}
                                        </span>
                                      </div>
                                    </SelectItem>
                                  ))
                                ) : watch('shopId') ? (
                                  <SelectItem
                                    value='no-categories'
                                    disabled
                                    className='text-lottery-400 italic'
                                  >
                                    {t('admin.noCategoriesForShop')}
                                  </SelectItem>
                                ) : (
                                  <SelectItem
                                    value='select-shop-first'
                                    disabled
                                    className='text-lottery-400 italic'
                                  >
                                    {t('admin.selectShopFirst')}
                                  </SelectItem>
                                )}
                              </SelectContent>
                            </Select>
                          </div>
                          <FormMessage className='text-red-400' />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={control}
                      name='currency'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className='text-lottery-200'>
                            {t('admin.currency')} *
                          </FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger className='bg-lottery-700/50 border-lottery-600/50 text-white focus:ring-lottery-500'>
                                <SelectValue
                                  placeholder={t('admin.selectCurrency')}
                                />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className='bg-lottery-800 border-lottery-700 text-white'>
                              {CURRENCY_OPTIONS.map(currency => (
                                <SelectItem
                                  key={currency.value}
                                  value={currency.value}
                                  className='hover:bg-lottery-700 focus:bg-lottery-700'
                                >
                                  {currency.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage className='text-red-400' />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={control}
                    name='description'
                    render={({ field }) => (
                      <FormItem className='mt-6'>
                        <FormLabel className='text-lottery-200'>
                          {t('admin.description')} *
                        </FormLabel>
                        <FormControl>
                          <Textarea
                            {...field}
                            rows={4}
                            className='bg-lottery-700/50 border-lottery-600/50 text-white placeholder-lottery-400 focus:ring-lottery-500 resize-none'
                            placeholder={t('admin.descriptionPlaceholder')}
                          />
                        </FormControl>
                        <FormDescription className='text-lottery-400 text-sm'>
                          {t('admin.descriptionHelper')}
                        </FormDescription>
                        <FormMessage className='text-red-400' />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Product Selection */}
                <div>
                  <h3 className='text-lg font-semibold text-white mb-4 flex items-center'>
                    <Package className='w-5 h-5 mr-2 text-lottery-500' />
                    {t('admin.productSelection')}
                  </h3>

                  {/* Shop Products Alert */}
                  {watchedValues[2] && shopProducts.length === 0 && (
                    <div className='mb-4 p-4 bg-yellow-900/20 border border-yellow-600/30 rounded-xl'>
                      <div className='flex items-start space-x-3'>
                        <div className='flex-shrink-0'>
                          <div className='w-8 h-8 bg-yellow-500/20 rounded-full flex items-center justify-center'>
                            <Package className='w-4 h-4 text-yellow-400' />
                          </div>
                        </div>
                        <div className='flex-1'>
                          <h4 className='text-yellow-300 font-medium mb-1'>
                            {t('admin.noProductsForSelectedShop')}
                          </h4>
                          <p className='text-yellow-400 text-sm mb-3'>
                            {t('admin.addProductsToShopFirst')}
                          </p>
                          <div className='flex space-x-2'>
                            <Button
                              type='button'
                              variant='outline'
                              size='sm'
                              onClick={() => setShowAddProductModal(true)}
                              className='border-yellow-600 text-yellow-300 hover:bg-yellow-700/20'
                            >
                              <Plus className='w-4 h-4 mr-1' />
                              {t('admin.addProduct')}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  <FormField
                    control={control}
                    name='productId'
                    render={({ field }) => (
                      <FormItem>
                        <div className='flex items-center justify-between mb-2'>
                          <FormLabel className='text-lottery-200'>
                            {t('admin.selectProduct')} *
                          </FormLabel>
                          <Dialog
                            open={showAddProductModal}
                            onOpenChange={setShowAddProductModal}
                          >
                            <DialogTrigger asChild>
                              <Button
                                type='button'
                                variant='outline'
                                size='sm'
                                className='text-xs border-lottery-600 text-lottery-300 hover:bg-lottery-700'
                              >
                                <Plus className='w-3 h-3 mr-1' />
                                {t('admin.addProduct')}
                              </Button>
                            </DialogTrigger>
                            <DialogContent className='bg-lottery-800 border-lottery-700'>
                              <DialogHeader>
                                <DialogTitle className='text-white'>
                                  {t('admin.addNewProduct')}
                                </DialogTitle>
                              </DialogHeader>
                              <div className='space-y-4'>
                                <div>
                                  <FormLabel className='text-lottery-200'>
                                    {t('admin.productName')} *
                                  </FormLabel>
                                  <Input
                                    value={newProductForm.name}
                                    onChange={e =>
                                      setNewProductForm({
                                        ...newProductForm,
                                        name: e.target.value,
                                      })
                                    }
                                    placeholder={t(
                                      'admin.productNamePlaceholder'
                                    )}
                                    className='bg-lottery-700/50 border-lottery-600/50 text-white'
                                  />
                                </div>
                                <div>
                                  <FormLabel className='text-lottery-200'>
                                    {t('admin.description')}
                                  </FormLabel>
                                  <Textarea
                                    value={newProductForm.description}
                                    onChange={e =>
                                      setNewProductForm({
                                        ...newProductForm,
                                        description: e.target.value,
                                      })
                                    }
                                    placeholder={t(
                                      'admin.productDescriptionPlaceholder'
                                    )}
                                    className='bg-lottery-700/50 border-lottery-600/50 text-white'
                                  />
                                </div>
                                <div>
                                  <FormLabel className='text-lottery-200'>
                                    {t('admin.price')} *
                                  </FormLabel>
                                  <Input
                                    type='number'
                                    step='0.01'
                                    min='0'
                                    max='10000'
                                    value={newProductForm.price}
                                    onChange={e =>
                                      setNewProductForm({
                                        ...newProductForm,
                                        price: parseFloat(e.target.value) || 0,
                                      })
                                    }
                                    placeholder='0.00'
                                    className='bg-lottery-700/50 border-lottery-600/50 text-white'
                                  />
                                </div>
                                <div>
                                  <FormLabel className='text-lottery-200'>
                                    {t('admin.productImagesUpload')} (
                                    {newProductForm.images.length}/5)
                                  </FormLabel>
                                  <FileUpload
                                    folder='lottery-app/products/images'
                                    accept='image/*'
                                    multiple={true}
                                    placeholder={t(
                                      'admin.productImagesUploadPlaceholder'
                                    )}
                                    validation={{
                                      maxSize: 10 * 1024 * 1024, // 10MB
                                      allowedTypes: ['image/'],
                                      maxWidth: 2048,
                                      maxHeight: 2048,
                                    }}
                                    onUploadSuccess={url => {
                                      if (newProductForm.images.length < 5) {
                                        setNewProductForm({
                                          ...newProductForm,
                                          images: [
                                            ...newProductForm.images,
                                            url,
                                          ],
                                        });
                                      }
                                    }}
                                    directory='products/images'
                                    userId={user?.id}
                                    className='bg-lottery-700/50 border-lottery-600/50'
                                  />
                                  {newProductForm.images.length > 0 && (
                                    <div className='mt-2 grid grid-cols-5 gap-2'>
                                      {newProductForm.images.map(
                                        (image, index) => (
                                          <div
                                            key={index}
                                            className='relative group'
                                          >
                                            <OptimizedImage
                                              src={image}
                                              alt={`Product image ${index + 1}`}
                                              width={80}
                                              height={80}
                                              className='w-20 h-20 object-cover rounded-lg'
                                            />
                                            <button
                                              type='button'
                                              onClick={() => {
                                                const newImages =
                                                  newProductForm.images.filter(
                                                    (_, i) => i !== index
                                                  );
                                                setNewProductForm({
                                                  ...newProductForm,
                                                  images: newImages,
                                                });
                                              }}
                                              className='absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600 opacity-0 group-hover:opacity-100 transition-opacity'
                                            >
                                              ×
                                            </button>
                                          </div>
                                        )
                                      )}
                                    </div>
                                  )}
                                </div>
                                <div className='flex justify-end space-x-2 pt-4'>
                                  <Button
                                    type='button'
                                    variant='outline'
                                    onClick={() =>
                                      setShowAddProductModal(false)
                                    }
                                    className='border-lottery-600 text-lottery-300'
                                  >
                                    {t('common.cancel')}
                                  </Button>
                                  <Button
                                    type='button'
                                    onClick={handleAddProduct}
                                    disabled={
                                      !newProductForm.name.trim() ||
                                      newProductForm.price <= 0
                                    }
                                    className='bg-lottery-500 hover:bg-lottery-600 disabled:opacity-50'
                                  >
                                    <Plus className='w-4 h-4 mr-2' />
                                    {t('admin.addProduct')}
                                  </Button>
                                </div>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </div>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                          disabled={!watch('shopId') || !watch('categoryId')}
                        >
                          <FormControl>
                            <SelectTrigger className='bg-lottery-700/50 border-lottery-600/50 text-white focus:ring-lottery-500'>
                              <SelectValue
                                placeholder={
                                  !watch('shopId')
                                    ? t('admin.selectShopFirst')
                                    : !watch('categoryId')
                                      ? t('admin.selectCategoryFirst')
                                      : shopProducts.length > 0
                                        ? t('admin.selectProduct')
                                        : t('admin.noProductsForCategory')
                                }
                              />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent className='bg-lottery-800 border-lottery-700 text-white'>
                            {watch('shopId') && watch('categoryId') ? (
                              shopProducts.length > 0 ? (
                                shopProducts.map(product => (
                                  <SelectItem
                                    key={product.id}
                                    value={product.id}
                                    className='hover:bg-lottery-700 focus:bg-lottery-700'
                                  >
                                    {product.name} - {product.currency}{' '}
                                    {product.price}
                                  </SelectItem>
                                ))
                              ) : (
                                <SelectItem
                                  value='no-products'
                                  disabled
                                  className='text-lottery-400 italic'
                                >
                                  {t('admin.noProductsForCategory')}
                                </SelectItem>
                              )
                            ) : !watch('shopId') ? (
                              <SelectItem
                                value='select-shop-first'
                                disabled
                                className='text-lottery-400 italic'
                              >
                                {t('admin.selectShopFirst')}
                              </SelectItem>
                            ) : (
                              <SelectItem
                                value='select-category-first'
                                disabled
                                className='text-lottery-400 italic'
                              >
                                {t('admin.selectCategoryFirst')}
                              </SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                        <FormMessage className='text-red-400' />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Game Configuration */}
                <div>
                  <h3 className='text-lg font-semibold text-white mb-4 flex items-center'>
                    <Settings className='w-5 h-5 mr-2 text-lottery-500' />
                    {t('admin.gameConfiguration')}
                  </h3>

                  <div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
                    <FormField
                      control={control}
                      name='ticketPrice'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className='text-lottery-200'>
                            {t('admin.ticketPrice')} *
                          </FormLabel>
                          <FormControl>
                            <div className='relative'>
                              <DollarSign className='absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-lottery-400' />
                              <Input
                                {...field}
                                type='number'
                                step='0.01'
                                min='0.01'
                                max='10000'
                                onChange={e =>
                                  field.onChange(
                                    parseFloat(e.target.value) || 0
                                  )
                                }
                                className='pl-10 bg-lottery-700/50 border-lottery-600/50 text-white placeholder-lottery-400 focus:ring-lottery-500'
                                placeholder='1.00'
                              />
                            </div>
                          </FormControl>
                          <FormMessage className='text-red-400' />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={control}
                      name='maxParticipants'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className='text-lottery-200'>
                            {t('admin.maxParticipants')} *
                          </FormLabel>
                          <FormControl>
                            <div className='relative'>
                              <Users className='absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-lottery-400' />
                              <Input
                                {...field}
                                type='number'
                                min='1'
                                max='10000'
                                onChange={e =>
                                  field.onChange(parseInt(e.target.value) || 0)
                                }
                                className='pl-10 bg-lottery-700/50 border-lottery-600/50 text-white placeholder-lottery-400 focus:ring-lottery-500'
                                placeholder='100'
                              />
                            </div>
                          </FormControl>
                          <FormMessage className='text-red-400' />
                        </FormItem>
                      )}
                    />

                    <div>
                      <FormLabel className='text-lottery-200'>
                        {t('admin.totalPrizePool')}
                      </FormLabel>
                      <div className='w-full px-4 py-3 bg-lottery-700/30 border border-lottery-600/30 rounded-xl text-lottery-300 flex items-center h-11'>
                        <DollarSign className='w-4 h-4 mr-1' />
                        {totalPrizePool.toFixed(2)}
                      </div>
                      <FormDescription className='text-lottery-400 text-xs mt-1'>
                        {t('admin.prizePoolHelper')}
                      </FormDescription>
                    </div>
                  </div>
                </div>

                {/* Schedule */}
                <div>
                  <h3 className='text-lg font-semibold text-white mb-4 flex items-center'>
                    <Calendar className='w-5 h-5 mr-2 text-lottery-500' />
                    {t('admin.schedule')}
                  </h3>

                  <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
                    <FormField
                      control={control}
                      name='startDate'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className='text-lottery-200'>
                            {t('admin.startDate')} *
                          </FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              type='datetime-local'
                              min={new Date().toISOString().slice(0, 16)}
                              className='bg-lottery-700/50 border-lottery-600/50 text-white focus:ring-lottery-500'
                            />
                          </FormControl>
                          <FormDescription className='text-lottery-400 text-sm'>
                            {t('admin.startDateHelper')}
                          </FormDescription>
                          <FormMessage className='text-red-400' />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={control}
                      name='endDate'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className='text-lottery-200'>
                            {t('admin.endDate')} *
                          </FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              type='datetime-local'
                              min={new Date().toISOString().slice(0, 16)}
                              className='bg-lottery-700/50 border-lottery-600/50 text-white focus:ring-lottery-500'
                            />
                          </FormControl>
                          <FormDescription className='text-lottery-400 text-sm'>
                            {t('admin.endDateHelper')}
                          </FormDescription>
                          <FormMessage className='text-red-400' />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className='pt-6 border-t border-lottery-700/30'>
                <Button
                  type='submit'
                  disabled={
                    isSubmitting ||
                    createGameMutation.isPending ||
                    !categories.length ||
                    !shops.length ||
                    !products.length ||
                    (!!watchedValues[2] && shopProducts.length === 0)
                  }
                  className='w-full py-3 bg-gradient-to-r from-lottery-500 to-lottery-600 hover:from-lottery-600 hover:to-lottery-700 text-white font-semibold rounded-xl transition-all duration-200 transform hover:scale-[1.02] shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none'
                >
                  {isSubmitting || createGameMutation.isPending ? (
                    <>
                      <Loader2 className='w-5 h-5 mr-2 animate-spin' />
                      {t('admin.creatingGame')}
                    </>
                  ) : (
                    <>
                      <Gamepad2 className='w-5 h-5 mr-2' />
                      {t('admin.createGame')}
                    </>
                  )}
                </Button>
                {(!categories.length ||
                  !shops.length ||
                  !products.length ||
                  (!!watchedValues[2] && shopProducts.length === 0)) && (
                  <p className='text-center text-lottery-400 text-sm mt-2'>
                    {!!watchedValues[2] && shopProducts.length === 0
                      ? t('admin.createGameDisabledNoProducts')
                      : t('admin.createGameDisabledMessage')}
                  </p>
                )}
              </div>
            </form>
          </Form>
        </div>
      </div>
    </div>
  );
});

CreateGamePage.displayName = 'CreateGamePage';

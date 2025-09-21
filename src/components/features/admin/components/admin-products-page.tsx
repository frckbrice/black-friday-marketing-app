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
  useCreateProduct,
  useDeleteProduct,
  useProducts,
  useUpdateProduct,
} from '@/hooks/useApi';
import { useAuth } from '@/lib/contexts/AuthContext';
import { formatCurrency } from '@/lib/utils/currency';
import type { Product } from '@/types';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table';
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Edit2,
  Eye,
  EyeOff,
  Heart,
  MoreVertical,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Star,
  Trash2,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

interface CreateProductData {
  name: string;
  description: string;
  price: number;
  currency: string;
  originalPrice?: number;
  discountPercentage?: number;
  images: string[];
  category: string;
  tags: string[];
  isAvailable: boolean;
  isFeatured: boolean;
  isNew: boolean;
  stockQuantity?: number;
  // Lottery/Gaming Features
  isLotteryEnabled: boolean;
  lotteryPrice?: number;
  // Product status
  status: 'ACTIVE' | 'INACTIVE' | 'OUT_OF_STOCK';
}

export function AdminProductsPage() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // TanStack Table state
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState({});
  const [globalFilter, setGlobalFilter] = useState('');
  const [loadingProductId, setLoadingProductId] = useState<string | null>(null);

  // Form data
  const [formData, setFormData] = useState<CreateProductData>({
    name: '',
    description: '',
    price: 0,
    currency: 'XAF',
    originalPrice: 0,
    discountPercentage: 0,
    images: [],
    category: '',
    tags: [],
    isAvailable: true,
    isFeatured: false,
    isNew: false,
    stockQuantity: 0,
    // Lottery/Gaming Features
    isLotteryEnabled: false,
    lotteryPrice: 0,
    // Product status
    status: 'ACTIVE',
  });

  // API hooks
  const {
    data: products = [],
    isLoading: loadingProducts,
    error: productsError,
  } = useProducts();
  const { data: categories = [], isLoading: loadingCategories } =
    useCategories();
  const createProductMutation = useCreateProduct();
  const updateProductMutation = useUpdateProduct();
  const deleteProductMutation = useDeleteProduct();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Define table columns
  const columns = useMemo<ColumnDef<Product>[]>(
    () => [
      {
        accessorKey: 'name',
        header: ({ column }) => (
          <Button
            variant='ghost'
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className='h-auto p-0 hover:bg-transparent'
          >
            {t('admin.products.productInfo')}
            <ChevronDown className='ml-2 h-4 w-4' />
          </Button>
        ),
        cell: ({ row }) => {
          const product = row.original;
          return (
            <div className='flex items-center gap-3'>
              {product.images && product.images.length > 0 ? (
                <img
                  src={product.images[0]}
                  alt={product.name}
                  className='h-10 w-10 rounded-lg object-cover'
                />
              ) : (
                <div className='h-10 w-10 rounded-lg bg-orange-100 dark:bg-orange-900 flex items-center justify-center'>
                  <Package className='h-5 w-5 text-orange-600' />
                </div>
              )}
              <div>
                <div className='font-medium text-gray-900 dark:text-white'>
                  {product.name}
                </div>
                <div className='text-sm text-gray-500 truncate max-w-[200px]'>
                  {product.description}
                </div>
                <div className='text-xs text-gray-400'>{product.category}</div>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'price',
        header: ({ column }) => (
          <Button
            variant='ghost'
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className='h-auto p-0 hover:bg-transparent'
          >
            {t('admin.products.pricing')}
            <ChevronDown className='ml-2 h-4 w-4' />
          </Button>
        ),
        cell: ({ row }) => {
          const product = row.original;
          return (
            <div className='space-y-1'>
              <div className='flex items-center gap-1 text-sm font-medium'>
                <DollarSign className='h-3 w-3 text-green-500' />
                <span>{formatCurrency(product.price, product.currency)}</span>
              </div>
              {product.originalPrice &&
                product.originalPrice > product.price && (
                  <div className='text-xs text-gray-500'>
                    <span className='line-through'>
                      {formatCurrency(product.originalPrice, product.currency)}
                    </span>
                    {product.discountPercentage && (
                      <span className='ml-1 text-red-500'>
                        -{product.discountPercentage}%
                      </span>
                    )}
                  </div>
                )}
            </div>
          );
        },
        sortingFn: (rowA, rowB) => {
          const a = rowA.original.price || 0;
          const b = rowB.original.price || 0;
          return a - b;
        },
      },
      {
        accessorKey: 'rating',
        header: ({ column }) => (
          <Button
            variant='ghost'
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className='h-auto p-0 hover:bg-transparent'
          >
            {t('admin.products.performance')}
            <ChevronDown className='ml-2 h-4 w-4' />
          </Button>
        ),
        cell: ({ row }) => {
          const product = row.original;
          return (
            <div className='space-y-1'>
              <div className='flex items-center gap-1 text-sm'>
                <Star className='h-3 w-3 text-yellow-500' />
                <span>{product.rating?.toFixed(1) || '0.0'}</span>
                <span className='text-gray-400'>
                  ({product.reviewsCount || 0})
                </span>
              </div>
              <div className='flex items-center gap-1 text-sm'>
                <Heart className='h-3 w-3 text-red-500' />
                <span>{product.likeCount || 0}</span>
              </div>
            </div>
          );
        },
        sortingFn: (rowA, rowB) => {
          const a = rowA.original.rating || 0;
          const b = rowB.original.rating || 0;
          return a - b;
        },
      },
      {
        accessorKey: 'stock',
        header: t('admin.products.stock'),
        cell: ({ row }) => {
          const product = row.original;
          const stockStatus = !product.isAvailable
            ? 'unavailable'
            : (product.stockQuantity || 0) === 0
              ? 'outOfStock'
              : (product.stockQuantity || 0) < 10
                ? 'lowStock'
                : 'inStock';

          const statusColors = {
            unavailable: 'destructive',
            outOfStock: 'destructive',
            lowStock: 'warning',
            inStock: 'default',
          };

          return (
            <div className='space-y-1'>
              <Badge variant={statusColors[stockStatus] as any}>
                {stockStatus === 'unavailable' &&
                  t('admin.products.unavailable')}
                {stockStatus === 'outOfStock' && t('admin.products.outOfStock')}
                {stockStatus === 'lowStock' && t('admin.products.lowStock')}
                {stockStatus === 'inStock' && t('admin.products.inStock')}
              </Badge>
              {product.stockQuantity !== undefined && (
                <div className='text-xs text-gray-500'>
                  {product.stockQuantity} {t('admin.products.units')}
                </div>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: 'status',
        header: t('admin.status'),
        cell: ({ row }) => {
          const product = row.original;
          return (
            <div className='space-y-1'>
              <Badge variant={product.isAvailable ? 'default' : 'secondary'}>
                {product.isAvailable
                  ? t('admin.available')
                  : t('admin.unavailable')}
              </Badge>
              <div className='flex gap-1'>
                {product.isFeatured && (
                  <Badge variant='outline' className='text-xs'>
                    {t('admin.products.featured')}
                  </Badge>
                )}
                {product.isNew && (
                  <Badge variant='outline' className='text-xs'>
                    {t('admin.products.new')}
                  </Badge>
                )}
              </div>
            </div>
          );
        },
      },
      {
        id: 'actions',
        header: () => <div className='text-right'>{t('admin.actions')}</div>,
        cell: ({ row }) => {
          const product = row.original;
          return (
            <div className='flex justify-end'>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant='ghost' size='sm'>
                    <MoreVertical className='h-4 w-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end'>
                  <DropdownMenuItem onClick={() => openEditModal(product)}>
                    <Edit2 className='h-4 w-4 mr-2' />
                    {t('admin.edit')}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => handleToggleAvailability(product)}
                    disabled={loadingProductId === product.id}
                  >
                    {product.isAvailable ? (
                      <>
                        <EyeOff className='h-4 w-4 mr-2' />
                        {t('admin.makeUnavailable')}
                      </>
                    ) : (
                      <>
                        <Eye className='h-4 w-4 mr-2' />
                        {t('admin.makeAvailable')}
                      </>
                    )}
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
                    title={t('admin.products.deleteProduct')}
                    description={t('admin.products.deleteProductConfirmation', {
                      name: product.name,
                    })}
                    confirmText={t('admin.delete')}
                    onConfirm={() => handleDeleteProduct(product.id)}
                  />
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [t, loadingProductId]
  );

  // Initialize table
  const table = useReactTable({
    data: products || [],
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: 'includesString',
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
      globalFilter,
    },
    initialState: {
      pagination: {
        pageSize: 10,
      },
    },
  });

  // Auth protection
  useEffect(() => {
    if (!loading && (!user || user.role !== 'ADMIN')) {
      router.replace('/');
    }
  }, [user, loading, router]);

  const handleCreateProduct = async () => {
    try {
      await createProductMutation.mutateAsync(formData);
      setShowCreateModal(false);
      resetFormData();
      toast.success(t('admin.products.productCreatedSuccessfully'));
    } catch (error) {
      toast.error(t('admin.products.failedToCreateProduct'));
    }
  };

  const handleEditProduct = async () => {
    if (!selectedProduct) return;

    try {
      await updateProductMutation.mutateAsync({
        id: selectedProduct.id,
        data: formData,
      });
      setShowEditModal(false);
      setSelectedProduct(null);
      resetFormData();
      toast.success(t('admin.products.productUpdatedSuccessfully'));
    } catch (error) {
      toast.error(t('admin.products.failedToUpdateProduct'));
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      await deleteProductMutation.mutateAsync(productId);
    } catch (error) {
      // Toast is handled by the mutation's onError callback
    }
  };

  const handleToggleAvailability = async (product: Product) => {
    setLoadingProductId(product.id);
    const newAvailability = !product.isAvailable;

    try {
      await updateProductMutation.mutateAsync({
        id: product.id,
        data: { isAvailable: newAvailability },
      });
    } catch (error) {
      toast.error(t('admin.products.failedToUpdateProductAvailability'));
    } finally {
      setLoadingProductId(null);
    }
  };

  const resetFormData = () => {
    setFormData({
      name: '',
      description: '',
      price: 0,
      currency: 'XAF',
      originalPrice: 0,
      discountPercentage: 0,
      images: [],
      category: '',
      tags: [],
      isAvailable: true,
      isFeatured: false,
      isNew: false,
      stockQuantity: 0,
      // Lottery/Gaming Features
      isLotteryEnabled: false,
      lotteryPrice: 0,
      // Product status
      status: 'ACTIVE',
    });
  };

  const openCreateModal = () => {
    resetFormData();
    setShowCreateModal(true);
  };

  const openEditModal = (product: Product) => {
    setSelectedProduct(product);
    setFormData({
      name: product.name || '',
      description: product.description || '',
      price: product.price || 0,
      currency: product.currency || 'XAF',
      originalPrice: product.originalPrice || 0,
      discountPercentage: product.discountPercentage || 0,
      images: Array.isArray(product.images) ? product.images : [],
      category: product.category || '',
      tags: Array.isArray(product.tags) ? product.tags : [],
      isAvailable:
        product.isAvailable !== undefined ? product.isAvailable : true,
      isFeatured: product.isFeatured || false,
      isNew: product.isNew || false,
      stockQuantity: product.stockQuantity || 0,
      // Lottery/Gaming Features
      isLotteryEnabled: product.isLotteryEnabled || false,
      lotteryPrice: product.lotteryPrice || 0,
      // Product status
      status: product.status || 'ACTIVE',
    });
    setShowEditModal(true);
  };

  const handleImageUpload = (url: string, isEdit = false) => {
    setFormData(prev => ({
      ...prev,
      images: [...prev.images, url],
    }));
  };

  const removeImage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  };

  const handleTagsChange = (value: string) => {
    const tags = value
      .split(',')
      .map(tag => tag.trim())
      .filter(Boolean);
    setFormData(prev => ({ ...prev, tags }));
  };

  if (!mounted || loading) {
    return (
      <div className='flex items-center justify-center min-h-screen'>
        <div className='animate-spin rounded-full h-32 w-32 border-b-2 border-orange-500'></div>
      </div>
    );
  }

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
                <ShoppingBag className='h-8 w-8 text-orange-500' />
                {t('admin.products.title')}
              </h1>
              <p className='text-gray-600 dark:text-gray-400 mt-1'>
                {t('admin.products.description')}
              </p>
            </div>

            <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
              <DialogTrigger asChild>
                <Button
                  className='flex items-center gap-2'
                  onClick={openCreateModal}
                >
                  <Plus className='h-4 w-4' />
                  {t('admin.products.createProduct')}
                </Button>
              </DialogTrigger>
              <DialogContent className='max-w-2xl max-h-[90vh] overflow-y-auto'>
                <DialogHeader>
                  <DialogTitle>
                    {t('admin.products.createNewProduct')}
                  </DialogTitle>
                </DialogHeader>
                <div className='space-y-4'>
                  <div>
                    <Label htmlFor='name'>
                      {t('admin.products.productName')} *
                    </Label>
                    <Input
                      id='name'
                      value={formData.name}
                      onChange={e =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      placeholder={t('admin.products.productNamePlaceholder')}
                    />
                  </div>

                  <div>
                    <Label htmlFor='description'>
                      {t('admin.products.description')}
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
                      placeholder={t('admin.products.descriptionPlaceholder')}
                      rows={3}
                    />
                  </div>

                  <div>
                    <Label>{t('admin.products.productImages')}</Label>
                    <FileUpload
                      key='product-images-upload'
                      folder='lottery-app/products/images'
                      accept='image/*'
                      placeholder={t('admin.products.productImagesPlaceholder')}
                      validation={{
                        maxSize: 10 * 1024 * 1024, // 10MB
                        allowedTypes: ['image/'],
                        maxWidth: 1920,
                        maxHeight: 1080,
                      }}
                      onUploadSuccess={url => handleImageUpload(url)}
                      directory='products/images'
                      userId={user?.id}
                      className='bg-lottery-700/50 border-lottery-600/50'
                    />
                    {/* Product Images Preview */}
                    {formData.images.length > 0 && (
                      <div className='mt-3 p-3 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg border border-indigo-200 dark:border-indigo-800'>
                        <p className='text-xs font-medium text-indigo-800 dark:text-indigo-200 mb-3'>
                          📸 Product Images ({formData.images.length}):
                        </p>
                        <div className='grid grid-cols-3 gap-2'>
                          {formData.images.map((image, index) => (
                            <div key={index} className='relative'>
                              <div className='relative w-full h-24 rounded-lg border-2 border-indigo-300 dark:border-indigo-700 overflow-hidden bg-white dark:bg-gray-800'>
                                <img
                                  src={image}
                                  alt={`Product image ${index + 1}`}
                                  className='w-full h-full object-cover'
                                />
                              </div>
                              <Button
                                type='button'
                                variant='destructive'
                                size='sm'
                                className='absolute -top-1 -right-1 h-6 w-6 p-0 rounded-full shadow-lg'
                                onClick={() => removeImage(index)}
                              >
                                ×
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                    <div>
                      <Label htmlFor='category'>
                        {t('admin.products.category')} *
                      </Label>
                      <select
                        id='category'
                        value={formData.category}
                        onChange={e =>
                          setFormData({ ...formData, category: e.target.value })
                        }
                        className='w-full px-3 py-2 border border-gray-300 rounded-md dark:border-gray-600 dark:bg-gray-800'
                        disabled={loadingCategories}
                      >
                        <option value=''>
                          {loadingCategories
                            ? t('common.loading')
                            : t('admin.products.categoryPlaceholder')}
                        </option>
                        {categories.map(category => (
                          <option key={category.id} value={category.name}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                      {categories.length === 0 && !loadingCategories && (
                        <p className='text-sm text-gray-500 mt-1'>
                          {t('admin.products.noCategoriesAvailable')}
                        </p>
                      )}
                    </div>

                    <div>
                      <Label htmlFor='currency'>
                        {t('admin.products.currency')}
                      </Label>
                      <select
                        id='currency'
                        value={formData.currency}
                        onChange={e =>
                          setFormData({ ...formData, currency: e.target.value })
                        }
                        className='w-full px-3 py-2 border border-gray-300 rounded-md dark:border-gray-600 dark:bg-gray-800'
                      >
                        <option value='XAF'>XAF (FCFA)</option>
                        <option value='USD'>USD ($)</option>
                        <option value='EUR'>EUR (€)</option>
                      </select>
                    </div>
                  </div>

                  <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
                    <div>
                      <Label htmlFor='price'>
                        {t('admin.products.price')} *
                      </Label>
                      <Input
                        id='price'
                        type='number'
                        value={formData.price}
                        onChange={e =>
                          setFormData({
                            ...formData,
                            price: parseFloat(e.target.value) || 0,
                          })
                        }
                        placeholder='0'
                      />
                    </div>

                    <div>
                      <Label htmlFor='originalPrice'>
                        {t('admin.products.originalPrice')}
                      </Label>
                      <Input
                        id='originalPrice'
                        type='number'
                        value={formData.originalPrice}
                        onChange={e =>
                          setFormData({
                            ...formData,
                            originalPrice: parseFloat(e.target.value) || 0,
                          })
                        }
                        placeholder='0'
                      />
                    </div>

                    <div>
                      <Label htmlFor='stockQuantity'>
                        {t('admin.products.stockQuantity')}
                      </Label>
                      <Input
                        id='stockQuantity'
                        type='number'
                        value={formData.stockQuantity}
                        onChange={e =>
                          setFormData({
                            ...formData,
                            stockQuantity: parseInt(e.target.value) || 0,
                          })
                        }
                        placeholder='0'
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor='tags'>{t('admin.products.tags')}</Label>
                    <Input
                      id='tags'
                      value={formData.tags.join(', ')}
                      onChange={e => handleTagsChange(e.target.value)}
                      placeholder={t('admin.products.tagsPlaceholder')}
                    />
                  </div>

                  {/* Product Status */}
                  <div>
                    <Label htmlFor='status'>{t('admin.products.status')}</Label>
                    <Select
                      value={formData.status}
                      onValueChange={value =>
                        setFormData({
                          ...formData,
                          status: value as
                            | 'ACTIVE'
                            | 'INACTIVE'
                            | 'OUT_OF_STOCK',
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue
                          placeholder={t('admin.products.selectStatus')}
                        />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value='ACTIVE'>
                          {t('admin.products.statusActive')}
                        </SelectItem>
                        <SelectItem value='INACTIVE'>
                          {t('admin.products.statusInactive')}
                        </SelectItem>
                        <SelectItem value='OUT_OF_STOCK'>
                          {t('admin.products.statusOutOfStock')}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Lottery Settings */}
                  <div className='space-y-4 p-4 border rounded-lg bg-orange-50 dark:bg-orange-900/20'>
                    <h4 className='text-sm font-medium text-orange-800 dark:text-orange-200'>
                      🎲 {t('admin.products.lotterySettings')}
                    </h4>

                    <div className='flex items-center space-x-2'>
                      <Switch
                        id='isLotteryEnabled'
                        checked={formData.isLotteryEnabled}
                        onCheckedChange={checked =>
                          setFormData({
                            ...formData,
                            isLotteryEnabled: checked,
                          })
                        }
                      />
                      <Label htmlFor='isLotteryEnabled'>
                        {t('admin.products.enableLottery')}
                      </Label>
                    </div>

                    {formData.isLotteryEnabled && (
                      <div>
                        <Label htmlFor='lotteryPrice'>
                          {t('admin.products.lotteryPrice')} *
                        </Label>
                        <Input
                          id='lotteryPrice'
                          type='number'
                          min='0'
                          step='0.01'
                          value={formData.lotteryPrice}
                          onChange={e =>
                            setFormData({
                              ...formData,
                              lotteryPrice: parseFloat(e.target.value) || 0,
                            })
                          }
                          placeholder='0'
                        />
                        <p className='text-xs text-orange-600 dark:text-orange-400 mt-1'>
                          {t('admin.products.lotteryPriceHint')}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Marketing Features */}
                  <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
                    <div className='flex items-center space-x-2'>
                      <Switch
                        id='isAvailable'
                        checked={formData.isAvailable}
                        onCheckedChange={checked =>
                          setFormData({ ...formData, isAvailable: checked })
                        }
                      />
                      <Label htmlFor='isAvailable'>
                        {t('admin.products.available')}
                      </Label>
                    </div>

                    <div className='flex items-center space-x-2'>
                      <Switch
                        id='isFeatured'
                        checked={formData.isFeatured}
                        onCheckedChange={checked =>
                          setFormData({ ...formData, isFeatured: checked })
                        }
                      />
                      <Label htmlFor='isFeatured'>
                        ⭐ {t('admin.products.featured')}
                      </Label>
                      <p className='text-xs text-gray-500'>
                        ({t('admin.products.featuredHint')})
                      </p>
                    </div>

                    <div className='flex items-center space-x-2'>
                      <Switch
                        id='isNew'
                        checked={formData.isNew}
                        onCheckedChange={checked =>
                          setFormData({ ...formData, isNew: checked })
                        }
                      />
                      <Label htmlFor='isNew'>
                        🆕 {t('admin.products.new')}
                      </Label>
                    </div>
                  </div>
                </div>

                <div className='flex justify-end gap-2 pt-4'>
                  <Button
                    variant='outline'
                    onClick={() => setShowCreateModal(false)}
                  >
                    {t('common.cancel')}
                  </Button>
                  <Button
                    onClick={handleCreateProduct}
                    disabled={
                      !formData.name ||
                      !formData.category ||
                      !formData.price ||
                      formData.images.length === 0 ||
                      (formData.isLotteryEnabled &&
                        (!formData.lotteryPrice ||
                          formData.lotteryPrice <= 0)) ||
                      createProductMutation.isPending
                    }
                  >
                    {createProductMutation.isPending
                      ? t('common.creating')
                      : t('admin.products.createProduct')}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Search and Filters */}
        <Card className='p-6 mb-6'>
          <div className='flex items-center justify-between'>
            <div className='flex flex-1 items-center space-x-2'>
              <div className='relative w-full max-w-sm'>
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
                <Input
                  placeholder={t('admin.products.searchPlaceholder')}
                  value={globalFilter ?? ''}
                  onChange={e => setGlobalFilter(e.target.value)}
                  className='pl-10 max-w-sm'
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Products Table */}
        <Card>
          <div className='overflow-x-auto'>
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map(headerGroup => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map(header => (
                      <TableHead key={header.id} className='px-4 py-3'>
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {loadingProducts ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell colSpan={columns.length}>
                        <div className='animate-pulse'>
                          <div className='h-4 bg-gray-200 rounded w-3/4'></div>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map(row => (
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() && 'selected'}
                    >
                      {row.getVisibleCells().map(cell => (
                        <TableCell key={cell.id} className='px-4 py-3'>
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={columns.length}
                      className='h-24 text-center'
                    >
                      <div className='flex flex-col items-center gap-2'>
                        <Package className='h-8 w-8 text-gray-400' />
                        <p className='text-gray-500'>
                          {t('admin.products.noProductsFound')}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className='flex items-center justify-between px-6 py-4 border-t'>
            <div className='flex-1 text-sm text-muted-foreground'>
              {table.getFilteredSelectedRowModel().rows.length} of{' '}
              {table.getFilteredRowModel().rows.length} row(s) selected.
            </div>
            <div className='flex items-center space-x-6 lg:space-x-8'>
              <div className='flex items-center space-x-2'>
                <p className='text-sm font-medium'>
                  {t('admin.showing')}{' '}
                  {table.getState().pagination.pageIndex + 1} {t('admin.of')}{' '}
                  {table.getPageCount()}
                </p>
              </div>
              <div className='flex items-center space-x-2'>
                <Button
                  variant='outline'
                  className='h-8 w-8 p-0'
                  onClick={() => table.setPageIndex(0)}
                  disabled={!table.getCanPreviousPage()}
                >
                  <span className='sr-only'>Go to first page</span>
                  <ChevronLeft className='h-4 w-4' />
                  <ChevronLeft className='h-4 w-4 -ml-2' />
                </Button>
                <Button
                  variant='outline'
                  className='h-8 w-8 p-0'
                  onClick={() => table.previousPage()}
                  disabled={!table.getCanPreviousPage()}
                >
                  <span className='sr-only'>Go to previous page</span>
                  <ChevronLeft className='h-4 w-4' />
                </Button>
                <Button
                  variant='outline'
                  className='h-8 w-8 p-0'
                  onClick={() => table.nextPage()}
                  disabled={!table.getCanNextPage()}
                >
                  <span className='sr-only'>Go to next page</span>
                  <ChevronRight className='h-4 w-4' />
                </Button>
                <Button
                  variant='outline'
                  className='h-8 w-8 p-0'
                  onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                  disabled={!table.getCanNextPage()}
                >
                  <span className='sr-only'>Go to last page</span>
                  <ChevronRight className='h-4 w-4' />
                  <ChevronRight className='h-4 w-4 -ml-2' />
                </Button>
              </div>
            </div>
          </div>
        </Card>

        {/* Edit Modal */}
        <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
          <DialogContent className='max-w-2xl max-h-[90vh] overflow-y-auto'>
            <DialogHeader>
              <DialogTitle>{t('admin.products.editProduct')}</DialogTitle>
            </DialogHeader>
            <div className='space-y-4'>
              <div>
                <Label htmlFor='edit-name'>
                  {t('admin.products.productName')} *
                </Label>
                <Input
                  id='edit-name'
                  value={formData.name}
                  onChange={e =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder={t('admin.products.productNamePlaceholder')}
                />
              </div>

              <div>
                <Label htmlFor='edit-description'>
                  {t('admin.products.description')}
                </Label>
                <Textarea
                  id='edit-description'
                  value={formData.description}
                  onChange={e =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder={t('admin.products.descriptionPlaceholder')}
                  rows={3}
                />
              </div>

              <div>
                <Label>{t('admin.products.productImages')}</Label>
                <FileUpload
                  key='edit-product-images-upload'
                  folder='lottery-app/products/images'
                  accept='image/*'
                  placeholder={t('admin.products.productImagesPlaceholder')}
                  validation={{
                    maxSize: 10 * 1024 * 1024, // 10MB
                    allowedTypes: ['image/'],
                    maxWidth: 1920,
                    maxHeight: 1080,
                  }}
                  onUploadSuccess={url => handleImageUpload(url, true)}
                  directory='products/images'
                  userId={user?.id}
                  className='bg-lottery-700/50 border-lottery-600/50'
                />
                {/* Product Images Preview */}
                {formData.images.length > 0 && (
                  <div className='mt-3 p-3 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg border border-indigo-200 dark:border-indigo-800'>
                    <p className='text-xs font-medium text-indigo-800 dark:text-indigo-200 mb-3'>
                      📸 Product Images ({formData.images.length}):
                    </p>
                    <div className='grid grid-cols-3 gap-2'>
                      {formData.images.map((image, index) => (
                        <div key={index} className='relative'>
                          <div className='relative w-full h-24 rounded-lg border-2 border-indigo-300 dark:border-indigo-700 overflow-hidden bg-white dark:bg-gray-800'>
                            <img
                              src={image}
                              alt={`Product image ${index + 1}`}
                              className='w-full h-full object-cover'
                            />
                          </div>
                          <Button
                            type='button'
                            variant='destructive'
                            size='sm'
                            className='absolute -top-1 -right-1 h-6 w-6 p-0 rounded-full shadow-lg'
                            onClick={() => removeImage(index)}
                          >
                            ×
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                <div>
                  <Label htmlFor='edit-category'>
                    {t('admin.products.category')} *
                  </Label>
                  <select
                    id='edit-category'
                    value={formData.category}
                    onChange={e =>
                      setFormData({ ...formData, category: e.target.value })
                    }
                    className='w-full px-3 py-2 border border-gray-300 rounded-md dark:border-gray-600 dark:bg-gray-800'
                    disabled={loadingCategories}
                  >
                    <option value=''>
                      {loadingCategories
                        ? t('common.loading')
                        : t('admin.products.categoryPlaceholder')}
                    </option>
                    {categories.map(category => (
                      <option key={category.id} value={category.name}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                  {categories.length === 0 && !loadingCategories && (
                    <p className='text-sm text-gray-500 mt-1'>
                      {t('admin.products.noCategoriesAvailable')}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor='edit-currency'>
                    {t('admin.products.currency')}
                  </Label>
                  <select
                    id='edit-currency'
                    value={formData.currency}
                    onChange={e =>
                      setFormData({ ...formData, currency: e.target.value })
                    }
                    className='w-full px-3 py-2 border border-gray-300 rounded-md dark:border-gray-600 dark:bg-gray-800'
                  >
                    <option value='XAF'>XAF (FCFA)</option>
                    <option value='USD'>USD ($)</option>
                    <option value='EUR'>EUR (€)</option>
                  </select>
                </div>
              </div>

              <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
                <div>
                  <Label htmlFor='edit-price'>
                    {t('admin.products.price')} *
                  </Label>
                  <Input
                    id='edit-price'
                    type='number'
                    value={formData.price}
                    onChange={e =>
                      setFormData({
                        ...formData,
                        price: parseFloat(e.target.value) || 0,
                      })
                    }
                    placeholder='0'
                  />
                </div>

                <div>
                  <Label htmlFor='edit-originalPrice'>
                    {t('admin.products.originalPrice')}
                  </Label>
                  <Input
                    id='edit-originalPrice'
                    type='number'
                    value={formData.originalPrice}
                    onChange={e =>
                      setFormData({
                        ...formData,
                        originalPrice: parseFloat(e.target.value) || 0,
                      })
                    }
                    placeholder='0'
                  />
                </div>

                <div>
                  <Label htmlFor='edit-stockQuantity'>
                    {t('admin.products.stockQuantity')}
                  </Label>
                  <Input
                    id='edit-stockQuantity'
                    type='number'
                    value={formData.stockQuantity}
                    onChange={e =>
                      setFormData({
                        ...formData,
                        stockQuantity: parseInt(e.target.value) || 0,
                      })
                    }
                    placeholder='0'
                  />
                </div>
              </div>

              <div>
                <Label htmlFor='edit-tags'>{t('admin.products.tags')}</Label>
                <Input
                  id='edit-tags'
                  value={formData.tags.join(', ')}
                  onChange={e => handleTagsChange(e.target.value)}
                  placeholder={t('admin.products.tagsPlaceholder')}
                />
              </div>

              {/* Product Status */}
              <div>
                <Label htmlFor='edit-status'>
                  {t('admin.products.status')}
                </Label>
                <Select
                  value={formData.status}
                  onValueChange={value =>
                    setFormData({
                      ...formData,
                      status: value as 'ACTIVE' | 'INACTIVE' | 'OUT_OF_STOCK',
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue
                      placeholder={t('admin.products.selectStatus')}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='ACTIVE'>
                      {t('admin.products.statusActive')}
                    </SelectItem>
                    <SelectItem value='INACTIVE'>
                      {t('admin.products.statusInactive')}
                    </SelectItem>
                    <SelectItem value='OUT_OF_STOCK'>
                      {t('admin.products.statusOutOfStock')}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Lottery Settings */}
              <div className='space-y-4 p-4 border rounded-lg bg-orange-50 dark:bg-orange-900/20'>
                <h4 className='text-sm font-medium text-orange-800 dark:text-orange-200'>
                  🎲 {t('admin.products.lotterySettings')}
                </h4>

                <div className='flex items-center space-x-2'>
                  <Switch
                    id='edit-isLotteryEnabled'
                    checked={formData.isLotteryEnabled}
                    onCheckedChange={checked =>
                      setFormData({ ...formData, isLotteryEnabled: checked })
                    }
                  />
                  <Label htmlFor='edit-isLotteryEnabled'>
                    {t('admin.products.enableLottery')}
                  </Label>
                </div>

                {formData.isLotteryEnabled && (
                  <div>
                    <Label htmlFor='edit-lotteryPrice'>
                      {t('admin.products.lotteryPrice')} *
                    </Label>
                    <Input
                      id='edit-lotteryPrice'
                      type='number'
                      min='0'
                      step='0.01'
                      value={formData.lotteryPrice}
                      onChange={e =>
                        setFormData({
                          ...formData,
                          lotteryPrice: parseFloat(e.target.value) || 0,
                        })
                      }
                      placeholder='0'
                    />
                    <p className='text-xs text-orange-600 dark:text-orange-400 mt-1'>
                      {t('admin.products.lotteryPriceHint')}
                    </p>
                  </div>
                )}
              </div>

              {/* Marketing Features */}
              <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
                <div className='flex items-center space-x-2'>
                  <Switch
                    id='edit-isAvailable'
                    checked={formData.isAvailable}
                    onCheckedChange={checked =>
                      setFormData({ ...formData, isAvailable: checked })
                    }
                  />
                  <Label htmlFor='edit-isAvailable'>
                    {t('admin.products.available')}
                  </Label>
                </div>

                <div className='flex items-center space-x-2'>
                  <Switch
                    id='edit-isFeatured'
                    checked={formData.isFeatured}
                    onCheckedChange={checked =>
                      setFormData({ ...formData, isFeatured: checked })
                    }
                  />
                  <Label htmlFor='edit-isFeatured'>
                    ⭐ {t('admin.products.featured')}
                  </Label>
                  <p className='text-xs text-gray-500'>
                    ({t('admin.products.featuredHint')})
                  </p>
                </div>

                <div className='flex items-center space-x-2'>
                  <Switch
                    id='edit-isNew'
                    checked={formData.isNew}
                    onCheckedChange={checked =>
                      setFormData({ ...formData, isNew: checked })
                    }
                  />
                  <Label htmlFor='edit-isNew'>
                    🆕 {t('admin.products.new')}
                  </Label>
                </div>
              </div>
            </div>

            <div className='flex justify-end gap-2 pt-4'>
              <Button variant='outline' onClick={() => setShowEditModal(false)}>
                {t('common.cancel')}
              </Button>
              <Button
                onClick={handleEditProduct}
                disabled={updateProductMutation.isPending}
              >
                {updateProductMutation.isPending
                  ? t('common.updating')
                  : t('admin.products.updateProduct')}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

// Default export for dynamic imports
export default AdminProductsPage;

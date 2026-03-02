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
  useCreateProduct,
  useDeleteProduct,
  useProducts,
  useUpdateProduct,
} from '@/hooks/useApi';
import { useAuth } from '@/lib/contexts/AuthContext';
import { useProductImageUpload } from '@/lib/hooks/useFirebaseStorage';
import { CreateProductData, Product } from '@/types';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Eye,
  EyeOff,
  MoreVertical,
  Package,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import OptimizedImage from '../../../performance/OptimizedImage';

export function AdminProductsPage() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // State for improved UX
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'available' | 'unavailable'
  >('all');
  const [sortBy, setSortBy] = useState<'name' | 'price' | 'createdAt'>(
    'createdAt'
  );
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [loadingProductId, setLoadingProductId] = useState<string | null>(null);

  // Form state for create/edit
  const [formData, setFormData] = useState<CreateProductData>({
    name: '',
    description: '',
    price: 0,
    currency: 'XAF',
    images: [],
    category: '',
    tags: [],
    isAvailable: true,
    stockQuantity: 0,
  });

  // Firebase Storage hooks for uploads
  const productImageUpload = useProductImageUpload(user?.id);

  // TanStack Query hooks
  const {
    data: products = [],
    isLoading: loadingProducts,
    error: productsError,
  } = useProducts();
  const createProductMutation = useCreateProduct();
  const updateProductMutation = useUpdateProduct();
  const deleteProductMutation = useDeleteProduct();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Auth protection
  useEffect(() => {
    if (!loading && (!user || user.role !== 'ADMIN')) {
      router.replace('/');
    }
  }, [user, loading, router]);

  // Filtered and sorted products
  const filteredProducts = useMemo(() => {
    let filtered = products.filter(product => {
      const productName = product.name || '';
      const productDescription = product.description || '';

      const matchesSearch =
        !searchTerm.trim() ||
        productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        productDescription.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.tags?.some((tag: string) =>
          tag.toLowerCase().includes(searchTerm.toLowerCase())
        );

      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'available' && product.isAvailable) ||
        (statusFilter === 'unavailable' && !product.isAvailable);

      return matchesSearch && matchesStatus;
    });

    // Sort products
    filtered.sort((a, b) => {
      let aValue, bValue;

      switch (sortBy) {
        case 'name':
          aValue = a.name?.toLowerCase() || '';
          bValue = b.name?.toLowerCase() || '';
          break;
        case 'price':
          aValue = a.price || 0;
          bValue = b.price || 0;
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
  }, [products, searchTerm, statusFilter, sortBy, sortOrder]);

  // Pagination
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredProducts.slice(start, start + itemsPerPage);
  }, [filteredProducts, currentPage, itemsPerPage]);

  const handleCreateProduct = async () => {
    try {
      await createProductMutation.mutateAsync(formData);
      setShowCreateModal(false);
      setFormData({
        name: '',
        description: '',
        price: 0,
        currency: 'XAF',
        images: [],
        category: '',
        tags: [],
        isAvailable: true,
        stockQuantity: 0,
      });
      toast.success('Product created successfully');
    } catch (error) {
      toast.error('Failed to create product');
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
      toast.success('Product updated successfully');
    } catch (error) {
      toast.error('Failed to update product');
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      await deleteProductMutation.mutateAsync(productId);
      toast.success('Product deleted successfully');
    } catch (error) {
      toast.error('Failed to delete product');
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
      toast.error('Failed to update product availability');
    } finally {
      setLoadingProductId(null);
    }
  };

  const openEditModal = (product: Product) => {
    setSelectedProduct(product);
    setFormData({
      name: product.name || '',
      description: product.description || '',
      price: product.price || 0,
      currency: product.currency || 'USD',
      images: product.images || [],
      category: product.category || '',
      tags: product.tags || [],
      isAvailable: product.isAvailable || false,
      stockQuantity: product.stockQuantity || 0,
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
                <Package className='h-8 w-8 text-orange-500' />
                {t('admin.products.title')}
              </h1>
              <p className='text-gray-600 dark:text-gray-400 mt-1'>
                {t('admin.products.description')}
              </p>
            </div>

            <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
              <DialogTrigger asChild>
                <Button className='flex items-center gap-2'>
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

                  <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                    <div>
                      <Label htmlFor='price'>
                        {t('admin.products.price')} *
                      </Label>
                      <Input
                        id='price'
                        type='number'
                        step='0.01'
                        min='0'
                        value={formData.price}
                        onChange={e =>
                          setFormData({
                            ...formData,
                            price: parseFloat(e.target.value) || 0,
                          })
                        }
                        placeholder='0.00'
                      />
                    </div>

                    <div>
                      <Label htmlFor='currency'>
                        {t('admin.products.currency')}
                      </Label>
                      <Select
                        value={formData.currency}
                        onValueChange={value =>
                          setFormData({ ...formData, currency: value })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue
                            placeholder={t('admin.products.selectCurrency')}
                          />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value='USD'>USD</SelectItem>
                          <SelectItem value='EUR'>EUR</SelectItem>
                          <SelectItem value='GBP'>GBP</SelectItem>
                          <SelectItem value='XAF'>XAF</SelectItem>
                          <SelectItem value='XOF'>XOF</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor='stockQuantity'>
                      {t('admin.products.stockQuantity')}
                    </Label>
                    <Input
                      id='stockQuantity'
                      type='number'
                      min='0'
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

                  <div>
                    <Label htmlFor='category'>
                      {t('admin.products.category')}
                    </Label>
                    <Input
                      id='category'
                      value={formData.category}
                      onChange={e =>
                        setFormData({ ...formData, category: e.target.value })
                      }
                      placeholder={t('admin.products.categoryPlaceholder')}
                    />
                  </div>

                  <div>
                    <Label htmlFor='tags'>{t('admin.products.tags')}</Label>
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
                      placeholder={t('admin.products.tagsPlaceholder')}
                    />
                  </div>

                  <div>
                    <Label htmlFor='images'>
                      {t('admin.products.imagesUpload')} (
                      {formData.images.length}/5)
                    </Label>
                    <FileUpload
                      directory='products/images'
                      userId={user?.id}
                      accept='image/*'
                      multiple={true}
                      placeholder={t('admin.products.imagesUploadPlaceholder')}
                      validation={{
                        maxSize: 10 * 1024 * 1024, // 10MB
                        allowedTypes: ['image/'],
                        maxWidth: 2048,
                        maxHeight: 2048,
                      }}
                      onUploadSuccess={url => {
                        if (formData.images.length < 5) {
                          setFormData({
                            ...formData,
                            images: [...formData.images, url],
                          });
                        }
                      }}
                      className='bg-gray-50 dark:bg-gray-800'
                    />
                    {formData.images.length > 0 && (
                      <div className='mt-2 grid grid-cols-5 gap-2'>
                        {formData.images.map((image, index) => (
                          <div key={index} className='relative group'>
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
                                const newImages = formData.images.filter(
                                  (_, i) => i !== index
                                );
                                setFormData({ ...formData, images: newImages });
                              }}
                              className='absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600 opacity-0 group-hover:opacity-100 transition-opacity'
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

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
                        formData.price <= 0 ||
                        createProductMutation.isPending
                      }
                    >
                      {createProductMutation.isPending
                        ? t('common.creating')
                        : t('admin.products.createProduct')}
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
                  placeholder={t('admin.products.searchPlaceholder')}
                  className='pl-10'
                />
              </div>
            </div>

            <div>
              <Label>{t('admin.status')}</Label>
              <Select
                value={statusFilter}
                onValueChange={value =>
                  setStatusFilter(value as 'all' | 'available' | 'unavailable')
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('admin.selectStatus')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>{t('admin.allStatuses')}</SelectItem>
                  <SelectItem value='available'>
                    {t('admin.products.available')}
                  </SelectItem>
                  <SelectItem value='unavailable'>
                    {t('admin.products.unavailable')}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>{t('admin.sortBy')}</Label>
              <Select
                value={sortBy}
                onValueChange={value =>
                  setSortBy(value as 'name' | 'price' | 'createdAt')
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('admin.selectSortBy')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='createdAt'>
                    {t('admin.sortBy.createdAt')}
                  </SelectItem>
                  <SelectItem value='name'>{t('admin.sortBy.name')}</SelectItem>
                  <SelectItem value='price'>
                    {t('admin.sortBy.price')}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>{t('admin.sortOrder')}</Label>
              <Select
                value={sortOrder}
                onValueChange={value => setSortOrder(value as 'asc' | 'desc')}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('admin.selectSortOrder')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='desc'>{t('admin.descending')}</SelectItem>
                  <SelectItem value='asc'>{t('admin.ascending')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>

        {/* Products Table */}
        <Card>
          <div className='overflow-x-auto'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className='w-[250px]'>
                    {t('admin.products.productInfo')}
                  </TableHead>
                  <TableHead>{t('admin.products.price')}</TableHead>
                  <TableHead>{t('admin.products.stock')}</TableHead>
                  <TableHead>{t('admin.status')}</TableHead>
                  <TableHead>{t('admin.products.category')}</TableHead>
                  <TableHead className='text-right'>
                    {t('admin.actions')}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingProducts ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell colSpan={6}>
                        <div className='animate-pulse'>
                          <div className='h-4 bg-gray-200 rounded w-3/4'></div>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : paginatedProducts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className='text-center py-8'>
                      <div className='flex flex-col items-center gap-2'>
                        <Package className='h-8 w-8 text-gray-400' />
                        <p className='text-gray-500'>
                          {t('admin.products.noProductsFound')}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedProducts.map(product => (
                    <TableRow key={product.id}>
                      <TableCell>
                        <div className='flex items-center gap-3'>
                          {product.images && product.images.length > 0 && (
                            <OptimizedImage
                              src={product.images[0]}
                              alt={product.name}
                              width={40}
                              height={40}
                              className='h-10 w-10 rounded-lg object-cover'
                            />
                          )}
                          <div>
                            <div className='font-medium text-gray-900 dark:text-white'>
                              {product.name}
                            </div>
                            <div className='text-sm text-gray-500 truncate max-w-[200px]'>
                              {product.description}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className='font-medium'>
                          {product.currency} {product.price}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className='text-sm'>
                          {product.stockQuantity || 0}{' '}
                          {t('admin.products.inStock')}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            product.isAvailable ? 'default' : 'secondary'
                          }
                        >
                          {product.isAvailable
                            ? t('admin.products.available')
                            : t('admin.products.unavailable')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className='text-sm text-gray-500'>
                          {product.category || t('admin.products.noCategory')}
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
                              onClick={() => openEditModal(product)}
                            >
                              <Edit2 className='h-4 w-4 mr-2' />
                              {t('admin.edit')}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleToggleAvailability(product)}
                            >
                              {product.isAvailable ? (
                                <>
                                  <EyeOff className='h-4 w-4 mr-2' />
                                  {t('admin.products.makeUnavailable')}
                                </>
                              ) : (
                                <>
                                  <Eye className='h-4 w-4 mr-2' />
                                  {t('admin.products.makeAvailable')}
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
                              description={t(
                                'admin.products.deleteProductConfirmation',
                                { name: product.name }
                              )}
                              confirmText={t('admin.delete')}
                              onConfirm={() => handleDeleteProduct(product.id)}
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
                {Math.min(currentPage * itemsPerPage, filteredProducts.length)}{' '}
                {t('admin.of')} {filteredProducts.length}{' '}
                {t('admin.products.products')}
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
                  rows={3}
                />
              </div>

              <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                <div>
                  <Label htmlFor='edit-price'>
                    {t('admin.products.price')} *
                  </Label>
                  <Input
                    id='edit-price'
                    type='number'
                    step='0.01'
                    min='0'
                    value={formData.price}
                    onChange={e =>
                      setFormData({
                        ...formData,
                        price: parseFloat(e.target.value) || 0,
                      })
                    }
                  />
                </div>

                <div>
                  <Label htmlFor='edit-currency'>
                    {t('admin.products.currency')}
                  </Label>
                  <Select
                    value={formData.currency}
                    onValueChange={value =>
                      setFormData({ ...formData, currency: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue
                        placeholder={t('admin.products.selectCurrency')}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='USD'>USD</SelectItem>
                      <SelectItem value='EUR'>EUR</SelectItem>
                      <SelectItem value='GBP'>GBP</SelectItem>
                      <SelectItem value='XAF'>XAF</SelectItem>
                      <SelectItem value='XOF'>XOF</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor='edit-stockQuantity'>
                  {t('admin.products.stockQuantity')}
                </Label>
                <Input
                  id='edit-stockQuantity'
                  type='number'
                  min='0'
                  value={formData.stockQuantity}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      stockQuantity: parseInt(e.target.value) || 0,
                    })
                  }
                />
              </div>

              <div>
                <Label htmlFor='edit-category'>
                  {t('admin.products.category')}
                </Label>
                <Input
                  id='edit-category'
                  value={formData.category}
                  onChange={e =>
                    setFormData({ ...formData, category: e.target.value })
                  }
                />
              </div>

              <div>
                <Label htmlFor='edit-tags'>{t('admin.products.tags')}</Label>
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
                />
              </div>

              <div>
                <Label htmlFor='edit-images'>
                  {t('admin.products.imagesUpload')} ({formData.images.length}
                  /5)
                </Label>
                <FileUpload
                  directory='products/images'
                  userId={user?.id}
                  accept='image/*'
                  multiple={true}
                  placeholder={t('admin.products.imagesUploadPlaceholder')}
                  validation={{
                    maxSize: 10 * 1024 * 1024, // 10MB
                    allowedTypes: ['image/'],
                    maxWidth: 2048,
                    maxHeight: 2048,
                  }}
                  onUploadSuccess={url => {
                    if (formData.images.length < 5) {
                      setFormData({
                        ...formData,
                        images: [...formData.images, url],
                      });
                    }
                  }}
                  className='bg-gray-50 dark:bg-gray-800'
                />
                {formData.images.length > 0 && (
                  <div className='mt-2 grid grid-cols-5 gap-2'>
                    {formData.images.map((image, index) => (
                      <div key={index} className='relative group'>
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
                            const newImages = formData.images.filter(
                              (_, i) => i !== index
                            );
                            setFormData({ ...formData, images: newImages });
                          }}
                          className='absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600 opacity-0 group-hover:opacity-100 transition-opacity'
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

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

              <div className='flex justify-end gap-2 pt-4'>
                <Button
                  variant='outline'
                  onClick={() => setShowEditModal(false)}
                >
                  {t('common.cancel')}
                </Button>
                <Button
                  onClick={handleEditProduct}
                  disabled={
                    !formData.name ||
                    formData.price <= 0 ||
                    updateProductMutation.isPending
                  }
                >
                  {updateProductMutation.isPending
                    ? t('common.updating')
                    : t('admin.products.updateProduct')}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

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
  useCreateShop,
  useDeleteShop,
  useShops,
  useUpdateShop,
} from '@/hooks/useApi';
import { useAuth } from '@/lib/contexts/AuthContext';
import { Shop } from '@/types';
import {
  ArrowLeft,
  Building2,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Eye,
  EyeOff,
  Globe,
  Mail,
  MoreVertical,
  Phone,
  Plus,
  Search,
  Star,
  Trash2,
  Users,
  Verified,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

interface CreateShopData {
  name: string;
  description: string;
  logoUrl?: string;
  bannerUrl?: string;
  categories: string[];
  tags: string[];
  contactEmail: string;
  contactPhone?: string;
  website?: string;
  isVerified: boolean;
}

export function AdminShopsPage() {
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
    'all' | 'active' | 'inactive' | 'suspended'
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

  // Form state for create/edit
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
  });

  // TanStack Query hooks
  const {
    data: shops = [],
    isLoading: loadingShops,
    error: shopsError,
  } = useShops();
  const createShopMutation = useCreateShop();
  const updateShopMutation = useUpdateShop();
  const deleteShopMutation = useDeleteShop();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Auth protection
  useEffect(() => {
    if (!loading && (!user || user.role !== 'ADMIN')) {
      router.replace('/');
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

  const handleCreateShop = async () => {
    try {
      await createShopMutation.mutateAsync(formData);
      setShowCreateModal(false);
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
      });
      toast.success('Shop created successfully');
    } catch (error) {
      toast.error('Failed to create shop');
    }
  };

  const handleEditShop = async () => {
    if (!selectedShop) return;

    try {
      await updateShopMutation.mutateAsync({
        id: selectedShop.id,
        data: formData,
      });
      setShowEditModal(false);
      setSelectedShop(null);
      toast.success('Shop updated successfully');
    } catch (error) {
      toast.error('Failed to update shop');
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

  const handleToggleStatus = async (shop: Shop) => {
    setLoadingShopId(shop.id);
    const newStatus = shop.status === 'active' ? 'inactive' : 'active';

    try {
      await updateShopMutation.mutateAsync({
        id: shop.id,
        data: { status: newStatus },
      });
    } catch (error) {
      toast.error('Failed to update shop status');
    } finally {
      setLoadingShopId(null);
    }
  };

  const openEditModal = (shop: Shop) => {
    setSelectedShop(shop);
    setFormData({
      name: shop.name || '',
      description: shop.description || '',
      logoUrl: shop.logoUrl || '',
      bannerUrl: shop.bannerUrl || '',
      categories: shop.categories || [],
      tags: shop.tags || [],
      contactEmail: shop.contactInfo?.email || '',
      contactPhone: shop.contactInfo?.phone || '',
      website: shop.contactInfo?.website || '',
      isVerified: shop.isVerified || false,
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
                <Building2 className='h-8 w-8 text-orange-500' />
                {t('admin.shops.title')}
              </h1>
              <p className='text-gray-600 dark:text-gray-400 mt-1'>
                {t('admin.shops.description')}
              </p>
            </div>

            <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
              <DialogTrigger asChild>
                <Button className='flex items-center gap-2'>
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

                  <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                    <div>
                      <Label>{t('admin.shops.logoUpload')}</Label>
                      <FileUpload
                        key='logo-upload'
                        directory='shops/logos'
                        userId={user?.id}
                        accept='image/*'
                        placeholder={t('admin.shops.logoUploadPlaceholder')}
                        validation={{
                          maxSize: 5 * 1024 * 1024, // 5MB
                          allowedTypes: ['image/'],
                          maxWidth: 1024,
                          maxHeight: 1024,
                        }}
                        onUploadSuccess={(url, file) => {
                          setFormData(prev => ({
                            ...prev,
                            logoUrl: url,
                          }));
                        }}
                        className='bg-lottery-700/50 border-lottery-600/50'
                      />
                      {formData.logoUrl && (
                        <div className='mt-2'>
                          <img
                            src={formData.logoUrl}
                            alt='Shop logo preview'
                            className='w-16 h-16 object-cover rounded-lg'
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <Label>{t('admin.shops.bannerUpload')}</Label>
                      <FileUpload
                        key='banner-upload'
                        directory='shops/banners'
                        userId={user?.id}
                        accept='image/*'
                        placeholder={t('admin.shops.bannerUploadPlaceholder')}
                        validation={{
                          maxSize: 15 * 1024 * 1024, // 15MB
                          allowedTypes: ['image/'],
                          maxWidth: 2560,
                          maxHeight: 1440,
                        }}
                        onUploadSuccess={(url, file) => {
                          setFormData(prev => ({
                            ...prev,
                            bannerUrl: url,
                          }));
                        }}
                        className='bg-lottery-700/50 border-lottery-600/50'
                      />
                      {formData.bannerUrl && (
                        <div className='mt-2'>
                          <img
                            src={formData.bannerUrl}
                            alt='Shop banner preview'
                            className='w-full h-24 object-cover rounded-lg'
                          />
                        </div>
                      )}
                    </div>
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

                  <div className='flex items-center space-x-2'>
                    <Switch
                      id='isVerified'
                      checked={formData.isVerified}
                      onCheckedChange={checked =>
                        setFormData({ ...formData, isVerified: checked })
                      }
                    />
                    <Label htmlFor='isVerified'>
                      {t('admin.shops.verifiedShop')}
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
                      onClick={handleCreateShop}
                      disabled={
                        !formData.name ||
                        !formData.contactEmail ||
                        createShopMutation.isPending
                      }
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
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value as any)}
                className='w-full px-3 py-2 border border-gray-300 rounded-md dark:border-gray-600 dark:bg-gray-800'
              >
                <option value='all'>{t('admin.allStatuses')}</option>
                <option value='active'>{t('admin.active')}</option>
                <option value='inactive'>{t('admin.inactive')}</option>
                <option value='suspended'>{t('admin.suspended')}</option>
              </select>
            </div>

            <div>
              <Label>{t('admin.verification')}</Label>
              <select
                value={verificationFilter}
                onChange={e => setVerificationFilter(e.target.value as any)}
                className='w-full px-3 py-2 border border-gray-300 rounded-md dark:border-gray-600 dark:bg-gray-800'
              >
                <option value='all'>{t('admin.allShops')}</option>
                <option value='verified'>{t('admin.verified')}</option>
                <option value='unverified'>{t('admin.unverified')}</option>
              </select>
            </div>

            <div>
              <Label>{t('admin.sortBy')}</Label>
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value as any)}
                className='w-full px-3 py-2 border border-gray-300 rounded-md dark:border-gray-600 dark:bg-gray-800'
              >
                <option value='createdAt'>{t('admin.sortBy.createdAt')}</option>
                <option value='name'>{t('admin.sortBy.name')}</option>
                <option value='rating'>{t('admin.sortBy.rating')}</option>
                <option value='followersCount'>
                  {t('admin.sortBy.followers')}
                </option>
              </select>
            </div>
          </div>
        </Card>

        {/* Shops Table */}
        <Card>
          <div className='overflow-x-auto'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className='w-[250px]'>
                    {t('admin.shops.shopInfo')}
                  </TableHead>
                  <TableHead>{t('admin.contact')}</TableHead>
                  <TableHead>{t('admin.stats')}</TableHead>
                  <TableHead>{t('admin.status')}</TableHead>
                  <TableHead>{t('admin.verification')}</TableHead>
                  <TableHead className='text-right'>
                    {t('admin.actions')}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingShops ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell colSpan={6}>
                        <div className='animate-pulse'>
                          <div className='h-4 bg-gray-200 rounded w-3/4'></div>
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
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedShops.map(shop => (
                    <TableRow key={shop.id}>
                      <TableCell>
                        <div className='flex items-center gap-3'>
                          {shop.logoUrl && (
                            <img
                              src={shop.logoUrl}
                              alt={shop.name}
                              className='h-10 w-10 rounded-lg object-cover'
                            />
                          )}
                          <div>
                            <div className='font-medium text-gray-900 dark:text-white'>
                              {shop.name}
                            </div>
                            <div className='text-sm text-gray-500 truncate max-w-[200px]'>
                              {shop.description}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className='space-y-1'>
                          {shop.contactInfo?.email && (
                            <div className='flex items-center gap-1 text-sm'>
                              <Mail className='h-3 w-3' />
                              <span className='truncate max-w-[150px]'>
                                {shop.contactInfo.email}
                              </span>
                            </div>
                          )}
                          {shop.contactInfo?.phone && (
                            <div className='flex items-center gap-1 text-sm'>
                              <Phone className='h-3 w-3' />
                              <span>{shop.contactInfo.phone}</span>
                            </div>
                          )}
                          {shop.contactInfo?.website && (
                            <div className='flex items-center gap-1 text-sm'>
                              <Globe className='h-3 w-3' />
                              <span className='truncate max-w-[150px]'>
                                {shop.contactInfo.website}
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
                          </div>
                          <div className='flex items-center gap-1 text-sm'>
                            <Users className='h-3 w-3' />
                            <span>{shop.followersCount || 0}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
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
                      </TableCell>
                      <TableCell>
                        {shop.isVerified ? (
                          <div className='flex items-center gap-1 text-green-600'>
                            <Verified className='h-4 w-4' />
                            <span className='text-sm'>
                              {t('admin.verified')}
                            </span>
                          </div>
                        ) : (
                          <span className='text-sm text-gray-500'>
                            {t('admin.unverified')}
                          </span>
                        )}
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
                              onClick={() => handleToggleStatus(shop)}
                            >
                              {shop.status === 'active' ? (
                                <>
                                  <EyeOff className='h-4 w-4 mr-2' />
                                  {t('admin.deactivate')}
                                </>
                              ) : (
                                <>
                                  <Eye className='h-4 w-4 mr-2' />
                                  {t('admin.activate')}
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
            <div className='flex items-center justify-between px-6 py-4 border-t'>
              <div className='text-sm text-gray-500'>
                {t('admin.showing')} {(currentPage - 1) * itemsPerPage + 1}{' '}
                {t('admin.to')}{' '}
                {Math.min(currentPage * itemsPerPage, filteredShops.length)}{' '}
                {t('admin.of')} {filteredShops.length} {t('admin.shops.shops')}
              </div>
              <div className='flex items-center gap-2'>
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

              <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                <div>
                  <Label>{t('admin.shops.logoUpload')}</Label>
                  <FileUpload
                    key='edit-logo-upload'
                    directory='shops/logos'
                    userId={user?.id}
                    accept='image/*'
                    placeholder={t('admin.shops.logoUploadPlaceholder')}
                    validation={{
                      maxSize: 5 * 1024 * 1024, // 5MB
                      allowedTypes: ['image/'],
                      maxWidth: 1024,
                      maxHeight: 1024,
                    }}
                    onUploadSuccess={(url, file) => {
                      setFormData(prev => ({
                        ...prev,
                        logoUrl: url,
                      }));
                    }}
                    className='bg-lottery-700/50 border-lottery-600/50'
                  />
                  {formData.logoUrl && (
                    <div className='mt-2'>
                      <img
                        src={formData.logoUrl}
                        alt='Shop logo preview'
                        className='w-16 h-16 object-cover rounded-lg'
                      />
                    </div>
                  )}
                </div>

                <div>
                  <Label>{t('admin.shops.bannerUpload')}</Label>
                  <FileUpload
                    key='edit-banner-upload'
                    directory='shops/banners'
                    userId={user?.id}
                    accept='image/*'
                    placeholder={t('admin.shops.bannerUploadPlaceholder')}
                    validation={{
                      maxSize: 15 * 1024 * 1024, // 15MB
                      allowedTypes: ['image/'],
                      maxWidth: 2560,
                      maxHeight: 1440,
                    }}
                    onUploadSuccess={(url, file) => {
                      setFormData(prev => ({
                        ...prev,
                        bannerUrl: url,
                      }));
                    }}
                    className='bg-lottery-700/50 border-lottery-600/50'
                  />
                  {formData.bannerUrl && (
                    <div className='mt-2'>
                      <img
                        src={formData.bannerUrl}
                        alt='Shop banner preview'
                        className='w-full h-24 object-cover rounded-lg'
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className='flex items-center space-x-2'>
                <Switch
                  id='edit-isVerified'
                  checked={formData.isVerified}
                  onCheckedChange={checked =>
                    setFormData({ ...formData, isVerified: checked })
                  }
                />
                <Label htmlFor='edit-isVerified'>
                  {t('admin.shops.verifiedShop')}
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
                  onClick={handleEditShop}
                  disabled={
                    !formData.name ||
                    !formData.contactEmail ||
                    updateShopMutation.isPending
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

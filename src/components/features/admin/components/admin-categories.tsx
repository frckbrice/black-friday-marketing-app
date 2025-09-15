'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/card';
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
  CreateCategoryData,
  UpdateCategoryData,
  useCategories,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from '@/hooks/useApi';
import { useAuth } from '@/lib/contexts/AuthContext';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Eye,
  EyeOff,
  Filter,
  Gamepad2,
  Grid3X3,
  MoreVertical,
  Plus,
  Search,
  Trash2
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

export function AdminCategoriesPage() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<any>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  
  // New state for improved UX
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'sortOrder' | 'createdAt'>('sortOrder');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [loadingCategoryId, setLoadingCategoryId] = useState<string | null>(null);

  // TanStack Query hooks
  const { data: categories = [], isLoading: loadingCategories, error: categoriesError } =
    useCategories();
  
  // Debug: Log loading state and error (remove in production)
  if (process.env.NODE_ENV === 'development') {
    console.log('Categories loading state:', {
      loadingCategories,
      categoriesCount: categories.length,
      categoriesError,
      categories: categories
    });
  }
  const createCategoryMutation = useCreateCategory();
  const updateCategoryMutation = useUpdateCategory();
  const deleteCategoryMutation = useDeleteCategory();

  // Filtered and sorted categories
  const filteredCategories = useMemo(() => {
    let filtered = categories.filter(category => {
      // Handle empty search term - should match all categories
      const categoryName = category.nameEn || category.nameFr || category.name || '';
      const categoryDescription = category.descriptionEn || category.descriptionFr || category.description || '';
      
      const matchesSearch = !searchTerm.trim() || 
                           categoryName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           categoryDescription.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === 'all' || 
                           (statusFilter === 'active' && category.isActive) ||
                           (statusFilter === 'inactive' && !category.isActive);
      
      return matchesSearch && matchesStatus;
    });

    // Sort categories
    filtered.sort((a, b) => {
      let aValue, bValue;
      
      switch (sortBy) {
        case 'name':
          aValue = (a.nameEn || a.nameFr || a.name || '').toLowerCase();
          bValue = (b.nameEn || b.nameFr || b.name || '').toLowerCase();
          break;
        case 'sortOrder':
          aValue = a.sortOrder || 0;
          bValue = b.sortOrder || 0;
          break;
        case 'createdAt':
          aValue = a.createdAt || 0;
          bValue = b.createdAt || 0;
          break;
        default:
          aValue = a.sortOrder || 0;
          bValue = b.sortOrder || 0;
      }

      if (sortOrder === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });

    return filtered;
  }, [categories, searchTerm, statusFilter, sortBy, sortOrder]);

  // Pagination
  const totalPages = Math.ceil(filteredCategories.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedCategories = filteredCategories.slice(startIndex, endIndex);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: '#FF5722',
    icon: 'grid',
    isActive: true,
    sortOrder: 0,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!loading && user && user.role !== 'ADMIN') {
      router.replace('/dashboard');
    }
  }, [user, loading, router]);

  const handleCreate = async () => {
    if (!formData.name.trim()) {
      toast.error('Please fill in all required fields');
      return;
    }

    const categoryData: CreateCategoryData = {
      name: formData.name.trim(),
      nameEn: formData.name.trim(),
      nameFr: formData.name.trim(), // For now, use same value for both languages
      description: formData.description.trim(),
      descriptionEn: formData.description.trim(),
      descriptionFr: formData.description.trim(), // For now, use same value for both languages
      color: formData.color,
      icon: formData.icon,
      isActive: formData.isActive,
      sortOrder: formData.sortOrder,
    };

    createCategoryMutation.mutate(categoryData, {
      onSuccess: () => {
        setShowCreateModal(false);
        setFormData({
          name: '',
          description: '',
          color: '#FF5722',
          icon: 'grid',
          isActive: true,
          sortOrder: 0,
        });
      },
    });
  };

  const handleEdit = async () => {
    if (!selectedCategory || !formData.name.trim()) {
      toast.error('Please fill in all required fields');
      return;
    }

    const updateData: UpdateCategoryData = {
      name: formData.name.trim(),
      nameEn: formData.name.trim(),
      nameFr: formData.name.trim(), // For now, use same value for both languages
      description: formData.description.trim(),
      descriptionEn: formData.description.trim(),
      descriptionFr: formData.description.trim(), // For now, use same value for both languages
      color: formData.color,
      icon: formData.icon,
      isActive: formData.isActive,
      sortOrder: formData.sortOrder,
    };

    updateCategoryMutation.mutate(
      { id: selectedCategory.id, data: updateData },
      {
        onSuccess: () => {
          setShowEditModal(false);
          setSelectedCategory(null);
        },
      }
    );
  };

  const handleDelete = async (categoryId: string) => {
    if (
      !confirm(
        'Are you sure you want to delete this category? This action cannot be undone.'
      )
    ) {
      return;
    }

    deleteCategoryMutation.mutate(categoryId);
  };

  const handleToggleActive = async (category: any) => {
    setLoadingCategoryId(category.id);
    updateCategoryMutation.mutate({
      id: category.id,
      data: { isActive: !category.isActive },
    }, {
      onSettled: () => {
        setLoadingCategoryId(null);
      }
    });
  };

  const openEditModal = (category: any) => {
    setSelectedCategory(category);
    setFormData({
      name: category.nameEn || category.nameFr || category.name || '',
      description: category.descriptionEn || category.descriptionFr || category.description || '',
      color: category.color || '#FF5722',
      icon: category.icon || 'grid',
      isActive: category.isActive,
      sortOrder: category.sortOrder,
    });
    setShowEditModal(true);
  };

  const handleSort = (field: 'name' | 'sortOrder' | 'createdAt') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setSortBy('sortOrder');
    setSortOrder('asc');
    setCurrentPage(1);
  };

  if (!mounted) {
    return null;
  }

  if (loading) {
    return (
      <div className='min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center'>
        <div className='text-center'>
          <div className='animate-spin rounded-full h-16 w-16 border-b-2 border-orange-500 mx-auto mb-4'></div>
          <p className='text-gray-600 dark:text-gray-300'>
            {t('common.loading')}
          </p>
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className='min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center'>
        <div className='text-center'>
          <AlertCircle className='w-16 h-16 text-red-500 mx-auto mb-4' />
          <h2 className='text-2xl font-bold text-gray-900 dark:text-white mb-2'>
            {t('admin.accessDenied')}
          </h2>
          <p className='text-gray-600 dark:text-gray-400 mb-4'>
            {t('admin.adminOnly')}
          </p>
          <Button onClick={() => router.push('/dashboard')}>
            {t('common.backToDashboard')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-white dark:bg-gray-900'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {/* Back Button */}
        <div className='mb-6'>
          <Button
            variant='outline'
            onClick={() => router.push('/admin')}
            className='flex items-center gap-2'
          >
            <ArrowLeft className='w-4 h-4' />
            {t('common.backToAdmin')}
          </Button>
        </div>

        {/* Header */}
        <div className='mb-8'>
          <div className='flex items-center justify-between mb-4'>
            <div className='flex items-center space-x-4'>
              <div className='w-12 h-12 bg-gradient-to-r from-orange-500 to-red-500 rounded-xl flex items-center justify-center'>
                <Grid3X3 className='w-6 h-6 text-white' />
              </div>
              <div>
                <h1 className='text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white'>
                  {t('admin.categoriesManagement')}
                </h1>
                <p className='text-gray-600 dark:text-gray-400'>
                  {t('admin.manageCategoriesDescription')}
                </p>
              </div>
            </div>

            <div className='flex items-center space-x-3'>
              <Button
                onClick={() => router.push('/admin/create-game')}
                variant='outline'
                className='flex items-center space-x-2'
              >
                <Gamepad2 className='w-4 h-4' />
                <span>{t('admin.createGame')}</span>
              </Button>

              <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
                <DialogTrigger asChild>
                  <Button className='flex items-center space-x-2'>
                    <Plus className='w-4 h-4' />
                    <span>{t('admin.createCategory')}</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className='max-w-2xl'>
                  <DialogHeader>
                    <DialogTitle>{t('admin.createNewCategory')}</DialogTitle>
                  </DialogHeader>
                  <div className='space-y-4'>
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                      <div>
                        <Label htmlFor='name'>Category Name</Label>
                        <Input
                          id='name'
                          value={formData.name}
                          onChange={e =>
                            setFormData({ ...formData, name: e.target.value })
                          }
                          placeholder='Category name'
                        />
                      </div>
                      <div>
                        <Label htmlFor='icon'>Icon</Label>
                        <Input
                          id='icon'
                          value={formData.icon}
                          onChange={e =>
                            setFormData({ ...formData, icon: e.target.value })
                          }
                          placeholder='Icon name'
                        />
                      </div>
                    </div>

                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                      <div>
                        <Label htmlFor='description'>Description</Label>
                        <Textarea
                          id='description'
                          value={formData.description}
                          onChange={e =>
                            setFormData({
                              ...formData,
                              description: e.target.value,
                            })
                          }
                          placeholder='Category description'
                          rows={3}
                        />
                      </div>
                      <div>
                        <Label htmlFor='color'>Color</Label>
                        <Input
                          id='color'
                          type='color'
                          value={formData.color}
                          onChange={e =>
                            setFormData({ ...formData, color: e.target.value })
                          }
                        />
                      </div>
                    </div>

                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                      <div>
                        <Label htmlFor='sortOrder'>Sort Order</Label>
                        <Input
                          id='sortOrder'
                          type='number'
                          value={formData.sortOrder}
                          onChange={e =>
                            setFormData({
                              ...formData,
                              sortOrder: parseInt(e.target.value) || 0,
                            })
                          }
                          placeholder='0'
                        />
                      </div>
                      <div className='flex items-center space-x-2 pt-6'>
                        <Switch
                          checked={formData.isActive}
                          onCheckedChange={checked =>
                            setFormData({ ...formData, isActive: checked })
                          }
                        />
                        <Label>Active</Label>
                      </div>
                    </div>

                    <div className='flex justify-end space-x-2 pt-4'>
                      <Button
                        variant='outline'
                        onClick={() => setShowCreateModal(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={handleCreate}
                        disabled={createCategoryMutation.isPending}
                      >
                        {createCategoryMutation.isPending ? (
                          <div className='animate-spin rounded-full h-4 w-4 border-b-2 border-white dark:border-gray-300 mr-2'></div>
                        ) : null}
                        {createCategoryMutation.isPending
                          ? t('common.creating')
                          : t('admin.createCategory')}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Stats */}
          <div className='grid grid-cols-1 md:grid-cols-4 gap-4 mb-6'>
            <Card className='p-4 text-center'>
              <div className='text-2xl font-bold text-gray-900 dark:text-white'>
                {categories.length}
              </div>
              <div className='text-sm text-gray-600 dark:text-gray-400'>
                {t('admin.totalCategories')}
              </div>
            </Card>
            <Card className='p-4 text-center'>
              <div className='text-2xl font-bold text-green-600'>
                {categories.filter(cat => cat.isActive).length}
              </div>
              <div className='text-sm text-gray-600 dark:text-gray-400'>
                {t('admin.activeCategories')}
              </div>
            </Card>
            <Card className='p-4 text-center'>
              <div className='text-2xl font-bold text-red-600'>
                {categories.filter(cat => !cat.isActive).length}
              </div>
              <div className='text-sm text-gray-600 dark:text-gray-400'>
                {t('admin.inactiveCategories')}
              </div>
            </Card>
            <Card className='p-4 text-center'>
              <div className='text-2xl font-bold text-orange-600'>
                {categories.reduce(
                  (sum, cat) => sum + (cat.gamesCount || 0),
                  0
                )}
              </div>
              <div className='text-sm text-gray-600 dark:text-gray-400'>
                {t('admin.totalGames')}
              </div>
            </Card>
          </div>
        </div>

        {/* Search and Filter Controls */}
        <Card className='p-6 mb-6'>
          <div className='flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between'>
            <div className='flex flex-col sm:flex-row gap-4 flex-1'>
              {/* Search */}
              <div className='relative flex-1 max-w-md'>
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4' />
                <Input
                  placeholder='Search categories...'
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className='pl-10'
                />
              </div>
              
              {/* Status Filter */}
              <div className='flex items-center gap-2'>
                <Filter className='w-4 h-4 text-gray-400' />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
                  className='px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white'
                >
                  <option value='all'>All Status</option>
                  <option value='active'>Active</option>
                  <option value='inactive'>Inactive</option>
                </select>
              </div>
            </div>
            
            <div className='flex items-center gap-2'>
              <Button
                variant='outline'
                size='sm'
                onClick={resetFilters}
                className='text-gray-600 dark:text-gray-400'
              >
                Reset Filters
              </Button>
              <span className='text-sm text-gray-500 dark:text-gray-400'>
                {filteredCategories.length} of {categories.length} categories
              </span>
            </div>
          </div>
        </Card>

        {/* Categories Table */}
        {loadingCategories ? (
          <div className='text-center py-12'>
            <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4'></div>
            <p className='text-gray-600 dark:text-gray-400'>
              {t('admin.loadingCategories')}
            </p>
          </div>
        ) : categoriesError ? (
          <Card className='p-8 text-center'>
            <div className='text-red-500 mb-4'>
              <svg className='w-16 h-16 mx-auto' fill='currentColor' viewBox='0 0 20 20'>
                <path fillRule='evenodd' d='M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z' clipRule='evenodd' />
              </svg>
            </div>
            <h3 className='text-lg font-medium text-gray-900 dark:text-white mb-2'>
              Error Loading Categories
            </h3>
            <p className='text-gray-600 dark:text-gray-400 mb-4'>
              {categoriesError.message || 'Failed to load categories. Please try again.'}
            </p>
            <Button onClick={() => window.location.reload()}>
              Retry
            </Button>
          </Card>
        ) : !loadingCategories && filteredCategories.length === 0 ? (
          <Card className='p-8 text-center'>
            <Grid3X3 className='w-16 h-16 text-gray-400 mx-auto mb-4' />
            <h3 className='text-lg font-medium text-gray-900 dark:text-white mb-2'>
              {searchTerm || statusFilter !== 'all' ? 'No categories match your filters' : 'No categories found'}
            </h3>
            <p className='text-gray-600 dark:text-gray-400 mb-4'>
              {searchTerm || statusFilter !== 'all' 
                ? 'Try adjusting your search or filter criteria.' 
                : 'Create your first category to organize games.'}
            </p>
            
            {(!searchTerm && statusFilter === 'all') && (
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className='w-4 h-4 mr-2' />
                Create Category
              </Button>
            )}
          </Card>
        ) : (
          <Card>
            <div className='overflow-x-auto'>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead 
                      className='cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800'
                      onClick={() => handleSort('name')}
                    >
                      <div className='flex items-center gap-2'>
                        Name
                        <ArrowUpDown className='w-4 h-4' />
                      </div>
                    </TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead 
                      className='cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800'
                      onClick={() => handleSort('sortOrder')}
                    >
                      <div className='flex items-center gap-2'>
                        Order
                        <ArrowUpDown className='w-4 h-4' />
                      </div>
                    </TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Color</TableHead>
                    <TableHead className='text-right'>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedCategories.map(category => (
                    <TableRow key={category.id}>
                      <TableCell className='font-medium'>
                        <div className='flex items-center gap-3'>
                          <div 
                            className='w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-medium'
                            style={{ backgroundColor: category.color || '#FF5722' }}
                          >
                            {category.icon || '📁'}
                          </div>
                          <div>
                            <div className='font-semibold text-gray-900 dark:text-white'>
                              {category.nameEn || category.nameFr || category.name || 'Unnamed Category'}
                            </div>
                            <div className='text-sm text-gray-500 dark:text-gray-400'>
                              ID: {category.id}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className='max-w-xs truncate text-gray-600 dark:text-gray-400'>
                          {category.descriptionEn || category.descriptionFr || category.description || 'No description'}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className='text-gray-600 dark:text-gray-400'>
                          {category.sortOrder || 0}
                        </span>
                      </TableCell>
                      <TableCell>
                        {category.isActive ? (
                          <Badge className='bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'>
                            Active
                          </Badge>
                        ) : (
                          <Badge className='bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'>
                            Inactive
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className='flex items-center gap-2'>
                          <div
                            className='w-6 h-6 rounded border border-gray-300 dark:border-gray-600'
                            style={{ backgroundColor: category.color || '#FF5722' }}
                          />
                          <span className='text-sm text-gray-500 dark:text-gray-400'>
                            {category.color || '#FF5722'}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className='text-right'>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant='ghost' size='sm'>
                              <MoreVertical className='w-4 h-4' />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align='end'>
                            <DropdownMenuItem onClick={() => openEditModal(category)}>
                              <Edit2 className='w-4 h-4 mr-2' />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => handleToggleActive(category)}
                              disabled={loadingCategoryId === category.id}
                            >
                              {loadingCategoryId === category.id ? (
                                <div className='animate-spin rounded-full h-4 w-4 border-b-2 border-gray-500 mr-2'></div>
                              ) : category.isActive ? (
                                <EyeOff className='w-4 h-4 mr-2' />
                              ) : (
                                <Eye className='w-4 h-4 mr-2' />
                              )}
                              {category.isActive ? 'Deactivate' : 'Activate'}
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => handleDelete(category.id)}
                              className='text-red-600 dark:text-red-400'
                            >
                              <Trash2 className='w-4 h-4 mr-2' />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            
            {/* Pagination */}
            {totalPages > 1 && (
              <div className='flex items-center justify-between px-6 py-4 border-t border-gray-200 dark:border-gray-700'>
                <div className='text-sm text-gray-700 dark:text-gray-300'>
                  Showing {startIndex + 1} to {Math.min(endIndex, filteredCategories.length)} of {filteredCategories.length} categories
                </div>
                <div className='flex items-center gap-2'>
                  <Button
                    variant='outline'
                    size='sm'
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className='w-4 h-4' />
                    Previous
                  </Button>
                  
                  <div className='flex items-center gap-1'>
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      const page = i + 1;
                      return (
                        <Button
                          key={page}
                          variant={currentPage === page ? 'default' : 'outline'}
                          size='sm'
                          onClick={() => handlePageChange(page)}
                          className='w-8 h-8 p-0'
                        >
                          {page}
                        </Button>
                      );
                    })}
                  </div>
                  
                  <Button
                    variant='outline'
                    size='sm'
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                  >
                    Next
                    <ChevronRight className='w-4 h-4' />
                  </Button>
                </div>
              </div>
            )}
          </Card>
        )}

        {/* Edit Modal */}
        <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
          <DialogContent className='max-w-2xl'>
            <DialogHeader>
              <DialogTitle>Edit Category</DialogTitle>
            </DialogHeader>
            <div className='space-y-4'>
              <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                <div>
                  <Label htmlFor='editName'>Category Name</Label>
                  <Input
                    id='editName'
                    value={formData.name}
                    onChange={e =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder='Category name'
                  />
                </div>
                <div>
                  <Label htmlFor='editIcon'>Icon</Label>
                  <Input
                    id='editIcon'
                    value={formData.icon}
                    onChange={e =>
                      setFormData({ ...formData, icon: e.target.value })
                    }
                    placeholder='Icon name'
                  />
                </div>
              </div>

              <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                <div>
                  <Label htmlFor='editDescription'>Description</Label>
                  <Textarea
                    id='editDescription'
                    value={formData.description}
                    onChange={e =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    placeholder='Category description'
                    rows={3}
                  />
                </div>
                <div>
                  <Label htmlFor='editColor'>Color</Label>
                  <Input
                    id='editColor'
                    type='color'
                    value={formData.color}
                    onChange={e =>
                      setFormData({ ...formData, color: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                <div>
                  <Label htmlFor='editSortOrder'>Sort Order</Label>
                  <Input
                    id='editSortOrder'
                    type='number'
                    value={formData.sortOrder}
                    onChange={e =>
                      setFormData({
                        ...formData,
                        sortOrder: parseInt(e.target.value) || 0,
                      })
                    }
                    placeholder='0'
                  />
                </div>
                <div className='flex items-center space-x-2 pt-6'>
                  <Switch
                    checked={formData.isActive}
                    onCheckedChange={checked =>
                      setFormData({ ...formData, isActive: checked })
                    }
                  />
                  <Label>Active</Label>
                </div>
              </div>

              <div className='flex justify-end space-x-2 pt-4'>
                <Button
                  variant='outline'
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleEdit}
                  disabled={updateCategoryMutation.isPending}
                >
                  {updateCategoryMutation.isPending ? (
                    <div className='animate-spin rounded-full h-4 w-4 border-b-2 border-white'></div>
                  ) : (
                    'Update Category'
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

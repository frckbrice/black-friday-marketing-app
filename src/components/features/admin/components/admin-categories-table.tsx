'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/Button';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { DataTable } from '@/components/ui/data-table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Switch } from '@/components/ui/switch';
import {
  CreateCategoryData,
  UpdateCategoryData,
  useCategories,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from '@/hooks/useApi';
import { GameCategory } from '@/types';
import { ColumnDef } from '@tanstack/react-table';
import {
  ArrowUpDown,
  Edit2,
  Eye,
  EyeOff,
  MoreVertical,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

interface AdminCategoriesTableProps {
  onEdit: (category: GameCategory) => void;
}

export function AdminCategoriesTable({ onEdit }: AdminCategoriesTableProps) {
  const { t } = useTranslation();
  const [loadingCategoryId, setLoadingCategoryId] = useState<string | null>(
    null
  );

  // TanStack Query hooks
  const { data: categories = [], isLoading: loadingCategories } =
    useCategories();
  const updateCategoryMutation = useUpdateCategory();
  const deleteCategoryMutation = useDeleteCategory();

  const handleDelete = async (categoryId: string) => {
    await deleteCategoryMutation.mutateAsync(categoryId);
  };

  const handleToggleActive = async (category: GameCategory) => {
    setLoadingCategoryId(category.id);
    try {
      await updateCategoryMutation.mutateAsync({
        id: category.id,
        data: { isActive: !category.isActive },
      });
    } catch (error) {
      toast.error('Failed to update category status');
    } finally {
      setLoadingCategoryId(null);
    }
  };

  const columns: ColumnDef<GameCategory>[] = [
    {
      accessorKey: 'name',
      header: ({ column }) => (
        <Button
          variant='ghost'
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          className='h-auto p-0 font-semibold'
        >
          {t('admin.categories.name')}
          <ArrowUpDown className='ml-2 h-4 w-4' />
        </Button>
      ),
      cell: ({ row }) => {
        const category = row.original;
        const name = category.nameEn || category.nameFr || category.name || '';

        return (
          <div className='flex items-center gap-3'>
            <div
              className='w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-medium'
              style={{ backgroundColor: category.color || '#FF5722' }}
            >
              {category.icon || '📁'}
            </div>
            <div>
              <div className='font-semibold text-gray-900 dark:text-white'>
                {name}
              </div>
              <div className='text-sm text-gray-500 dark:text-gray-400'>
                {t('admin.categories.sortOrder')}: {category.sortOrder}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'description',
      header: t('admin.categories.description'),
      cell: ({ row }) => {
        const category = row.original;
        const description =
          category.descriptionEn ||
          category.descriptionFr ||
          category.description ||
          '';

        return (
          <div className='max-w-[300px]'>
            <p className='text-sm text-gray-600 dark:text-gray-300 truncate'>
              {description}
            </p>
          </div>
        );
      },
    },
    {
      accessorKey: 'isActive',
      header: t('admin.status'),
      cell: ({ row }) => {
        const category = row.original;
        const isLoading = loadingCategoryId === category.id;

        return (
          <div className='flex items-center gap-2'>
            <Switch
              checked={category.isActive}
              onCheckedChange={() => handleToggleActive(category)}
              disabled={isLoading || updateCategoryMutation.isPending}
            />
            <Badge
              variant={category.isActive ? 'default' : 'secondary'}
              className={category.isActive ? 'bg-green-500' : 'bg-gray-500'}
            >
              {category.isActive ? t('admin.active') : t('admin.inactive')}
            </Badge>
          </div>
        );
      },
    },
    {
      accessorKey: 'color',
      header: t('admin.categories.color'),
      cell: ({ row }) => {
        const category = row.original;

        return (
          <div className='flex items-center gap-2'>
            <div
              className='w-6 h-6 rounded-full border-2 border-white shadow-sm'
              style={{ backgroundColor: category.color || '#FF5722' }}
            />
            <span className='text-sm text-gray-600 dark:text-gray-300 font-mono'>
              {category.color || '#FF5722'}
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: 'createdAt',
      header: ({ column }) => (
        <Button
          variant='ghost'
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          className='h-auto p-0 font-semibold'
        >
          {t('admin.createdAt')}
          <ArrowUpDown className='ml-2 h-4 w-4' />
        </Button>
      ),
      cell: ({ row }) => {
        const category = row.original;
        const date = new Date(category.createdAt || Date.now());

        return (
          <div className='text-sm text-gray-600 dark:text-gray-300'>
            {date.toLocaleDateString()}
          </div>
        );
      },
    },
    {
      id: 'actions',
      header: t('admin.actions'),
      cell: ({ row }) => {
        const category = row.original;

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant='ghost' className='h-8 w-8 p-0'>
                <span className='sr-only'>Open menu</span>
                <MoreVertical className='h-4 w-4' />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end'>
              <DropdownMenuItem onClick={() => onEdit(category)}>
                <Edit2 className='mr-2 h-4 w-4' />
                {t('admin.edit')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleToggleActive(category)}>
                {category.isActive ? (
                  <>
                    <EyeOff className='mr-2 h-4 w-4' />
                    {t('admin.deactivate')}
                  </>
                ) : (
                  <>
                    <Eye className='mr-2 h-4 w-4' />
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
                    <Trash2 className='mr-2 h-4 w-4' />
                    {t('admin.delete')}
                  </DropdownMenuItem>
                }
                title={t('admin.categories.deleteCategory')}
                description={t('admin.categories.deleteCategoryConfirmation', {
                  name: category.nameEn || category.nameFr || category.name,
                })}
                confirmText={t('admin.delete')}
                onConfirm={() => handleDelete(category.id)}
              />
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  if (loadingCategories) {
    return (
      <div className='flex items-center justify-center py-8'>
        <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500'></div>
      </div>
    );
  }

  return (
    <DataTable
      columns={columns}
      data={categories}
      searchKey='name'
      searchPlaceholder={t('admin.categories.searchPlaceholder')}
      pageSize={10}
      showPagination={true}
      showColumnVisibility={true}
      showSearch={true}
    />
  );
}

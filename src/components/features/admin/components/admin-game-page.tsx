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
  useCategories,
  useDeleteGame,
  useGames,
  useUpdateGame,
} from '@/hooks/useApi';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/contexts/AuthContext';
import { formatCurrency } from '@/lib/utils/currency';
import type { LotteryGame } from '@/types';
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
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Edit2,
  Eye,
  EyeOff,
  Gamepad2,
  MoreVertical,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

interface CreateGameData {
  title: string;
  description: string;
  category: string;
  ticketPrice: number;
  currency: string;
  maxParticipants: number;
  endDate: string;
  isActive: boolean;
  imageUrl?: string;
  thumbnailUrl?: string;
}

export function AdminGamesPage() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [selectedGame, setSelectedGame] = useState<LotteryGame | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);

  // TanStack Table state
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState({});
  const [globalFilter, setGlobalFilter] = useState('');
  const [loadingGameId, setLoadingGameId] = useState<string | null>(null);

  // Form data
  const [formData, setFormData] = useState<CreateGameData>({
    title: '',
    description: '',
    category: '',
    ticketPrice: 0,
    currency: 'XAF',
    maxParticipants: 100,
    endDate: '',
    isActive: true,
    imageUrl: '',
    thumbnailUrl: '',
  });

  // API hooks
  const {
    data: gamesResponse,
    isLoading: loadingGames,
    refetch: refetchGames,
  } = useGames();

  // Extract games array from response
  const games = gamesResponse?.data || [];

  console.log('games from admin game page', games);

  const { data: categories = [], isLoading: loadingCategories } =
    useCategories();

  const updateGameMutation = useUpdateGame();
  const deleteGameMutation = useDeleteGame();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Helper function to get time remaining
  const getTimeRemaining = (endDate: string | number) => {
    try {
      const now = new Date();
      let end: Date;

      // Handle different date formats
      if (typeof endDate === 'number') {
        // If it's a timestamp
        end = new Date(endDate);
      } else if (typeof endDate === 'string') {
        // If it's a string, try to parse it
        end = new Date(endDate);
        // If parsing failed, try as timestamp
        if (isNaN(end.getTime())) {
          const timestamp = parseInt(endDate);
          if (!isNaN(timestamp)) {
            end = new Date(timestamp);
          } else {
            return 'Invalid date';
          }
        }
      } else {
        return 'Invalid date';
      }

      // Check if the date is valid
      if (isNaN(end.getTime())) {
        return 'Invalid date';
      }

      const diff = end.getTime() - now.getTime();
      if (diff <= 0) return 'Ended';

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor(
        (diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
      );
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

      if (days > 0) return `${days}d ${hours}h`;
      if (hours > 0) return `${hours}h ${minutes}m`;
      return `${minutes}m`;
    } catch (error) {
      console.error(
        'Error calculating time remaining:',
        error,
        'endDate:',
        endDate
      );
      return 'Invalid date';
    }
  };

  // Define table columns
  const columns = useMemo<ColumnDef<LotteryGame>[]>(
    () => [
      {
        accessorKey: 'title',
        header: ({ column }) => (
          <Button
            variant='ghost'
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className='h-auto p-0 hover:bg-transparent'
          >
            {t('admin.games.gameInfo')}
            <ChevronDown className='ml-2 h-4 w-4' />
          </Button>
        ),
        cell: ({ row }) => {
          const game = row.original;
          return (
            <div className='flex items-center gap-3'>
              {game.imageUrl ? (
                <img
                  src={game.imageUrl}
                  alt={game.title}
                  className='h-10 w-10 rounded-lg object-cover'
                />
              ) : (
                <div className='h-10 w-10 rounded-lg bg-orange-100 dark:bg-orange-900 flex items-center justify-center'>
                  <Gamepad2 className='h-5 w-5 text-orange-600' />
                </div>
              )}
              <div>
                <div className='font-medium text-gray-900 dark:text-white'>
                  {game.title}
                </div>
                <div className='text-sm text-gray-500 truncate max-w-[200px]'>
                  {game.description}
                </div>
                <div className='text-xs text-gray-400'>
                  {typeof game.category === 'object' && game.category?.name
                    ? game.category.name
                    : typeof game.category === 'string'
                      ? game.category
                      : 'No category'}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'participants',
        header: ({ column }) => (
          <Button
            variant='ghost'
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className='h-auto p-0 hover:bg-transparent'
          >
            {t('admin.games.participants')}
            <ChevronDown className='ml-2 h-4 w-4' />
          </Button>
        ),
        cell: ({ row }) => {
          const game = row.original;
          return (
            <div className='space-y-1'>
              <div className='flex items-center gap-1 text-sm'>
                <Users className='h-3 w-3' />
                <span>{game.currentParticipants || 0}</span>
                <span className='text-gray-400'>/ {game.maxParticipants}</span>
              </div>
              <div className='text-xs text-gray-500'>
                {formatCurrency(
                  game.ticketPrice || 0,
                  String(game.currency || 'XAF')
                )}{' '}
                per ticket
              </div>
            </div>
          );
        },
        sortingFn: (rowA, rowB) => {
          const a = rowA.original.currentParticipants || 0;
          const b = rowB.original.currentParticipants || 0;
          return a - b;
        },
      },
      {
        accessorKey: 'revenue',
        header: ({ column }) => (
          <Button
            variant='ghost'
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className='h-auto p-0 hover:bg-transparent'
          >
            {t('admin.games.revenue')}
            <ChevronDown className='ml-2 h-4 w-4' />
          </Button>
        ),
        cell: ({ row }) => {
          const game = row.original;
          const revenue =
            (game.currentParticipants || 0) * (game.ticketPrice || 0);
          return (
            <div className='flex items-center gap-1 text-sm font-medium'>
              <DollarSign className='h-3 w-3 text-green-500' />
              <span>
                {formatCurrency(revenue, String(game.currency || 'XAF'))}
              </span>
            </div>
          );
        },
        sortingFn: (rowA, rowB) => {
          const a =
            (rowA.original.currentParticipants || 0) *
            (rowA.original.ticketPrice || 0);
          const b =
            (rowB.original.currentParticipants || 0) *
            (rowB.original.ticketPrice || 0);
          return a - b;
        },
      },
      {
        accessorKey: 'isActive',
        header: t('admin.status'),
        cell: ({ row }) => {
          const game = row.original;
          const isLoading = loadingGameId === game.id;

          return (
            <div className='flex items-center gap-2'>
              <Switch
                checked={game.isActive}
                onCheckedChange={() => handleToggleStatus(game)}
                disabled={isLoading}
                className='data-[state=checked]:bg-green-600'
              />
              <Badge
                variant={
                  game.isActive
                    ? 'default'
                    : new Date(game.endDate) < new Date()
                      ? 'destructive'
                      : 'secondary'
                }
              >
                {isLoading ? (
                  <div className='flex items-center gap-1'>
                    <div className='h-3 w-3 animate-spin rounded-full border border-current border-r-transparent' />
                    {t('common.updating')}
                  </div>
                ) : game.isActive ? (
                  t('admin.active')
                ) : (
                  t('admin.inactive')
                )}
              </Badge>
            </div>
          );
        },
      },
      {
        accessorKey: 'endDate',
        header: t('admin.games.timeRemaining'),
        cell: ({ row }) => {
          const game = row.original;
          return (
            <div className='flex items-center gap-1 text-sm'>
              <Calendar className='h-3 w-3' />
              <span>{getTimeRemaining(game.endDate)}</span>
            </div>
          );
        },
      },
      {
        id: 'actions',
        header: () => <div className='text-right'>{t('admin.actions')}</div>,
        cell: ({ row }) => {
          const game = row.original;
          return (
            <div className='flex justify-end'>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant='ghost' size='sm'>
                    <MoreVertical className='h-4 w-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end'>
                  <DropdownMenuItem onClick={() => openEditModal(game)}>
                    <Edit2 className='h-4 w-4 mr-2' />
                    {t('admin.edit')}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => handleToggleStatus(game)}
                    disabled={loadingGameId === game.id}
                  >
                    {game.isActive ? (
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
                    title={t('admin.games.deleteGame')}
                    description={t('admin.games.deleteGameConfirmation', {
                      title: game.title,
                    })}
                    confirmText={t('admin.delete')}
                    onConfirm={() => handleDeleteGame(game.id)}
                  />
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [t, loadingGameId]
  );

  // Initialize table
  const table = useReactTable({
    data: games || [],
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

  const handleEditGame = async () => {
    if (!selectedGame) return;

    try {
      // Find the complete category object from the categories list
      const selectedCategory = categories.find(
        cat => cat.name === formData.category
      );

      // Prepare update data with complete category object (if category was changed)
      const updateData = {
        ...formData,
        // If category was changed, include the complete category object
        ...(selectedCategory && {
          category: selectedCategory,
          categoryId: selectedCategory.id,
        }),
        updatedAt: Date.now(),
      };

      await updateGameMutation.mutateAsync({
        id: selectedGame.id,
        data: updateData,
      });
      setShowEditModal(false);
      setSelectedGame(null);
      // Reset form data to initial state
      setFormData({
        title: '',
        description: '',
        category: '',
        ticketPrice: 0,
        currency: 'XAF',
        maxParticipants: 100,
        endDate: '',
        isActive: true,
        imageUrl: '',
        thumbnailUrl: '',
      });
      toast.success('Game updated successfully');
    } catch (error) {
      toast.error('Failed to update game');
    }
  };

  const handleDeleteGame = async (gameId: string) => {
    try {
      await deleteGameMutation.mutateAsync(gameId);
      // Toast is handled by the mutation's onSuccess callback
    } catch (error) {
      // Toast is handled by the mutation's onError callback
    }
  };

  const queryClient = useQueryClient();

  const handleToggleStatus = async (game: LotteryGame) => {
    const newStatus = !game.isActive;
    setLoadingGameId(game.id);

    // Optimistic update
    const previousData = gamesResponse;
    const queryKey = ['games', undefined]; // Match the useGames query key structure

    // Immediately update the UI
    queryClient.setQueryData(queryKey, (old: any) => {
      if (old?.data) {
        return {
          ...old,
          data: old.data.map((g: LotteryGame) =>
            g.id === game.id
              ? { ...g, isActive: newStatus, updatedAt: Date.now() }
              : g
          ),
        };
      }
      return old;
    });

    try {
      // Make the actual API call
      await updateGameMutation.mutateAsync({
        id: game.id,
        data: {
          isActive: newStatus,
          status: newStatus ? 'ACTIVE' : 'INACTIVE',
        },
      });

      toast.success(
        `Game ${newStatus ? 'activated' : 'deactivated'} successfully`
      );
    } catch (error) {
      // Revert optimistic update on error
      queryClient.setQueryData(queryKey, previousData);
      toast.error('Failed to update game status');
    } finally {
      setLoadingGameId(null);
    }
  };

  const openEditModal = (game: LotteryGame) => {
    setSelectedGame(game);
    setFormData({
      title: game.title || '',
      description: game.description || '',
      category:
        typeof game.category === 'object' && game.category?.name
          ? game.category.name
          : typeof game.category === 'string'
            ? game.category
            : '',
      ticketPrice: game.ticketPrice || 0,
      currency: game.currency || 'XAF',
      maxParticipants: game.maxParticipants || 100,
      endDate: game.endDate
        ? new Date(game.endDate).toISOString().split('T')[0]
        : '',
      isActive: game.isActive !== undefined ? game.isActive : true,
      imageUrl: game.imageUrl || '',
      thumbnailUrl: game.thumbnailUrl || '',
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
                <Gamepad2 className='h-8 w-8 text-orange-500' />
                {t('admin.games.title')}
              </h1>
              <p className='text-gray-600 dark:text-gray-400 mt-1'>
                {t('admin.games.description')}
              </p>
            </div>

            <Button
              className='flex items-center gap-2'
              onClick={() => router.push('/admin/create-game')}
            >
              <Plus className='h-4 w-4' />
              {t('admin.games.createGame')}
            </Button>
          </div>
        </div>

        {/* Search and Filters */}
        <Card className='p-6 mb-6'>
          <div className='flex items-center justify-between'>
            <div className='flex flex-1 items-center space-x-2'>
              <div className='relative w-full max-w-sm'>
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
                <Input
                  placeholder={t('admin.games.searchPlaceholder')}
                  value={globalFilter ?? ''}
                  onChange={e => setGlobalFilter(e.target.value)}
                  className='pl-10 max-w-sm'
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Games Table */}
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
                {loadingGames ? (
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
                        <Gamepad2 className='h-8 w-8 text-gray-400' />
                        <p className='text-gray-500'>
                          {t('admin.games.noGamesFound')}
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
              <DialogTitle>{t('admin.games.editGame')}</DialogTitle>
            </DialogHeader>
            <div className='space-y-4'>
              <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
                {/* Game Image Upload */}
                <div className='space-y-3'>
                  <Label>{t('admin.games.gameImage')}</Label>
                  <FileUpload
                    key='edit-game-image-upload'
                    folder='lottery-app/games/images'
                    accept='image/*'
                    placeholder={t('admin.games.gameImagePlaceholder')}
                    validation={{
                      maxSize: 10 * 1024 * 1024, // 10MB
                      allowedTypes: ['image/'],
                      maxWidth: 1920,
                      maxHeight: 1080,
                    }}
                    onUploadSuccess={url => {
                      setFormData(prev => ({
                        ...prev,
                        imageUrl: url,
                      }));
                    }}
                    className='bg-lottery-700/50 border-lottery-600/50'
                    // Firebase fallback props
                    directory='games/images'
                    userId={user?.id}
                  />
                  {/* Game Image Preview */}
                  {formData.imageUrl && (
                    <div className='mt-3 p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800'>
                      <p className='text-xs font-medium text-purple-800 dark:text-purple-200 mb-2'>
                        🎮 Game Image Preview:
                      </p>
                      <div className='space-y-2'>
                        <div className='relative w-full h-24 rounded-lg border-2 border-purple-300 dark:border-purple-700 overflow-hidden bg-white dark:bg-gray-800'>
                          <img
                            src={formData.imageUrl}
                            alt='Game image preview'
                            className='w-full h-full object-cover'
                          />
                        </div>
                        <p className='text-xs text-purple-600 dark:text-purple-400 break-all'>
                          URL: {formData.imageUrl}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Game Thumbnail Upload */}
                <div className='space-y-3'>
                  <Label>{t('admin.games.gameThumbnail')}</Label>
                  <FileUpload
                    key='edit-game-thumbnail-upload'
                    folder='lottery-app/games/thumbnails'
                    accept='image/*'
                    placeholder={t('admin.games.gameThumbnailPlaceholder')}
                    validation={{
                      maxSize: 5 * 1024 * 1024, // 5MB
                      allowedTypes: ['image/'],
                      maxWidth: 800,
                      maxHeight: 600,
                    }}
                    onUploadSuccess={url => {
                      setFormData(prev => ({
                        ...prev,
                        thumbnailUrl: url,
                      }));
                    }}
                    className='bg-lottery-700/50 border-lottery-600/50'
                    // Firebase fallback props
                    directory='games/thumbnails'
                    userId={user?.id}
                  />
                  {/* Game Thumbnail Preview */}
                  {formData.thumbnailUrl && (
                    <div className='mt-3 p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800'>
                      <p className='text-xs font-medium text-orange-800 dark:text-orange-200 mb-2'>
                        🖼️ Thumbnail Preview:
                      </p>
                      <div className='space-y-2'>
                        <div className='relative w-full h-20 rounded-lg border-2 border-orange-300 dark:border-orange-700 overflow-hidden bg-white dark:bg-gray-800'>
                          <img
                            src={formData.thumbnailUrl}
                            alt='Game thumbnail preview'
                            className='w-full h-full object-cover'
                          />
                        </div>
                        <p className='text-xs text-orange-600 dark:text-orange-400 break-all'>
                          URL: {formData.thumbnailUrl}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor='edit-title'>
                  {t('admin.games.gameTitle')} *
                </Label>
                <Input
                  id='edit-title'
                  value={formData.title}
                  onChange={e =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  placeholder={t('admin.games.gameTitlePlaceholder')}
                />
              </div>

              <div>
                <Label htmlFor='edit-description'>
                  {t('admin.games.description')}
                </Label>
                <Textarea
                  id='edit-description'
                  value={formData.description}
                  onChange={e =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder={t('admin.games.descriptionPlaceholder')}
                  rows={3}
                />
              </div>

              <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                <div>
                  <Label htmlFor='edit-category'>
                    {t('admin.games.category')} *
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
                        : t('admin.games.categoryPlaceholder')}
                    </option>
                    {categories.map(category => (
                      <option key={category.id} value={category.name}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                  {categories.length === 0 && !loadingCategories && (
                    <p className='text-sm text-gray-500 mt-1'>
                      {t('admin.games.noCategoriesAvailable')}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor='edit-currency'>
                    {t('admin.games.currency')}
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

              <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                <div>
                  <Label htmlFor='edit-ticketPrice'>
                    {t('admin.games.ticketPrice')} *
                  </Label>
                  <Input
                    id='edit-ticketPrice'
                    type='number'
                    value={formData.ticketPrice}
                    onChange={e =>
                      setFormData({
                        ...formData,
                        ticketPrice: parseFloat(e.target.value) || 0,
                      })
                    }
                    placeholder='0'
                  />
                </div>

                <div>
                  <Label htmlFor='edit-maxParticipants'>
                    {t('admin.games.maxParticipants')}
                  </Label>
                  <Input
                    id='edit-maxParticipants'
                    type='number'
                    value={formData.maxParticipants}
                    onChange={e =>
                      setFormData({
                        ...formData,
                        maxParticipants: parseInt(e.target.value) || 100,
                      })
                    }
                    placeholder='100'
                  />
                </div>
              </div>

              <div>
                <Label htmlFor='edit-endDate'>
                  {t('admin.games.endDate')} *
                </Label>
                <Input
                  id='edit-endDate'
                  type='datetime-local'
                  value={formData.endDate}
                  onChange={e =>
                    setFormData({ ...formData, endDate: e.target.value })
                  }
                />
              </div>

              <div className='flex items-center space-x-2'>
                <Switch
                  id='edit-isActive'
                  checked={formData.isActive}
                  onCheckedChange={checked =>
                    setFormData({ ...formData, isActive: checked })
                  }
                />
                <Label htmlFor='edit-isActive'>
                  {t('admin.games.isActive')}
                </Label>
              </div>
            </div>

            <div className='flex justify-end gap-2 pt-4'>
              <Button variant='outline' onClick={() => setShowEditModal(false)}>
                {t('common.cancel')}
              </Button>
              <Button
                onClick={handleEditGame}
                disabled={updateGameMutation.isPending}
              >
                {updateGameMutation.isPending
                  ? t('common.updating')
                  : t('admin.games.updateGame')}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

// Default export for dynamic imports
export default AdminGamesPage;

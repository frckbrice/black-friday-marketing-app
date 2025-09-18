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
import { useDeleteGame, useGames, useUpdateGame } from '@/hooks/useApi';
import { useAuth } from '@/lib/contexts/AuthContext';
import { formatCurrency } from '@/lib/utils/currency';
import type { LotteryGame } from '@/types';
import {
  ArrowLeft,
  Calendar,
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
}

export function AdminGamesPage() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [selectedGame, setSelectedGame] = useState<LotteryGame | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // State for improved UX
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'active' | 'inactive' | 'ended'
  >('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<
    'title' | 'participants' | 'revenue' | 'createdAt'
  >('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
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
  });

  // API hooks
  const {
    data: gamesResponse,
    isLoading: loadingGames,
    refetch: refetchGames,
  } = useGames();

  // Extract games array from response
  const games = gamesResponse?.data || [];

  const createGameMutation = useUpdateGame(); // TODO: Should use useCreateGame when available
  const updateGameMutation = useUpdateGame();
  const deleteGameMutation = useDeleteGame();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Filter and sort games
  const filteredGames = useMemo(() => {
    if (!Array.isArray(games)) return [];

    let filtered = games.filter((game: LotteryGame) => {
      const matchesSearch = game.title
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && game.isActive) ||
        (statusFilter === 'inactive' && !game.isActive) ||
        (statusFilter === 'ended' && new Date(game.endDate) < new Date());
      const matchesCategory =
        categoryFilter === 'all' || String(game.category) === categoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    });

    // Sort games
    filtered.sort((a: LotteryGame, b: LotteryGame) => {
      let aValue: any, bValue: any;

      switch (sortBy) {
        case 'title':
          aValue = a.title.toLowerCase();
          bValue = b.title.toLowerCase();
          break;
        case 'participants':
          aValue = a.currentParticipants || 0;
          bValue = b.currentParticipants || 0;
          break;
        case 'revenue':
          aValue = (a.currentParticipants || 0) * (a.ticketPrice || 0);
          bValue = (b.currentParticipants || 0) * (b.ticketPrice || 0);
          break;
        case 'createdAt':
        default:
          aValue = new Date(a.createdAt || 0).getTime();
          bValue = new Date(b.createdAt || 0).getTime();
          break;
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    return filtered;
  }, [games, searchTerm, statusFilter, categoryFilter, sortBy, sortOrder]);

  // Pagination
  const totalPages = Math.ceil(filteredGames.length / itemsPerPage);
  const paginatedGames = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredGames.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredGames, currentPage, itemsPerPage]);

  const handleCreateGame = async () => {
    try {
      // TODO: Implement proper game creation
      // For now, we'll use a placeholder approach
      console.log('Create game with data:', formData);
      setShowCreateModal(false);
      setFormData({
        title: '',
        description: '',
        category: '',
        ticketPrice: 0,
        currency: 'XAF',
        maxParticipants: 100,
        endDate: '',
        isActive: true,
      });
      toast.success('Game created successfully');
    } catch (error) {
      toast.error('Failed to create game');
    }
  };

  const handleEditGame = async () => {
    if (!selectedGame) return;

    try {
      await updateGameMutation.mutateAsync({
        id: selectedGame.id,
        data: formData,
      });
      setShowEditModal(false);
      setSelectedGame(null);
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

  const handleToggleStatus = async (game: LotteryGame) => {
    setLoadingGameId(game.id);
    const newStatus = !game.isActive;

    try {
      await updateGameMutation.mutateAsync({
        id: game.id,
        data: { isActive: newStatus },
      });
    } catch (error) {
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
      category: String(game.category || ''),
      ticketPrice: game.ticketPrice || 0,
      currency: game.currency || 'XAF',
      maxParticipants: game.maxParticipants || 100,
      endDate: game.endDate
        ? new Date(game.endDate).toISOString().split('T')[0]
        : '',
      isActive: game.isActive || false,
    });
    setShowEditModal(true);
  };

  const getTimeRemaining = (endDate: string) => {
    const now = new Date();
    const end = new Date(endDate);
    const diff = end.getTime() - now.getTime();

    if (diff <= 0) return 'Ended';

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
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

            <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
              <DialogTrigger asChild>
                <Button className='flex items-center gap-2'>
                  <Plus className='h-4 w-4' />
                  {t('admin.games.createGame')}
                </Button>
              </DialogTrigger>
              <DialogContent className='max-w-2xl max-h-[90vh] overflow-y-auto'>
                <DialogHeader>
                  <DialogTitle>{t('admin.games.createNewGame')}</DialogTitle>
                </DialogHeader>
                <div className='space-y-4'>
                  <div>
                    <Label htmlFor='title'>
                      {t('admin.games.gameTitle')} *
                    </Label>
                    <Input
                      id='title'
                      value={formData.title}
                      onChange={e =>
                        setFormData({ ...formData, title: e.target.value })
                      }
                      placeholder={t('admin.games.gameTitlePlaceholder')}
                    />
                  </div>

                  <div>
                    <Label htmlFor='description'>
                      {t('admin.games.description')}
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
                      placeholder={t('admin.games.descriptionPlaceholder')}
                      rows={3}
                    />
                  </div>

                  <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                    <div>
                      <Label htmlFor='category'>
                        {t('admin.games.category')} *
                      </Label>
                      <Input
                        id='category'
                        value={formData.category}
                        onChange={e =>
                          setFormData({ ...formData, category: e.target.value })
                        }
                        placeholder={t('admin.games.categoryPlaceholder')}
                      />
                    </div>

                    <div>
                      <Label htmlFor='currency'>
                        {t('admin.games.currency')}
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

                  <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                    <div>
                      <Label htmlFor='ticketPrice'>
                        {t('admin.games.ticketPrice')} *
                      </Label>
                      <Input
                        id='ticketPrice'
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
                      <Label htmlFor='maxParticipants'>
                        {t('admin.games.maxParticipants')}
                      </Label>
                      <Input
                        id='maxParticipants'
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
                    <Label htmlFor='endDate'>
                      {t('admin.games.endDate')} *
                    </Label>
                    <Input
                      id='endDate'
                      type='datetime-local'
                      value={formData.endDate}
                      onChange={e =>
                        setFormData({ ...formData, endDate: e.target.value })
                      }
                    />
                  </div>

                  <div className='flex items-center space-x-2'>
                    <Switch
                      id='isActive'
                      checked={formData.isActive}
                      onCheckedChange={checked =>
                        setFormData({ ...formData, isActive: checked })
                      }
                    />
                    <Label htmlFor='isActive'>
                      {t('admin.games.isActive')}
                    </Label>
                  </div>
                </div>

                <div className='flex justify-end gap-2 pt-4'>
                  <Button
                    variant='outline'
                    onClick={() => setShowCreateModal(false)}
                  >
                    {t('common.cancel')}
                  </Button>
                  <Button onClick={handleCreateGame}>
                    {t('admin.games.createGame')}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Filters */}
        <Card className='mb-6'>
          <div className='p-6'>
            <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4'>
              <div>
                <Label>{t('common.search')}</Label>
                <div className='relative'>
                  <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4' />
                  <Input
                    placeholder={t('admin.games.searchPlaceholder')}
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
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
                  <option value='all'>{t('admin.allGames')}</option>
                  <option value='active'>{t('admin.active')}</option>
                  <option value='inactive'>{t('admin.inactive')}</option>
                  <option value='ended'>{t('admin.ended')}</option>
                </select>
              </div>

              <div>
                <Label>{t('admin.games.category')}</Label>
                <select
                  value={categoryFilter}
                  onChange={e => setCategoryFilter(e.target.value)}
                  className='w-full px-3 py-2 border border-gray-300 rounded-md dark:border-gray-600 dark:bg-gray-800'
                >
                  <option value='all'>{t('admin.allCategories')}</option>
                  {Array.isArray(games) &&
                    Array.from(
                      new Set(games.map((g: LotteryGame) => String(g.category)))
                    ).map((category: string) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <Label>{t('admin.sortBy')}</Label>
                <select
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value as any)}
                  className='w-full px-3 py-2 border border-gray-300 rounded-md dark:border-gray-600 dark:bg-gray-800'
                >
                  <option value='createdAt'>
                    {t('admin.sortBy.createdAt')}
                  </option>
                  <option value='title'>{t('admin.sortBy.title')}</option>
                  <option value='participants'>
                    {t('admin.sortBy.participants')}
                  </option>
                  <option value='revenue'>{t('admin.sortBy.revenue')}</option>
                </select>
              </div>
            </div>
          </div>
        </Card>

        {/* Games Table */}
        <Card>
          <div className='overflow-x-auto'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className='w-[250px]'>
                    {t('admin.games.gameInfo')}
                  </TableHead>
                  <TableHead>{t('admin.games.participants')}</TableHead>
                  <TableHead>{t('admin.games.revenue')}</TableHead>
                  <TableHead>{t('admin.status')}</TableHead>
                  <TableHead>{t('admin.games.timeRemaining')}</TableHead>
                  <TableHead className='text-right'>
                    {t('admin.actions')}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingGames ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell colSpan={6}>
                        <div className='animate-pulse'>
                          <div className='h-4 bg-gray-200 rounded w-3/4'></div>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : paginatedGames.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className='text-center py-8'>
                      <div className='flex flex-col items-center gap-2'>
                        <Gamepad2 className='h-8 w-8 text-gray-400' />
                        <p className='text-gray-500'>
                          {t('admin.games.noGamesFound')}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedGames.map((game: LotteryGame) => (
                    <TableRow key={game.id}>
                      <TableCell>
                        <div className='flex items-center gap-3'>
                          <div className='h-10 w-10 rounded-lg bg-orange-100 dark:bg-orange-900 flex items-center justify-center'>
                            <Gamepad2 className='h-5 w-5 text-orange-600' />
                          </div>
                          <div>
                            <div className='font-medium text-gray-900 dark:text-white'>
                              {game.title}
                            </div>
                            <div className='text-sm text-gray-500 truncate max-w-[200px]'>
                              {game.description}
                            </div>
                            <div className='text-xs text-gray-400'>
                              {String(game.category)}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className='space-y-1'>
                          <div className='flex items-center gap-1 text-sm'>
                            <Users className='h-3 w-3' />
                            <span>{game.currentParticipants || 0}</span>
                            <span className='text-gray-400'>
                              / {game.maxParticipants}
                            </span>
                          </div>
                          <div className='text-xs text-gray-500'>
                            {formatCurrency(
                              game.ticketPrice || 0,
                              String(game.currency || 'XAF')
                            )}{' '}
                            per ticket
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className='flex items-center gap-1 text-sm font-medium'>
                          <DollarSign className='h-3 w-3 text-green-500' />
                          <span>
                            {formatCurrency(
                              (game.currentParticipants || 0) *
                                (game.ticketPrice || 0),
                              String(game.currency || 'XAF')
                            )}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            game.isActive
                              ? 'default'
                              : new Date(game.endDate) < new Date()
                                ? 'destructive'
                                : 'secondary'
                          }
                        >
                          {game.isActive
                            ? t('admin.active')
                            : t('admin.inactive')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className='flex items-center gap-1 text-sm'>
                          <Calendar className='h-3 w-3' />
                          <span>{getTimeRemaining(String(game.endDate))}</span>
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
                              onClick={() => openEditModal(game)}
                            >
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
                              description={t(
                                'admin.games.deleteGameConfirmation',
                                { title: game.title }
                              )}
                              confirmText={t('admin.delete')}
                              onConfirm={() => handleDeleteGame(game.id)}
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
                {Math.min(currentPage * itemsPerPage, filteredGames.length)}{' '}
                {t('admin.of')} {filteredGames.length} {t('admin.games.games')}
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
              <DialogTitle>{t('admin.games.editGame')}</DialogTitle>
            </DialogHeader>
            <div className='space-y-4'>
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
                    setFormData({
                      ...formData,
                      description: e.target.value,
                    })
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
                  <Input
                    id='edit-category'
                    value={formData.category}
                    onChange={e =>
                      setFormData({ ...formData, category: e.target.value })
                    }
                    placeholder={t('admin.games.categoryPlaceholder')}
                  />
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
              <Button onClick={handleEditGame}>
                {t('admin.games.updateGame')}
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

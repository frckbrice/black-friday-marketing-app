'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/card';
import { AdvancedDataTable } from '@/components/ui/advanced-data-table';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  createTextColumn,
  createStatusColumn,
  createDateColumn,
  createActionsColumn,
} from '@/components/ui/table-columns';
import { useGames } from '@/components/features/games/api/queries';
import {
  useApproveGame,
  useRejectGame,
  useCreateGameAdmin,
} from '@/components/features/admin/api/mutations';
import { useAuth } from '@/lib/contexts/AuthContext';
import { LotteryGame } from '@/types';
import {
  ArrowLeft,
  ArrowUpDown,
  CheckCircle,
  Gamepad2,
  Plus,
  XCircle,
  Eye,
  Trash2,
  Edit2,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

export function AdminGamesPage() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'ACTIVE' | 'PENDING' | 'REJECTED'
  >('all');
  const [selectedGame, setSelectedGame] = useState<LotteryGame | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  // TanStack Query hooks
  const { data: gamesResponse, isLoading: loadingGames } = useGames();
  const games = gamesResponse?.data || [];
  const approveGameMutation = useApproveGame();
  const rejectGameMutation = useRejectGame();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Auth protection
  useEffect(() => {
    if (!loading && (!user || user.role !== 'ADMIN')) {
      router.replace('/');
    }
  }, [user, loading, router]);

  // Filter games based on status
  const filteredGames = games.filter(game => {
    if (statusFilter === 'all') return true;
    return game.status === statusFilter;
  });

  const handleApproveGame = async (gameId: string) => {
    try {
      await approveGameMutation.mutateAsync(gameId);
      toast.success('Game approved successfully');
    } catch (error) {
      toast.error('Failed to approve game');
    }
  };

  const handleRejectGame = async (gameId: string) => {
    try {
      await rejectGameMutation.mutateAsync({
        gameId,
        reason: 'Admin rejection',
      });
      toast.success('Game rejected successfully');
    } catch (error) {
      toast.error('Failed to reject game');
    }
  };

  const handleViewDetails = (game: LotteryGame) => {
    setSelectedGame(game);
    setShowDetailsModal(true);
  };

  const getStatusConfig = () => ({
    ACTIVE: { variant: 'default', label: t('admin.games.active') },
    PENDING: { variant: 'secondary', label: t('admin.games.pending') },
    REJECTED: { variant: 'destructive', label: t('admin.games.rejected') },
    CLOSED: { variant: 'outline', label: t('admin.games.closed') },
  });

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
              onClick={() => router.push('/admin/create-game')}
              className='flex items-center gap-2'
            >
              <Plus className='h-4 w-4' />
              {t('admin.games.createGame')}
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className='grid grid-cols-1 md:grid-cols-4 gap-6 mb-8'>
          <Card className='p-6'>
            <div className='flex items-center'>
              <div className='flex-1'>
                <p className='text-sm font-medium text-gray-600 dark:text-gray-400'>
                  {t('admin.games.totalGames')}
                </p>
                <p className='text-2xl font-bold text-gray-900 dark:text-white'>
                  {games.length}
                </p>
              </div>
              <Gamepad2 className='h-8 w-8 text-blue-500' />
            </div>
          </Card>

          <Card className='p-6'>
            <div className='flex items-center'>
              <div className='flex-1'>
                <p className='text-sm font-medium text-gray-600 dark:text-gray-400'>
                  {t('admin.games.activeGames')}
                </p>
                <p className='text-2xl font-bold text-gray-900 dark:text-white'>
                  {games.filter(g => g.status === 'ACTIVE').length}
                </p>
              </div>
              <CheckCircle className='h-8 w-8 text-green-500' />
            </div>
          </Card>

          <Card className='p-6'>
            <div className='flex items-center'>
              <div className='flex-1'>
                <p className='text-sm font-medium text-gray-600 dark:text-gray-400'>
                  {t('admin.games.pendingApproval')}
                </p>
                <p className='text-2xl font-bold text-gray-900 dark:text-white'>
                  {games.filter(g => g.status === 'PENDING').length}
                </p>
              </div>
              <XCircle className='h-8 w-8 text-orange-500' />
            </div>
          </Card>

          <Card className='p-6'>
            <div className='flex items-center'>
              <div className='flex-1'>
                <p className='text-sm font-medium text-gray-600 dark:text-gray-400'>
                  {t('admin.games.totalParticipants')}
                </p>
                <p className='text-2xl font-bold text-gray-900 dark:text-white'>
                  {games.reduce(
                    (sum, game) => sum + (game.currentParticipants || 0),
                    0
                  )}
                </p>
              </div>
              <Gamepad2 className='h-8 w-8 text-purple-500' />
            </div>
          </Card>
        </div>

        {/* Games Table */}
        <Card>
          <AdvancedDataTable
            columns={[
              {
                accessorKey: 'title',
                header: ({ column }) => (
                  <Button
                    variant='ghost'
                    onClick={() =>
                      column.toggleSorting(column.getIsSorted() === 'asc')
                    }
                    className='h-auto p-0 font-semibold'
                  >
                    {t('admin.games.gameTitle')}
                    <ArrowUpDown className='ml-2 h-4 w-4' />
                  </Button>
                ),
                cell: ({ row }) => {
                  const game = row.original;
                  return (
                    <div className='flex items-center gap-3'>
                      {game.images?.[0]?.url && (
                        <img
                          src={game.images[0].url}
                          alt={game.title}
                          className='h-10 w-10 rounded-lg object-cover'
                        />
                      )}
                      <div>
                        <div className='font-medium text-gray-900 dark:text-white'>
                          {game.title}
                        </div>
                        <div className='text-sm text-gray-500'>
                          {game.category?.name || 'No category'}
                        </div>
                      </div>
                    </div>
                  );
                },
              },
              {
                accessorKey: 'ticketPrice',
                header: t('admin.games.ticketPrice'),
                cell: ({ row }) => {
                  const game = row.original;
                  return (
                    <div className='font-medium'>
                      {game.currency} {game.ticketPrice}
                    </div>
                  );
                },
              },
              {
                accessorKey: 'currentParticipants',
                header: ({ column }) => (
                  <Button
                    variant='ghost'
                    onClick={() =>
                      column.toggleSorting(column.getIsSorted() === 'asc')
                    }
                    className='h-auto p-0 font-semibold'
                  >
                    {t('admin.games.participants')}
                    <ArrowUpDown className='ml-2 h-4 w-4' />
                  </Button>
                ),
                cell: ({ row }) => {
                  const game = row.original;
                  const percentage = game.maxParticipants
                    ? Math.round(
                        (game.currentParticipants / game.maxParticipants) * 100
                      )
                    : 0;

                  return (
                    <div>
                      <div className='font-medium'>
                        {game.currentParticipants} / {game.maxParticipants}
                      </div>
                      <div className='text-sm text-gray-500'>
                        {percentage}% full
                      </div>
                    </div>
                  );
                },
              },
              createStatusColumn(
                'status',
                t('admin.status'),
                getStatusConfig()
              ),
              createDateColumn('createdAt', t('admin.createdAt')),
              createActionsColumn([
                {
                  label: t('admin.view'),
                  icon: Eye,
                  onClick: handleViewDetails,
                },
                {
                  label: t('admin.games.approve'),
                  icon: CheckCircle,
                  onClick: game => handleApproveGame(game.id),
                  disabled: game => game.status !== 'PENDING',
                },
                {
                  label: t('admin.games.reject'),
                  icon: XCircle,
                  onClick: game => handleRejectGame(game.id),
                  variant: 'destructive' as const,
                  disabled: game => game.status !== 'PENDING',
                  confirmation: {
                    title: t('admin.games.rejectGame'),
                    description: t('admin.games.rejectGameConfirmation'),
                    confirmText: t('admin.reject'),
                  },
                },
              ]),
            ]}
            data={filteredGames}
            searchKey='title'
            searchPlaceholder={t('admin.games.searchPlaceholder')}
            loading={loadingGames}
            pageSize={10}
            emptyState={{
              icon: <Gamepad2 className='w-16 h-16 text-gray-400' />,
              title:
                statusFilter !== 'all'
                  ? t('admin.games.noMatchingGames')
                  : t('admin.games.noGamesFound'),
              description:
                statusFilter !== 'all'
                  ? t('admin.games.adjustFilters')
                  : t('admin.games.createFirstGame'),
              action: statusFilter === 'all' && (
                <Button onClick={() => router.push('/admin/create-game')}>
                  <Plus className='w-4 h-4 mr-2' />
                  {t('admin.games.createGame')}
                </Button>
              ),
            }}
            additionalFilters={
              <div className='flex items-center gap-2'>
                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value as any)}
                  className='h-10 px-3 border border-input bg-background rounded-md text-sm'
                >
                  <option value='all'>{t('admin.allStatuses')}</option>
                  <option value='ACTIVE'>{t('admin.games.active')}</option>
                  <option value='PENDING'>{t('admin.games.pending')}</option>
                  <option value='REJECTED'>{t('admin.games.rejected')}</option>
                </select>
              </div>
            }
          />
        </Card>

        {/* Game Details Modal */}
        <Dialog open={showDetailsModal} onOpenChange={setShowDetailsModal}>
          <DialogContent className='max-w-3xl max-h-[90vh] overflow-y-auto'>
            <DialogHeader>
              <DialogTitle>{t('admin.games.gameDetails')}</DialogTitle>
            </DialogHeader>
            {selectedGame && (
              <div className='space-y-6'>
                {/* Game Header */}
                <div className='flex items-start gap-4'>
                  {selectedGame.images?.[0]?.url && (
                    <img
                      src={selectedGame.images[0].url}
                      alt={selectedGame.title}
                      className='h-20 w-20 rounded-lg object-cover'
                    />
                  )}
                  <div className='flex-1'>
                    <h3 className='text-xl font-bold text-gray-900 dark:text-white'>
                      {selectedGame.title}
                    </h3>
                    <p className='text-gray-600 dark:text-gray-400 mt-1'>
                      {selectedGame.description}
                    </p>
                    <div className='flex items-center gap-4 mt-2'>
                      <Badge
                        variant={
                          selectedGame.status === 'ACTIVE'
                            ? 'default'
                            : 'secondary'
                        }
                      >
                        {selectedGame.status}
                      </Badge>
                      <span className='text-sm text-gray-500'>
                        {selectedGame.category?.name}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Game Stats */}
                <div className='grid grid-cols-2 md:grid-cols-4 gap-4'>
                  <div className='bg-gray-50 dark:bg-gray-800 p-4 rounded-lg'>
                    <div className='text-sm text-gray-600 dark:text-gray-400'>
                      {t('admin.games.ticketPrice')}
                    </div>
                    <div className='text-lg font-semibold'>
                      {selectedGame.currency} {selectedGame.ticketPrice}
                    </div>
                  </div>
                  <div className='bg-gray-50 dark:bg-gray-800 p-4 rounded-lg'>
                    <div className='text-sm text-gray-600 dark:text-gray-400'>
                      {t('admin.games.participants')}
                    </div>
                    <div className='text-lg font-semibold'>
                      {selectedGame.currentParticipants} /{' '}
                      {selectedGame.maxParticipants}
                    </div>
                  </div>
                  <div className='bg-gray-50 dark:bg-gray-800 p-4 rounded-lg'>
                    <div className='text-sm text-gray-600 dark:text-gray-400'>
                      {t('admin.games.prizePool')}
                    </div>
                    <div className='text-lg font-semibold'>
                      {selectedGame.currency} {selectedGame.totalPrizePool}
                    </div>
                  </div>
                  <div className='bg-gray-50 dark:bg-gray-800 p-4 rounded-lg'>
                    <div className='text-sm text-gray-600 dark:text-gray-400'>
                      {t('admin.games.endDate')}
                    </div>
                    <div className='text-lg font-semibold'>
                      {new Date(selectedGame.endDate).toLocaleDateString()}
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                {selectedGame.status === 'PENDING' && (
                  <div className='flex gap-2 pt-4 border-t'>
                    <Button
                      onClick={() => {
                        handleApproveGame(selectedGame.id);
                        setShowDetailsModal(false);
                      }}
                      className='flex-1'
                    >
                      <CheckCircle className='w-4 h-4 mr-2' />
                      {t('admin.games.approve')}
                    </Button>
                    <ConfirmationDialog
                      trigger={
                        <Button variant='destructive' className='flex-1'>
                          <XCircle className='w-4 h-4 mr-2' />
                          {t('admin.games.reject')}
                        </Button>
                      }
                      title={t('admin.games.rejectGame')}
                      description={t('admin.games.rejectGameConfirmation')}
                      confirmText={t('admin.reject')}
                      onConfirm={() => {
                        handleRejectGame(selectedGame.id);
                        setShowDetailsModal(false);
                      }}
                    />
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

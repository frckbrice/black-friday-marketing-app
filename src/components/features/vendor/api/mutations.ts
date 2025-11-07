import { vendorService } from '@/lib/api/vendorService';
import { apiLogger } from '@/lib/utils/logger';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  GameFormData,
  OptimisticGame,
  VendorGame,
  VendorGamesResponse,
} from './types';

export const useCreateGame = () => {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: async ({
      vendorId,
      gameData,
    }: {
      vendorId: string;
      gameData: GameFormData;
    }) => {
      return await vendorService.createGame(vendorId, gameData);
    },
    onMutate: async ({ gameData }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['vendor-games'] });

      // Snapshot previous value
      const previousGames = queryClient.getQueryData(['vendor-games']);

      // Optimistically update the cache with the new game
      queryClient.setQueryData(['vendor-games'], (old: unknown) => {
        if (!old) return old;

        const optimisticGame: OptimisticGame = {
          id: `temp-${Date.now()}`,
          vendorId: '', // Will be set by the server
          title: gameData.title,
          description: gameData.description,
          category: gameData.categoryId,
          ticketPrice: gameData.ticketPrice,
          currency: gameData.currency,
          maxParticipants: gameData.maxParticipants,
          status: 'PENDING',
          isActive: false,
          currentParticipants: 0,
          totalPrizePool: gameData.prizes.reduce(
            (sum, prize) => sum + prize.value,
            0
          ),
          startDate: gameData.startDate,
          endDate: gameData.endDate,
          drawDate: gameData.drawDate,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          analytics: {
            totalViews: 0,
            totalTickets: 0,
            totalRevenue: 0,
            conversionRate: 0,
          },
        };

        // Type guard for old data structure
        const oldData = old as VendorGamesResponse | undefined;

        return {
          ...oldData,
          data: [optimisticGame, ...(oldData?.data || [])],
          total: (oldData?.total || 0) + 1,
        };
      });

      return { previousGames };
    },
    onSuccess: gameId => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ['vendor-games'] });
      queryClient.invalidateQueries({ queryKey: ['vendor-stats'] });

      toast.success(
        t('vendor.gameCreatedSuccess') ||
          'Game created successfully! It will be reviewed by admin before going live.'
      );
    },
    onError: (error, variables, context) => {
      // Rollback optimistic update
      if (context?.previousGames) {
        queryClient.setQueryData(['vendor-games'], context.previousGames);
      }

      apiLogger.error('Error creating game:', error);
      toast.error(t('vendor.gameCreatedError') || 'Failed to create game');
    },
    onSettled: () => {
      // Always refetch after error or success
      queryClient.invalidateQueries({ queryKey: ['vendor-games'] });
    },
  });
};

export const useUpdateGame = () => {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: async ({
      gameId,
      vendorId,
      gameData,
    }: {
      gameId: string;
      vendorId: string;
      gameData: Partial<GameFormData>;
    }) => {
      return await vendorService.updateGame(gameId, vendorId, gameData);
    },
    onMutate: async ({ gameId, vendorId, gameData }) => {
      await queryClient.cancelQueries({ queryKey: ['vendor-games'] });
      await queryClient.cancelQueries({ queryKey: ['game', gameId] });

      const previousGames = queryClient.getQueryData(['vendor-games']);
      const previousGame = queryClient.getQueryData(['game', gameId]);

      // Optimistically update games list
      queryClient.setQueryData(['vendor-games'], (old: unknown) => {
        const oldData = old as VendorGamesResponse | undefined;
        if (!oldData?.data) return old;

        return {
          ...oldData,
          data: oldData.data.map((game: VendorGame) =>
            game.id === gameId
              ? { ...game, ...gameData, updatedAt: Date.now() }
              : game
          ),
        };
      });

      // Optimistically update individual game
      queryClient.setQueryData(['game', gameId], (old: unknown) => {
        if (!old) return old;
        const existingGame = old as VendorGame;
        return { ...existingGame, ...gameData, updatedAt: Date.now() };
      });

      return { previousGames, previousGame };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-games'] });
      queryClient.invalidateQueries({ queryKey: ['vendor-stats'] });
      toast.success(
        t('vendor.gameUpdatedSuccess') || 'Game updated successfully!'
      );
    },
    onError: (error, { gameId }, context) => {
      if (context?.previousGames) {
        queryClient.setQueryData(['vendor-games'], context.previousGames);
      }
      if (context?.previousGame) {
        queryClient.setQueryData(['game', gameId], context.previousGame);
      }

      apiLogger.error('Error updating game:', error);
      toast.error(t('vendor.gameUpdatedError') || 'Failed to update game');
    },
  });
};

export const useDeleteGame = () => {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: async (gameId: string) => {
      const response = await fetch(`/api/games/${gameId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to delete game');
      }

      return response.json();
    },
    onMutate: async gameId => {
      await queryClient.cancelQueries({ queryKey: ['vendor-games'] });

      const previousGames = queryClient.getQueryData(['vendor-games']);

      // Optimistically remove the game
      queryClient.setQueryData(['vendor-games'], (old: unknown) => {
        const oldData = old as VendorGamesResponse | undefined;
        if (!oldData?.data) return old;

        return {
          ...oldData,
          data: oldData.data.filter((game: VendorGame) => game.id !== gameId),
          total: Math.max(0, (oldData.total || 0) - 1),
        };
      });

      return { previousGames };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-games'] });
      queryClient.invalidateQueries({ queryKey: ['vendor-stats'] });
      toast.success(
        t('vendor.gameDeletedSuccess') || 'Game deleted successfully!'
      );
    },
    onError: (error, gameId, context) => {
      if (context?.previousGames) {
        queryClient.setQueryData(['vendor-games'], context.previousGames);
      }

      apiLogger.error('Error deleting game:', error);
      toast.error(t('vendor.gameDeletedError') || 'Failed to delete game');
    },
  });
};

export const useSaveGameDraft = () => {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: async ({ gameData }: { gameData: Partial<GameFormData> }) => {
      // Save to localStorage for now, implement server-side drafts later
      const draftKey = `game-draft-${Date.now()}`;
      localStorage.setItem(draftKey, JSON.stringify(gameData));
      return draftKey;
    },
    onSuccess: () => {
      toast.success(
        t('vendor.draftSavedSuccess') || 'Game saved as draft successfully!'
      );
    },
    onError: error => {
      apiLogger.error('Error saving draft:', error);
      toast.error(t('vendor.draftSavedError') || 'Failed to save draft');
    },
  });
};

export const useCreateVendorReport = () => {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: async (reportData: {
      name: string;
      description: string;
      type: 'FINANCIAL' | 'USERS' | 'GAMES' | 'VENDORS' | 'CUSTOM';
      format: 'PDF' | 'CSV' | 'XLSX';
      parameters: Record<string, unknown>;
    }) => {
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(reportData),
      });

      if (!response.ok) {
        throw new Error('Failed to create report');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-reports'] });
      toast.success(
        t('vendor.reportCreatedSuccess') ||
          'Report creation started successfully!'
      );
    },
    onError: error => {
      apiLogger.error('Error creating report:', error);
      toast.error(t('vendor.reportCreatedError') || 'Failed to create report');
    },
  });
};

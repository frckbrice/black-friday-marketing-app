import { enrichWinnersData } from '@/lib/services/winnerEnrichmentService';
import { useQuery } from '@tanstack/react-query';
import { useGameWinners } from './useApi';

/**
 * Hook to fetch and enrich winners data for admin display
 */
export const useEnrichedWinners = (gameId?: string) => {
  const {
    data: rawWinners = [],
    isLoading,
    error,
    ...rest
  } = useGameWinners(gameId);

  return useQuery({
    queryKey: ['enriched-winners', gameId],
    queryFn: async () => {
      if (rawWinners.length === 0) return [];
      return await enrichWinnersData(rawWinners);
    },
    enabled: !isLoading && rawWinners.length > 0,
    staleTime: 5 * 60 * 1000, // 5 minutes
    ...rest,
  });
};

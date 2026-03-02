'use client';

import { persistQueryClient } from '@tanstack/query-persist-client-core';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useEffect, useState } from 'react';

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Time before data is considered stale (mobile-optimized)
            staleTime: 5 * 60 * 1000, // 5 minutes for mobile
            // Time before inactive queries are garbage collected (reduced for memory)
            gcTime: 10 * 60 * 1000, // 10 minutes - more aggressive cleanup
            // Network mode for better mobile handling
            networkMode: 'online',
            // Retry failed requests (mobile-optimized)
            retry: (failureCount, error: any) => {
              // Don't retry on 4xx errors (client errors, auth errors)
              if (error?.status >= 400 && error?.status < 500) {
                return false;
              }
              // Don't retry Firestore connection/auth errors
              if (
                error?.code === 'permission-denied' ||
                error?.code === 'unauthenticated' ||
                error?.message?.includes('400') ||
                error?.message?.includes('Bad Request')
              ) {
                return false;
              }
              // Very conservative retries for mobile
              return failureCount < 1;
            },
            // Mobile-specific behavior
            refetchOnWindowFocus: false,
            refetchOnReconnect: true, // Enable for mobile network switches
            refetchOnMount: false,
          },
          mutations: {
            // Retry failed mutations (reduced for better performance)
            retry: (failureCount, error: any) => {
              // Don't retry on 4xx errors
              if (error?.status >= 400 && error?.status < 500) {
                return false;
              }
              // Reduce retries to prevent excessive calls
              return failureCount < 1;
            },
            // Add retry delay to prevent rapid retries
            retryDelay: 2000, // 2 seconds
          },
        },
      })
  );

  // Set up persistence (only on client side)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const persister = createSyncStoragePersister({
      storage: window.localStorage,
      key: 'REACT_QUERY_OFFLINE_CACHE',
      serialize: JSON.stringify,
      deserialize: JSON.parse,
    });

    persistQueryClient({
      queryClient: queryClient as any,
      persister,
      maxAge: 10 * 60 * 1000, // 10 minutes - same as gcTime
      buster: '', // Add version here if you need cache invalidation
      dehydrateOptions: {
        // Only persist successful queries
        shouldDehydrateQuery: (query: any) => {
          return query.state.status === 'success';
        },
      },
    });
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}

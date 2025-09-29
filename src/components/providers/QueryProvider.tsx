'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useState } from 'react';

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
              // Don't retry on 4xx errors
              if (error?.status >= 400 && error?.status < 500) {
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

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}

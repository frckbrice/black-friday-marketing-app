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
            // Time before data is considered stale (increased for better performance)
            staleTime: 10 * 60 * 1000, // 10 minutes
            // Time before inactive queries are garbage collected
            gcTime: 30 * 60 * 1000, // 30 minutes
            // Retry failed requests (reduced for better performance)
            retry: (failureCount, error: any) => {
              // Don't retry on 4xx errors
              if (error?.status >= 400 && error?.status < 500) {
                return false;
              }
              // Reduce retries to prevent excessive calls
              return failureCount < 1;
            },
            // Refetch on window focus (disabled for better performance)
            refetchOnWindowFocus: false,
            // Refetch on reconnect (disabled for better performance)
            refetchOnReconnect: false,
            // Don't refetch on mount if data exists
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

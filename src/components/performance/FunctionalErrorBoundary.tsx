'use client';

import { ErrorBoundary, FallbackProps } from 'react-error-boundary';
import { ErrorInfo } from 'react';
import { AlertTriangle, ArrowLeft, Home, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'next/navigation';
import { errorTracker } from '@/lib/services/errorTrackingService';

interface FunctionalErrorBoundaryProps {
  children: React.ReactNode;
  level?: 'app' | 'page' | 'component';
  fallback?: React.ComponentType<FallbackProps>;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  showDetails?: boolean;
}

function ErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
  const { t } = useTranslation();
  const router = useRouter();

  const handleGoHome = () => {
    router.push('/');
    resetErrorBoundary();
  };

  const handleGoBack = () => {
    router.back();
    resetErrorBoundary();
  };

  return (
    <div className='min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-orange-50 dark:from-red-950 dark:to-orange-950 p-4'>
      <div className='max-w-md w-full bg-white dark:bg-gray-800 rounded-lg shadow-xl p-8 text-center'>
        <div className='mb-6'>
          <div className='mx-auto w-16 h-16 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center mb-4'>
            <AlertTriangle className='w-8 h-8 text-red-600 dark:text-red-400' />
          </div>
          <h1 className='text-2xl font-bold text-gray-900 dark:text-white mb-2'>
            {t('error.title', 'Something went wrong')}
          </h1>
          <p className='text-gray-600 dark:text-gray-300'>
            {t(
              'error.description',
              'We encountered an unexpected error. Please try again.'
            )}
          </p>
        </div>

        {process.env.NODE_ENV === 'development' && (
          <div className='mb-6 p-4 bg-gray-100 dark:bg-gray-700 rounded-lg text-left'>
            <h3 className='font-mono text-sm font-semibold text-red-600 dark:text-red-400 mb-2'>
              {error.name}: {error.message}
            </h3>
            <pre className='text-xs text-gray-600 dark:text-gray-300 overflow-auto max-h-32'>
              {error.stack}
            </pre>
          </div>
        )}

        <div className='flex flex-col sm:flex-row gap-3'>
          <Button
            onClick={resetErrorBoundary}
            className='flex-1 bg-orange-600 hover:bg-orange-700 text-white'
          >
            <RefreshCw className='w-4 h-4 mr-2' />
            {t('error.retry', 'Try Again')}
          </Button>
          <Button onClick={handleGoBack} variant='outline' className='flex-1'>
            <ArrowLeft className='w-4 h-4 mr-2' />
            {t('error.goBack', 'Go Back')}
          </Button>
          <Button onClick={handleGoHome} variant='outline' className='flex-1'>
            <Home className='w-4 h-4 mr-2' />
            {t('error.goHome', 'Home')}
          </Button>
        </div>
      </div>
    </div>
  );
}

function FunctionalErrorBoundary({
  children,
  level = 'component',
  fallback: CustomFallback,
  onError,
  showDetails = process.env.NODE_ENV === 'development',
}: FunctionalErrorBoundaryProps) {
  const handleError = (
    error: Error,
    errorInfo: { componentStack?: string | null }
  ) => {
    // Track error with our error tracking service
    errorTracker.captureReactError(
      error,
      { componentStack: errorInfo.componentStack || '' },
      `${level}_boundary`
    );

    // Call custom error handler if provided
    onError?.(error, errorInfo);
  };

  const Fallback = CustomFallback || ErrorFallback;

  return (
    <ErrorBoundary
      FallbackComponent={Fallback}
      onError={handleError}
      onReset={() => {
        // Reset any global state if needed
        if (typeof window !== 'undefined') {
          window.location.reload();
        }
      }}
    >
      {children}
    </ErrorBoundary>
  );
}

export default FunctionalErrorBoundary;

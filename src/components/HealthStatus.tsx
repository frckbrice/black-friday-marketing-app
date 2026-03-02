'use client';

import {
  detailedHealthCheck,
  HealthStatus,
  quickHealthCheck,
} from '@/lib/utils/health-check';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface HealthStatusProps {
  showDetails?: boolean;
  refreshInterval?: number;
  className?: string;
}

export const HealthStatusComponent: React.FC<HealthStatusProps> = ({
  showDetails = false,
  refreshInterval = 30000,
  className = '',
}) => {
  const { t } = useTranslation();
  const [healthStatus, setHealthStatus] = useState<HealthStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  const checkHealth = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const status = showDetails
        ? await detailedHealthCheck()
        : await quickHealthCheck();

      setHealthStatus(status);
      setLastChecked(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : t('healthStatus.error'));
      setHealthStatus({
        isHealthy: false,
        isDegraded: false,
        isUnhealthy: true,
        status: 'unhealthy',
      });
    } finally {
      setIsLoading(false);
    }
  }, [showDetails, t]);

  useEffect(() => {
    checkHealth();

    if (refreshInterval > 0) {
      const interval = setInterval(checkHealth, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [showDetails, refreshInterval, checkHealth]);

  const getStatusColor = () => {
    if (!healthStatus) return 'text-gray-500';
    if (healthStatus.isHealthy) return 'text-green-500';
    if (healthStatus.isDegraded) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getStatusIcon = () => {
    if (!healthStatus) return '⏳';
    if (healthStatus.isHealthy) return '✅';
    if (healthStatus.isDegraded) return '⚠️';
    return '❌';
  };

  const getStatusText = () => {
    if (!healthStatus) return t('healthStatus.checking');
    if (healthStatus.isHealthy) return t('healthStatus.allSystemsOperational');
    if (healthStatus.isDegraded) return t('healthStatus.someServicesDegraded');
    return t('healthStatus.systemIssuesDetected');
  };

  return (
    <div className={`health-status ${className}`}>
      <div className='flex items-center space-x-2'>
        <span className='text-lg'>{getStatusIcon()}</span>
        <span className={`font-medium ${getStatusColor()}`}>
          {getStatusText()}
        </span>
        {isLoading && (
          <span className='text-sm text-gray-500'>
            ({t('healthStatus.checking')})
          </span>
        )}
      </div>

      {lastChecked && (
        <div className='text-xs text-gray-500 mt-1'>
          {t('healthStatus.lastChecked')}: {lastChecked.toLocaleTimeString()}
        </div>
      )}

      {error && (
        <div className='text-sm text-red-500 mt-1'>
          {t('healthStatus.error')}: {error}
        </div>
      )}

      {showDetails && healthStatus && (
        <div className='mt-2 text-xs text-gray-600'>
          <button
            onClick={checkHealth}
            disabled={isLoading}
            className='px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50'
          >
            {isLoading ? t('healthStatus.checking') : t('healthStatus.refresh')}
          </button>
        </div>
      )}
    </div>
  );
};

export default HealthStatusComponent;

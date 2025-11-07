'use client';

import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency } from '@/lib/utils/currency';
import { logger } from '@/lib/utils/logger';
import { getAuth } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle,
  Clock,
  Copy,
  Gift,
  Ticket,
  TrendingUp,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

interface DiscountCoupon {
  id: string;
  userId: string;
  gameId: string;
  shopId: string;
  couponCode: string;
  discountAmount: number;
  minimumPurchase: number;
  isUsed: boolean;
  usedAt?: number;
  expiresAt: number;
  createdAt: number;
  shopName: string;
  gameTitle: string;
}

interface CouponStats {
  totalGenerated: number;
  totalUsed: number;
  totalExpired: number;
  activeCoupons: number;
  totalSavings: number;
}

export const DiscountCoupons: React.FC = () => {
  const { t } = useTranslation();
  const [coupons, setCoupons] = useState<DiscountCoupon[]>([]);
  const [stats, setStats] = useState<CouponStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    fetchCoupons();
    fetchStats();
  }, []);

  const getAuthToken = async (): Promise<string | null> => {
    try {
      const auth = getAuth();
      const user = auth.currentUser;
      if (user) {
        return await user.getIdToken();
      }
      return null;
    } catch (error) {
      logger.error('Error getting auth token:', error);
      return null;
    }
  };

  const fetchCoupons = useCallback(async () => {
    try {
      const token = await getAuthToken();
      if (!token) {
        toast.error('Authentication required');
        setLoading(false);
        return;
      }

      const response = await fetch('/api/gamification/coupons', {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      // Safely parse JSON response
      const contentType = response.headers.get('content-type');
      const text = await response.text();

      if (!contentType || !contentType.includes('application/json')) {
        logger.error(
          'Invalid content-type received:',
          contentType,
          'Response:',
          text.substring(0, 200)
        );
        throw new Error('Invalid response format: expected JSON');
      }

      if (!text || text.trim().length === 0) {
        throw new Error('Empty response body');
      }

      let data;
      try {
        data = JSON.parse(text);
      } catch (parseError: any) {
        logger.error(
          'JSON parse error:',
          parseError.message,
          'Response:',
          text.substring(0, 200)
        );
        throw new Error(`Invalid JSON response: ${parseError.message}`);
      }

      if (data.success) {
        setCoupons(data.coupons || []);
      } else {
        throw new Error(data.error || 'Failed to fetch coupons');
      }
    } catch (error) {
      logger.error('Error fetching coupons:', error);
      toast.error('Failed to load coupons');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const token = await getAuthToken();
      if (!token) {
        return;
      }

      const response = await fetch('/api/gamification/coupons', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'stats' }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      // Safely parse JSON response
      const contentType = response.headers.get('content-type');
      const text = await response.text();

      if (!contentType || !contentType.includes('application/json')) {
        logger.error(
          'Invalid content-type received:',
          contentType,
          'Response:',
          text.substring(0, 200)
        );
        throw new Error('Invalid response format: expected JSON');
      }

      if (!text || text.trim().length === 0) {
        throw new Error('Empty response body');
      }

      let data;
      try {
        data = JSON.parse(text);
      } catch (parseError: any) {
        logger.error(
          'JSON parse error:',
          parseError.message,
          'Response:',
          text.substring(0, 200)
        );
        throw new Error(`Invalid JSON response: ${parseError.message}`);
      }

      if (data.success) {
        setStats(data.stats);
      }
    } catch (error) {
      logger.error('Error fetching coupon stats:', error);
    }
  }, []);

  const copyCouponCode = useCallback(async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast.success('Coupon code copied to clipboard!');
      setTimeout(() => setCopiedCode(null), 2000);
    } catch (error) {
      logger.error('Failed to copy coupon code:', error);
      toast.error('Failed to copy coupon code');
    }
  }, []);

  const getTimeRemaining = (expiresAt: number) => {
    const now = Date.now();
    const timeLeft = expiresAt - now;

    if (timeLeft <= 0) return 'Expired';

    const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
    const hours = Math.floor(
      (timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
    );

    if (days > 0) return `${days}d ${hours}h`;
    return `${hours}h`;
  };

  const isExpired = useCallback(
    (expiresAt: number) => Date.now() > expiresAt,
    []
  );

  const activeCoupons = useMemo(
    () =>
      coupons.filter(coupon => !coupon.isUsed && !isExpired(coupon.expiresAt)),
    [coupons, isExpired]
  );
  const usedCoupons = useMemo(
    () => coupons.filter(coupon => coupon.isUsed),
    [coupons]
  );
  const expiredCoupons = useMemo(
    () =>
      coupons.filter(coupon => !coupon.isUsed && isExpired(coupon.expiresAt)),
    [coupons, isExpired]
  );

  if (loading) {
    return (
      <div className='flex items-center justify-center p-8'>
        <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500'></div>
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      {/* Stats Overview */}
      {stats && (
        <div className='grid grid-cols-1 md:grid-cols-4 gap-4'>
          <Card>
            <CardContent className='p-4'>
              <div className='flex items-center space-x-2'>
                <Ticket className='w-5 h-5 text-blue-600' />
                <div>
                  <p className='text-sm text-gray-600'>Total Generated</p>
                  <p className='text-2xl font-bold'>{stats.totalGenerated}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className='p-4'>
              <div className='flex items-center space-x-2'>
                <CheckCircle className='w-5 h-5 text-green-600' />
                <div>
                  <p className='text-sm text-gray-600'>Used</p>
                  <p className='text-2xl font-bold'>{stats.totalUsed}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className='p-4'>
              <div className='flex items-center space-x-2'>
                <AlertCircle className='w-5 h-5 text-red-600' />
                <div>
                  <p className='text-sm text-gray-600'>Expired</p>
                  <p className='text-2xl font-bold'>{stats.totalExpired}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className='p-4'>
              <div className='flex items-center space-x-2'>
                <TrendingUp className='w-5 h-5 text-orange-600' />
                <div>
                  <p className='text-sm text-gray-600'>Total Savings</p>
                  <p className='text-2xl font-bold'>
                    {formatCurrency(stats.totalSavings)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Active Coupons */}
      <Card>
        <CardHeader>
          <CardTitle className='flex items-center space-x-2'>
            <Gift className='w-5 h-5 text-green-600' />
            <span>{t('gamification.coupons.title')}</span>
            <Badge variant='secondary'>{activeCoupons.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {activeCoupons.length === 0 ? (
            <div className='text-center py-8 text-gray-500'>
              <Ticket className='w-12 h-12 mx-auto mb-4 text-gray-300' />
              <p>{t('gamification.coupons.noCouponsTitle')}</p>
              <p className='text-sm'>
                {t('gamification.coupons.noCouponsMessage')}
              </p>
            </div>
          ) : (
            <div className='space-y-4'>
              {activeCoupons.map(coupon => (
                <div
                  key={coupon.id}
                  className='border rounded-lg p-4 bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20'
                >
                  <div className='flex items-center justify-between'>
                    <div className='flex-1'>
                      <div className='flex items-center space-x-2 mb-2'>
                        <h3 className='font-semibold text-lg'>
                          {coupon.couponCode}
                        </h3>
                        <Badge
                          variant='outline'
                          className='text-green-600 border-green-600'
                        >
                          {formatCurrency(coupon.discountAmount)}{' '}
                          {t('common.off')}
                        </Badge>
                      </div>
                      <p className='text-sm text-gray-600 mb-1'>
                        {t('gamification.coupons.forGame', {
                          gameTitle: `${coupon.shopName} - ${coupon.gameTitle}`,
                        })}
                      </p>
                      <p className='text-sm text-gray-500'>
                        {t('gamification.coupons.minPurchase')}:{' '}
                        {formatCurrency(coupon.minimumPurchase)}
                      </p>
                      <div className='flex items-center space-x-4 mt-2'>
                        <div className='flex items-center space-x-1 text-sm text-orange-600'>
                          <Clock className='w-4 h-4' />
                          <span>
                            {t('gamification.coupons.expires')}:{' '}
                            {getTimeRemaining(coupon.expiresAt)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <Button
                      variant='outline'
                      size='sm'
                      onClick={() => copyCouponCode(coupon.couponCode)}
                      className='ml-4'
                    >
                      {copiedCode === coupon.couponCode ? (
                        <CheckCircle className='w-4 h-4 text-green-600' />
                      ) : (
                        <Copy className='w-4 h-4' />
                      )}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Used Coupons */}
      {usedCoupons.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className='flex items-center space-x-2'>
              <CheckCircle className='w-5 h-5 text-green-600' />
              <span>{t('gamification.coupons.status.used')}</span>
              <Badge variant='secondary'>{usedCoupons.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className='space-y-3'>
              {usedCoupons.map(coupon => (
                <div
                  key={coupon.id}
                  className='border rounded-lg p-3 bg-gray-50 dark:bg-gray-800'
                >
                  <div className='flex items-center justify-between'>
                    <div>
                      <p className='font-medium'>{coupon.couponCode}</p>
                      <p className='text-sm text-gray-600'>
                        {coupon.shopName} - {coupon.gameTitle}
                      </p>
                      <p className='text-sm text-gray-500'>
                        Used on: {new Date(coupon.usedAt!).toLocaleDateString()}
                      </p>
                    </div>
                    <Badge
                      variant='outline'
                      className='text-green-600 border-green-600'
                    >
                      Used
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Expired Coupons */}
      {expiredCoupons.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className='flex items-center space-x-2'>
              <AlertCircle className='w-5 h-5 text-red-600' />
              <span>{t('gamification.coupons.status.expired')}</span>
              <Badge variant='secondary'>{expiredCoupons.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className='space-y-3'>
              {expiredCoupons.map(coupon => (
                <div
                  key={coupon.id}
                  className='border rounded-lg p-3 bg-red-50 dark:bg-red-900/20'
                >
                  <div className='flex items-center justify-between'>
                    <div>
                      <p className='font-medium'>{coupon.couponCode}</p>
                      <p className='text-sm text-gray-600'>
                        {coupon.shopName} - {coupon.gameTitle}
                      </p>
                      <p className='text-sm text-gray-500'>
                        Expired:{' '}
                        {new Date(coupon.expiresAt).toLocaleDateString()}
                      </p>
                    </div>
                    <Badge
                      variant='outline'
                      className='text-red-600 border-red-600'
                    >
                      Expired
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

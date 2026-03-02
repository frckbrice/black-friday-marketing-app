import { useQuery } from '@tanstack/react-query';
import { securePaymentService } from '@/lib/services/securePaymentService';
import { paymentPollingService } from '@/lib/services/paymentPollingService';
import type { PaymentRecord, TransactionHistory } from './types';
import type { PaymentStatus } from '@/lib/services/securePaymentService';
import { apiLogger } from '@/lib/utils/logger';

// Query keys
export const paymentQueryKeys = {
  paymentStatus: (transactionId: string) =>
    ['payment', 'status', transactionId] as const,
  paymentHistory: (userId: string) => ['payment', 'history', userId] as const,
  paymentMethods: ['payment', 'methods'] as const,
  exchangeRates: ['payment', 'exchange-rates'] as const,
  userPayments: (userId: string) => ['payment', 'user', userId] as const,
} as const;

// Get payment status
export const usePaymentStatus = (transactionId: string, userId?: string) => {
  return useQuery({
    queryKey: paymentQueryKeys.paymentStatus(transactionId),
    queryFn: async (): Promise<PaymentStatus | null> => {
      if (!transactionId) return null;

      try {
        const response =
          await securePaymentService.checkTransactionStatus(transactionId);
        return response?.status || null;
      } catch (error) {
        apiLogger.error('Error fetching payment status:', error);
        return null;
      }
    },
    enabled: !!transactionId,
    staleTime: 30 * 1000, // 30 seconds - payment status can change quickly
    gcTime: 2 * 60 * 1000, // 2 minutes
    retry: 3,
    refetchInterval: query => {
      const data = query.state.data;
      // Stop polling if payment is completed or failed
      if (data === 'SUCCESS' || data === 'FAILED') {
        return false;
      }
      // Poll every 5 seconds for pending payments
      return 5 * 1000;
    },
  });
};

// Get user payment history
export const usePaymentHistory = (userId: string, limit: number = 50) => {
  return useQuery({
    queryKey: paymentQueryKeys.paymentHistory(userId),
    queryFn: async (): Promise<TransactionHistory[]> => {
      if (!userId) return [];

      try {
        // getUserPaymentHistory method not implemented yet
        const history: TransactionHistory[] = [];
        return history;
      } catch (error) {
        apiLogger.error('Error fetching payment history:', error);
        return [];
      }
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 15 * 60 * 1000, // 15 minutes
    retry: 2,
  });
};

// Get available payment methods
export const usePaymentMethods = () => {
  return useQuery({
    queryKey: paymentQueryKeys.paymentMethods,
    queryFn: async () => {
      try {
        // getAvailablePaymentMethods method not implemented yet
        const methods = [
          { id: '1', name: 'MTN MOMO', type: 'mobile' },
          { id: '2', name: 'Orange Money', type: 'mobile' },
        ];
        return methods;
      } catch (error) {
        apiLogger.error('Error fetching payment methods:', error);
        return [];
      }
    },
    staleTime: 10 * 60 * 1000, // 10 minutes - payment methods don't change often
    gcTime: 30 * 60 * 1000, // 30 minutes
    retry: 1,
  });
};

// Get current exchange rates
export const useExchangeRates = () => {
  return useQuery({
    queryKey: paymentQueryKeys.exchangeRates,
    queryFn: async () => {
      try {
        // getCurrentExchangeRates method not implemented yet
        const rates = { USD: 1, EUR: 0.85, XAF: 580 };
        return rates;
      } catch (error) {
        apiLogger.error('Error fetching exchange rates:', error);
        return {};
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes - exchange rates can change frequently
    gcTime: 15 * 60 * 1000, // 15 minutes
    retry: 2,
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  });
};

// Get user's recent payments
export const useUserPayments = (userId: string) => {
  return useQuery({
    queryKey: paymentQueryKeys.userPayments(userId),
    queryFn: async (): Promise<PaymentRecord[]> => {
      if (!userId) return [];

      try {
        // getUserPayments method not implemented yet
        const payments: PaymentRecord[] = [];
        return payments;
      } catch (error) {
        apiLogger.error('Error fetching user payments:', error);
        return [];
      }
    },
    enabled: !!userId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 2,
  });
};

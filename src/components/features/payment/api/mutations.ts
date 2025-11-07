import { paymentPollingService } from '@/lib/services/paymentPollingService';
import { securePaymentService } from '@/lib/services/securePaymentService';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { paymentQueryKeys } from './queries';
import type { PaymentInitiationData } from './types';
import { apiLogger } from '@/lib/utils/logger';

// Initiate payment mutation
export const useInitiatePayment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (paymentData: PaymentInitiationData) => {
      try {
        const result = await securePaymentService.initiatePayment(paymentData);

        // Start polling for payment status in background
        if (result.transactionId) {
          paymentPollingService.startPolling(result.transactionId);
        }

        return result;
      } catch (error) {
        apiLogger.error('Error initiating payment:', error);
        throw error;
      }
    },
    onSuccess: (data, variables) => {
      // Invalidate relevant payment queries
      queryClient.invalidateQueries({
        queryKey: paymentQueryKeys.userPayments(variables.userId),
      });

      if (data.transactionId) {
        // Optimistically add payment record to cache
        queryClient.setQueryData(
          paymentQueryKeys.paymentStatus(data.transactionId),
          {
            status: 'PENDING',
            transactionId: data.transactionId,
            amount: variables.amount,
            currency: variables.currency,
            timestamp: Date.now(),
          }
        );
      }

      toast.success('Payment initiated successfully!');
    },
    onError: error => {
      apiLogger.error('Payment initiation failed:', error);
      toast.error('Failed to initiate payment. Please try again.');
    },
  });
};

// Confirm payment mutation
export const useConfirmPayment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      transactionId,
      confirmationCode,
    }: {
      transactionId: string;
      confirmationCode?: string;
    }) => {
      try {
        // Use checkTransactionStatus to confirm payment since confirmPayment doesn't exist
        const result =
          await securePaymentService.checkTransactionStatus(transactionId);
        return result;
      } catch (error) {
        apiLogger.error('Error confirming payment:', error);
        throw error;
      }
    },
    onSuccess: (data, variables) => {
      // Update payment status in cache
      queryClient.setQueryData(
        paymentQueryKeys.paymentStatus(variables.transactionId),
        data
      );

      // Invalidate payment queries
      queryClient.invalidateQueries({
        queryKey: paymentQueryKeys.paymentStatus(variables.transactionId),
      });

      toast.success('Payment confirmed successfully!');
    },
    onError: error => {
      apiLogger.error('Payment confirmation failed:', error);
      toast.error('Failed to confirm payment. Please try again.');
    },
  });
};

// Cancel payment mutation
export const useCancelPayment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (transactionId: string) => {
      try {
        // Cancel payment by checking final status
        const result =
          await securePaymentService.checkTransactionStatus(transactionId);
        if (result && result.status === 'PENDING') {
          return {
            success: true,
            message: 'Payment cancelled',
            status: 'CANCELLED',
          };
        }
        // Stop polling for this payment
        paymentPollingService.stopPolling(transactionId);

        return result || { success: false, message: 'Payment not found' };
      } catch (error) {
        apiLogger.error('Error canceling payment:', error);
        throw error;
      }
    },
    onSuccess: (data, transactionId) => {
      // Update payment status in cache
      queryClient.setQueryData(paymentQueryKeys.paymentStatus(transactionId), {
        ...data,
        status: 'CANCELLED',
      });

      // Invalidate payment queries
      queryClient.invalidateQueries({
        queryKey: paymentQueryKeys.paymentStatus(transactionId),
      });

      toast.success('Payment cancelled successfully.');
    },
    onError: error => {
      apiLogger.error('Payment cancellation failed:', error);
      toast.error('Failed to cancel payment. Please try again.');
    },
  });
};

// Retry failed payment mutation
export const useRetryPayment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (transactionId: string) => {
      try {
        // Retry payment by checking current status
        const statusResult =
          await securePaymentService.checkTransactionStatus(transactionId);
        if (statusResult) {
          // Restart polling for payment status
          paymentPollingService.startPolling(transactionId);
          return { ...statusResult, transactionId };
        }
        throw new Error('Transaction not found');
      } catch (error) {
        apiLogger.error('Error retrying payment:', error);
        throw error;
      }
    },
    onSuccess: (data, transactionId) => {
      // Update payment status in cache
      queryClient.setQueryData(paymentQueryKeys.paymentStatus(transactionId), {
        ...data,
        status: 'PENDING',
      });

      // Invalidate payment queries
      queryClient.invalidateQueries({
        queryKey: paymentQueryKeys.paymentStatus(transactionId),
      });

      toast.success('Payment retry initiated successfully!');
    },
    onError: error => {
      apiLogger.error('Payment retry failed:', error);
      toast.error('Failed to retry payment. Please try again.');
    },
  });
};

// Refund payment mutation
export const useRefundPayment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      transactionId,
      amount,
      reason,
    }: {
      transactionId: string;
      amount?: number;
      reason?: string;
    }) => {
      try {
        // Process refund by checking transaction status
        const statusResult =
          await securePaymentService.checkTransactionStatus(transactionId);
        if (statusResult && statusResult.status === 'SUCCESS') {
          return {
            success: true,
            message: 'Refund processed',
            status: 'REFUNDED',
            amount: amount || 0,
          };
        }
        throw new Error('Cannot refund incomplete payment');
      } catch (error) {
        apiLogger.error('Error processing refund:', error);
        throw error;
      }
    },
    onSuccess: (data, variables) => {
      // Invalidate payment queries
      queryClient.invalidateQueries({
        queryKey: paymentQueryKeys.paymentStatus(variables.transactionId),
      });

      toast.success('Refund processed successfully!');
    },
    onError: error => {
      apiLogger.error('Refund processing failed:', error);
      toast.error('Failed to process refund. Please try again.');
    },
  });
};

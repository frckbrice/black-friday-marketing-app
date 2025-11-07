import { sanitizeErrorMessage } from '@/lib/utils/error-sanitizer';
import type { Ticket } from '@/types';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiLogger } from '@/lib/utils/logger';

// Note: Balance-based game joining has been removed.
// All game participation now goes through the payment flow (PaymentModal -> Payment Gateway -> Ticket Creation Service).
// This ensures proper payment verification and consistent ticket/coupon generation.

// Share Game Mutation
export const useShareGame = () => {
  return useMutation({
    mutationFn: async ({
      gameId,
      platform,
    }: {
      gameId: string;
      platform: 'facebook' | 'twitter' | 'whatsapp' | 'copy';
    }) => {
      const gameUrl = `${window.location.origin}/games/${gameId}`;

      switch (platform) {
        case 'copy':
          await navigator.clipboard.writeText(gameUrl);
          break;
        case 'facebook':
          window.open(
            `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(gameUrl)}`,
            '_blank',
            'noopener,noreferrer'
          );
          break;
        case 'twitter':
          window.open(
            `https://twitter.com/intent/tweet?url=${encodeURIComponent(gameUrl)}&text=Check out this amazing lottery game!`,
            '_blank',
            'noopener,noreferrer'
          );
          break;
        case 'whatsapp':
          window.open(
            `https://wa.me/?text=${encodeURIComponent(`Check out this game: ${gameUrl}`)}`,
            '_blank',
            'noopener,noreferrer'
          );
          break;
      }

      return { success: true, gameId, platform };
    },
    onSuccess: data => {
      const message =
        data.platform === 'copy'
          ? 'Game link copied to clipboard!'
          : 'Game shared successfully!';
      toast.success(message);
    },
    onError: error => {
      apiLogger.error('Failed to share game:', error);
      toast.error(sanitizeErrorMessage(error));
    },
  });
};

// Send Ticket SMS Mutation
export const useSendTicketSMS = () => {
  return useMutation({
    mutationFn: async ({
      ticketData,
      phone,
    }: {
      ticketData: Ticket;
      phone: string;
    }) => {
      const response = await fetch('/api/notifications/send-sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: phone,
          message: `🎫 Your game ticket: ${ticketData.ticketNumber} for ${ticketData.gameTitle}. Good luck! Check your email for full details.`,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send SMS');
      }

      return response.json();
    },
    onSuccess: () => {
      toast.success('SMS sent successfully!');
    },
    onError: error => {
      apiLogger.error('Failed to send SMS:', error);
      toast.error(sanitizeErrorMessage(error));
    },
  });
};

// Send Ticket Email Mutation
export const useSendTicketEmail = () => {
  return useMutation({
    mutationFn: async ({
      ticketData,
      userEmail,
    }: {
      ticketData: Ticket;
      userEmail: string;
    }) => {
      const response = await fetch('/api/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'ticket',
          to: userEmail,
          subject: `Your Lottery Ticket - ${ticketData.gameTitle}`,
          data: {
            ticketNumber: ticketData.ticketNumber,
            gameTitle: ticketData.gameTitle,
            price: ticketData.price,
            currency: ticketData.currency,
            purchaseDate: new Date(
              ticketData.purchaseDate
            ).toLocaleDateString(),
            alternativeNumbers: ticketData.alternativeNumbers,
          },
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send email');
      }

      return response.json();
    },
    onSuccess: () => {
      toast.success('Email sent successfully!');
    },
    onError: error => {
      apiLogger.error('Failed to send email:', error);
      toast.error(sanitizeErrorMessage(error));
    },
  });
};

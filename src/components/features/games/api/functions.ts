import { LotteryGame, Ticket } from '@/types';

// Import centralized utilities

/**
 * Calculate time remaining until a specific timestamp
 */
export const getTimeRemaining = (endTime: number): string => {
  const now = Date.now();
  const diff = endTime - now;

  if (diff <= 0) return 'Expired';

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);

  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
};

/**
 * Calculate game progress percentage
 */
export const calculateGameProgress = (
  currentParticipants: number,
  maxParticipants: number
): number => {
  if (maxParticipants <= 0) return 0;
  return Math.min((currentParticipants / maxParticipants) * 100, 100);
};

/**
 * Check if game is active
 */
export const isGameActive = (game: LotteryGame): boolean => {
  const now = Date.now();
  return game.isActive && now >= game.startDate && now <= game.endDate;
};

/**
 * Check if game is starting soon
 */
export const isGameStartingSoon = (
  game: LotteryGame,
  minutesThreshold: number = 30
): boolean => {
  const now = Date.now();
  const timeUntilStart = game.startDate - now;
  return timeUntilStart > 0 && timeUntilStart <= minutesThreshold * 60 * 1000;
};

/**
 * Check if game is ending soon
 */
export const isGameEndingSoon = (
  game: LotteryGame,
  minutesThreshold: number = 30
): boolean => {
  const now = Date.now();
  const timeUntilEnd = game.endDate - now;
  return timeUntilEnd > 0 && timeUntilEnd <= minutesThreshold * 60 * 1000;
};

/**
 * Get game status text
 */
export const getGameStatusText = (game: LotteryGame): string => {
  const now = Date.now();

  if (!game.isActive) return 'Inactive';
  if (now < game.startDate) return 'Starting Soon';
  if (now > game.endDate) return 'Ended';
  return 'Active';
};

/**
 * Get game status color
 */
export const getGameStatusColor = (game: LotteryGame): string => {
  const now = Date.now();

  if (!game.isActive) return 'text-gray-500';
  if (now < game.startDate) return 'text-yellow-500';
  if (now > game.endDate) return 'text-red-500';
  return 'text-green-500';
};

/**
 * Generate ticket number
 */
export const generateTicketNumber = (): string => {
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `T${timestamp}${random}`;
};

/**
 * Generate QR code data for ticket
 */
export const generateQRCodeData = (ticket: Ticket): string => {
  return JSON.stringify({
    id: ticket.id,
    ticketNumber: ticket.ticketNumber,
    gameId: ticket.gameId,
    gameTitle: ticket.gameTitle,
    price: ticket.price,
    currency: ticket.currency,
    purchaseDate: ticket.purchaseDate,
    status: ticket.status,
  });
};

/**
 * Calculate discount percentage
 */
export const calculateDiscountPercentage = (
  originalPrice: number,
  discountedPrice: number
): number => {
  if (originalPrice <= 0) return 0;
  return Math.round(((originalPrice - discountedPrice) / originalPrice) * 100);
};

/**
 * Calculate total price with tax
 */
export const calculateTotalPrice = (
  price: number,
  taxRate: number = 0
): number => {
  return price + price * taxRate;
};

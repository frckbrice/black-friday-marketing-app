import { APP_URL } from '@/lib/constants';
import { db } from '@/lib/firebase/config';
import { withRetry } from '@/lib/utils/firestore-retry';
import { logger } from '@/lib/utils/logger';
import { generateTicketQRCodeDataURL } from '@/lib/utils/server-qr-utils';
import { LotteryGame, LotteryTicket, Product, User } from '@/types';
import {
  addDoc,
  collection,
  doc,
  FieldValue,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';

// Use TypeScript utilities to create focused types from base LotteryTicket
type TicketCreationData = {
  paymentId: string;
  gameId?: string;
  productId?: string;
  paymentType?: 'GAME' | 'PRODUCT';
  userId: string;
  nokashTransactionId: string;
  amount: number;
  currency: string;
  phoneNumber: string;
};

// Create a type for ticket creation that extends LotteryTicket with additional fields needed for creation
type TicketCreationPayload = Omit<
  LotteryTicket,
  | 'id'
  | 'ticketNumber'
  | 'alternativeNumbers'
  | 'purchaseDate'
  | 'createdAt'
  | 'updatedAt'
> & {
  paymentId: string;
  nokashTransactionId: string;
  phoneNumber: string;
  purchaseDate: FieldValue;
  createdAt: FieldValue;
  updatedAt: FieldValue;
};

// Type for notification data with proper types
type TicketNotificationData = Pick<
  LotteryTicket,
  'id' | 'ticketNumber' | 'price' | 'currency' | 'status' | 'isWinner'
> & {
  purchaseDate: number;
  paymentId: string;
  nokashTransactionId: string;
  phoneNumber: string;
};

/**
 * Safely create a ticket ensuring no duplicates
 * This function is idempotent - calling it multiple times with the same payment won't create duplicates
 */
export async function createTicketSafely(
  ticketData: TicketCreationData
): Promise<{
  success: boolean;
  ticketId?: string;
  message: string;
  existing?: boolean;
}> {
  try {
    // First, check if ticket already exists for this payment
    const existingTicketQuery = query(
      collection(db, 'tickets'),
      where('paymentId', '==', ticketData.paymentId)
    );

    const existingTickets = await withRetry(() => getDocs(existingTicketQuery));

    if (!existingTickets.empty) {
      const existingTicket = existingTickets.docs[0];
      logger.log('Ticket already exists for payment:', {
        paymentId: ticketData.paymentId,
        ticketId: existingTicket.id,
        ticketNumber: existingTicket.data().ticketNumber,
      });

      return {
        success: true,
        ticketId: existingTicket.id,
        message: 'Ticket already exists for this payment',
        existing: true,
      };
    }

    // Also check by NOKASH transaction ID as additional safety
    if (ticketData.nokashTransactionId) {
      const nokashTicketQuery = query(
        collection(db, 'tickets'),
        where('nokashTransactionId', '==', ticketData.nokashTransactionId)
      );

      const nokashTickets = await withRetry(() => getDocs(nokashTicketQuery));

      if (!nokashTickets.empty) {
        const existingTicket = nokashTickets.docs[0];
        logger.log('Ticket already exists for NOKASH transaction:', {
          nokashTransactionId: ticketData.nokashTransactionId,
          ticketId: existingTicket.id,
          ticketNumber: existingTicket.data().ticketNumber,
        });

        return {
          success: true,
          ticketId: existingTicket.id,
          message: 'Ticket already exists for this NOKASH transaction',
          existing: true,
        };
      }
    }

    // Verify user exists
    const userDoc = await withRetry(() =>
      getDoc(doc(db, 'users', ticketData.userId))
    );
    if (!userDoc.exists()) {
      throw new Error(`User not found: ${ticketData.userId}`);
    }

    // Verify game or product exists
    let itemDoc;
    let itemData;
    let itemId: string;

    if (ticketData.gameId) {
      itemDoc = await withRetry(() =>
        getDoc(doc(db, 'games', ticketData.gameId!))
      );
      itemId = ticketData.gameId;
    } else if (ticketData.productId) {
      itemDoc = await withRetry(() =>
        getDoc(doc(db, 'products', ticketData.productId!))
      );
      itemId = ticketData.productId;
    } else {
      throw new Error('Either gameId or productId must be provided');
    }

    if (!itemDoc.exists()) {
      throw new Error(
        `${ticketData.gameId ? 'Game' : 'Product'} not found: ${itemId}`
      );
    }

    itemData = itemDoc.data();

    // Generate unique ticket number
    const ticketNumber = generateTicketNumber(itemId);

    // Create the ticket using the base LotteryTicket type
    const newTicketData: TicketCreationPayload = {
      gameId: ticketData.gameId || '',
      userId: ticketData.userId,
      vendorId: '', // Will be set based on game/product
      price: ticketData.amount,
      currency: ticketData.currency,
      status: 'valid' as const, // Use correct status from LotteryTicket interface
      isWinner: false,
      purchaseDate: serverTimestamp(),
      paymentId: ticketData.paymentId,
      nokashTransactionId: ticketData.nokashTransactionId,
      phoneNumber: ticketData.phoneNumber,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const ticketRef = await withRetry(() =>
      addDoc(collection(db, 'tickets'), {
        ...newTicketData,
        ticketNumber,
      })
    );

    logger.log('New ticket created successfully:', {
      paymentId: ticketData.paymentId,
      ticketId: ticketRef.id,
      ticketNumber,
      nokashTransactionId: ticketData.nokashTransactionId,
      itemType: ticketData.gameId ? 'game' : 'product',
    });

    // Update real-time game counter if this is a game ticket
    if (ticketData.gameId) {
      updateGameParticipantsCounter(ticketData.gameId).catch(error => {
        logger.error('Failed to update game participants counter:', {
          gameId: ticketData.gameId,
          ticketId: ticketRef.id,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      });

      // Generate discount coupon for game participation
      // Payment success = confirmed game participation = coupon reward
      generateGameCouponForTicket(ticketData.gameId, ticketData.userId).catch(
        error => {
          // Log but don't fail ticket creation if coupon generation fails
          logger.error('Failed to generate coupon for ticket:', {
            gameId: ticketData.gameId,
            ticketId: ticketRef.id,
            userId: ticketData.userId,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        }
      );
    }

    // Send notifications asynchronously (don't block response)
    sendTicketNotifications(
      userDoc.data() as User,
      itemData as LotteryGame | Product,
      {
        id: ticketRef.id,
        ticketNumber,
        price: newTicketData.price,
        currency: newTicketData.currency,
        status: newTicketData.status,
        isWinner: newTicketData.isWinner,
        purchaseDate: Date.now(), // Use current timestamp for notifications
        paymentId: newTicketData.paymentId,
        nokashTransactionId: newTicketData.nokashTransactionId,
        phoneNumber: newTicketData.phoneNumber,
      }
    ).catch(error => {
      logger.error('Notification sending failed:', {
        paymentId: ticketData.paymentId,
        ticketId: ticketRef.id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    });

    return {
      success: true,
      ticketId: ticketRef.id,
      message: 'Ticket created successfully',
      existing: false,
    };
  } catch (error) {
    logger.error('Error creating ticket:', {
      paymentId: ticketData.paymentId,
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
    });

    return {
      success: false,
      message:
        error instanceof Error ? error.message : 'Failed to create ticket',
    };
  }
}

/**
 * Generate unique ticket number
 */
function generateTicketNumber(gameId: string): string {
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  const gamePrefix = gameId.substring(0, 3).toUpperCase();

  return `${gamePrefix}-${timestamp}-${random}`;
}

/**
 * Send ticket notifications (email and SMS)
 */
async function sendTicketNotifications(
  userData: User,
  gameData: LotteryGame | Product,
  ticketData: TicketNotificationData
): Promise<void> {
  const notifications = [];

  // Send email if user has email
  if (userData.email) {
    notifications.push(sendTicketEmail(userData, gameData, ticketData));
  }

  // Send SMS
  if (ticketData.phoneNumber) {
    notifications.push(
      sendTicketSMS(
        ticketData.phoneNumber,
        ticketData.ticketNumber,
        'title' in gameData ? gameData.title : gameData.name
      )
    );
  }

  if (notifications.length > 0) {
    await Promise.allSettled(notifications);
  }
}

/**
 * Send ticket via email
 */
async function sendTicketEmail(
  userData: User,
  gameData: LotteryGame | Product,
  ticketData: TicketNotificationData
) {
  try {
    const emailData = {
      type: 'ticket',
      to: userData.email,
      subject: `Your Lottery Ticket - ${ticketData.ticketNumber}`,
      data: {
        userName:
          `${userData.firstName || ''} ${userData.lastName || ''}`.trim(),
        ticketNumber: ticketData.ticketNumber,
        gameTitle: 'title' in gameData ? gameData.title : gameData.name,
        price: ticketData.price,
        currency: ticketData.currency,
        purchaseDate: new Date().toLocaleDateString(),
        drawDate:
          'drawDate' in gameData && gameData.drawDate
            ? new Date(
                typeof gameData.drawDate === 'number'
                  ? gameData.drawDate
                  : (gameData.drawDate as { seconds: number }).seconds * 1000
              ).toLocaleDateString()
            : 'TBD',
        qrCode: await generateTicketQRCodeDataURL(ticketData.id),
      },
    };

    const response = await fetch(`${APP_URL}/api/email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(emailData),
    });

    if (!response.ok) {
      throw new Error(`Email API error: ${response.status}`);
    }

    logger.log('Ticket email sent successfully:', {
      ticketNumber: ticketData.ticketNumber,
      email: userData.email,
    });
  } catch (error) {
    logger.error('Error sending ticket email:', error);
    throw error;
  }
}

/**
 * Send ticket via SMS
 */
async function sendTicketSMS(
  phoneNumber: string,
  ticketNumber: string,
  gameTitle: string
) {
  try {
    const smsData = {
      phoneNumber,
      message: `Your game ticket for "${gameTitle}" has been confirmed. Ticket: ${ticketNumber}. Good luck!`,
      ticketId: ticketNumber,
    };

    const response = await fetch(`${APP_URL}/api/notifications/send-sms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(smsData),
    });

    if (!response.ok) {
      throw new Error(`SMS API error: ${response.status}`);
    }

    logger.log('Ticket SMS sent successfully:', {
      ticketNumber,
      phone: phoneNumber.substring(0, 6) + '***',
    });
  } catch (error) {
    logger.error('Error sending ticket SMS:', error);
    throw error;
  }
}

/**
 * Generate discount coupon for game ticket
 * Payment success = confirmed game participation = coupon reward
 */
async function generateGameCouponForTicket(
  gameId: string,
  userId: string
): Promise<void> {
  try {
    // Get game data to extract shop info
    const gameDoc = await withRetry(() => getDoc(doc(db, 'games', gameId)));

    if (!gameDoc.exists()) {
      logger.warn('Game not found for coupon generation:', { gameId });
      return;
    }

    const gameData = gameDoc.data() as LotteryGame;
    const shopId = gameData?.shop?.id || gameData?.createdBy || 'default-shop';
    const shopName = gameData?.shop?.name || 'Game Shop';
    const gameTitle = gameData?.title || 'Game';

    // Import coupon service
    const { discountCouponService } = await import(
      '@/lib/services/discountCouponService'
    );

    // Generate coupon for game participation (payment = participation confirmed)
    await discountCouponService.generateGameCoupon(
      userId,
      gameId,
      shopId,
      shopName,
      gameTitle
    );

    logger.log('Coupon generated for game participation (payment confirmed):', {
      gameId,
      userId,
      shopId,
      shopName,
    });
  } catch (error) {
    logger.error('Error generating coupon for ticket:', {
      gameId,
      userId,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    // Don't throw - coupon generation failure shouldn't break ticket creation
  }
}

/**
 * Update the real-time game participants counter
 */
async function updateGameParticipantsCounter(gameId: string): Promise<void> {
  try {
    // Import real-time service
    const { realtimeService } = await import('@/lib/services/realtimeService');

    // Get current counter
    const currentCounter = await realtimeService.getGameCounter(gameId);

    // Increment participants count
    const newParticipants = (currentCounter?.participants || 0) + 1;

    // Update the counter with new participants count
    await realtimeService.updateGameCounter(gameId, {
      participants: newParticipants,
      lastUpdate: Date.now(),
    });

    logger.log('Game participants counter updated:', {
      gameId,
      newParticipants,
      previousCount: currentCounter?.participants || 0,
    });
  } catch (error) {
    logger.error('Error updating game participants counter:', {
      gameId,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    throw error;
  }
}

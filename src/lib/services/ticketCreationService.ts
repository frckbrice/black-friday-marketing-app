import { db } from '@/lib/firebase/config';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { withRetry } from '@/lib/utils/firestore-retry';

interface TicketCreationData {
  paymentId: string;
  gameId?: string;
  productId?: string;
  paymentType?: 'GAME' | 'PRODUCT';
  userId: string;
  nokashTransactionId: string;
  amount: number;
  currency: string;
  phoneNumber: string;
}

interface TicketData {
  id: string;
  ticketNumber: string;
  gameId: string;
  userId: string;
  paymentId: string;
  nokashTransactionId: string;
  price: number;
  currency: string;
  status: string;
  isWinner: boolean;
  purchaseDate: any;
  phoneNumber: string;
  createdAt: any;
  updatedAt: any;
}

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
      console.log('Ticket already exists for payment:', {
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
        console.log('Ticket already exists for NOKASH transaction:', {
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

    // Create the ticket
    const newTicketData: Omit<TicketData, 'id'> = {
      ticketNumber,
      gameId: ticketData.gameId || '',
      userId: ticketData.userId,
      paymentId: ticketData.paymentId,
      nokashTransactionId: ticketData.nokashTransactionId,
      price: ticketData.amount,
      currency: ticketData.currency,
      status: 'ACTIVE',
      isWinner: false,
      purchaseDate: serverTimestamp(),
      phoneNumber: ticketData.phoneNumber,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const ticketRef = await withRetry(() =>
      addDoc(collection(db, 'tickets'), newTicketData)
    );

    console.log('New ticket created successfully:', {
      paymentId: ticketData.paymentId,
      ticketId: ticketRef.id,
      ticketNumber,
      nokashTransactionId: ticketData.nokashTransactionId,
      itemType: ticketData.gameId ? 'game' : 'product',
    });

    // Send notifications asynchronously (don't block response)
    sendTicketNotifications(userDoc.data(), itemData, {
      ...newTicketData,
      id: ticketRef.id,
    }).catch(error => {
      console.error('Notification sending failed:', {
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
    console.error('Error creating ticket:', {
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
  userData: any,
  gameData: any,
  ticketData: TicketData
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
        gameData.title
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
  userData: any,
  gameData: any,
  ticketData: TicketData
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
        gameTitle: gameData.title,
        price: ticketData.price,
        currency: ticketData.currency,
        purchaseDate: new Date().toLocaleDateString(),
        drawDate: gameData.drawDate
          ? new Date(gameData.drawDate.seconds * 1000).toLocaleDateString()
          : 'TBD',
        qrCode: `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(ticketData.ticketNumber)}`,
      },
    };

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/email`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(emailData),
      }
    );

    if (!response.ok) {
      throw new Error(`Email API error: ${response.status}`);
    }

    console.log('Ticket email sent successfully:', {
      ticketNumber: ticketData.ticketNumber,
      email: userData.email,
    });
  } catch (error) {
    console.error('Error sending ticket email:', error);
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
      message: `Your lottery ticket for "${gameTitle}" has been confirmed. Ticket: ${ticketNumber}. Good luck!`,
      ticketId: ticketNumber,
    };

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/notifications/send-sms`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(smsData),
      }
    );

    if (!response.ok) {
      throw new Error(`SMS API error: ${response.status}`);
    }

    console.log('Ticket SMS sent successfully:', {
      ticketNumber,
      phone: phoneNumber.substring(0, 6) + '***',
    });
  } catch (error) {
    console.error('Error sending ticket SMS:', error);
    throw error;
  }
}

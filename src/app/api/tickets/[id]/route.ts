import { NextRequest, NextResponse } from 'next/server';
import { adminFirestore } from '@/lib/firebase/admin';
import { requireAuth } from '@/lib/utils/auth-helpers';
import { LotteryTicket } from '@/types';
import { logSecurityEvent } from '@/lib/security/middleware';
import { FieldValue } from 'firebase-admin/firestore';
import { apiLogger } from '@/lib/utils/logger';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const startTime = Date.now();
  const clientIP = request.headers.get('x-forwarded-for') || 'unknown';

  try {
    // Verify authentication
    const user = await requireAuth(request);
    const { id: ticketId } = await params;

    // Fetch ticket from Firestore
    const ticketDoc = await adminFirestore
      .collection('tickets')
      .doc(ticketId)
      .get();

    if (!ticketDoc.exists) {
      return NextResponse.json(
        {
          error: 'Ticket not found',
        },
        { status: 404 }
      );
    }

    const ticket = { id: ticketDoc.id, ...ticketDoc.data() } as LotteryTicket;

    // Check if user has permission to view this ticket
    const canView =
      ticket.userId === user.id || // Owner
      user.role === 'ADMIN' || // Admin
      (user.role === 'VENDOR' && ticket.vendorId === user.id); // Vendor who issued the ticket

    if (!canView) {
      return NextResponse.json(
        {
          error: 'Unauthorized to view this ticket',
        },
        { status: 403 }
      );
    }

    // Fetch additional ticket details
    let gameDetails = null;
    let vendorDetails = null;

    try {
      // Get game details
      const gameDoc = await adminFirestore
        .collection('games')
        .doc(ticket.gameId)
        .get();
      if (gameDoc.exists) {
        gameDetails = {
          id: gameDoc.id,
          title: gameDoc.data()?.title,
          description: gameDoc.data()?.description,
          ticketPrice: gameDoc.data()?.ticketPrice,
          currency: gameDoc.data()?.currency,
        };
      }

      // Get vendor details
      const vendorDoc = await adminFirestore
        .collection('users')
        .doc(ticket.vendorId)
        .get();
      if (vendorDoc.exists) {
        vendorDetails = {
          id: vendorDoc.id,
          firstName: vendorDoc.data()?.firstName,
          lastName: vendorDoc.data()?.lastName,
          companyName: vendorDoc.data()?.companyName,
        };
      }
    } catch (error) {
      apiLogger.warn('Error fetching additional ticket details:', error);
    }

    // Fetch scan history if user is admin or vendor
    let scanHistory = null;
    if (
      user.role === 'ADMIN' ||
      (user.role === 'VENDOR' && ticket.vendorId === user.id)
    ) {
      try {
        const scanEvents = await adminFirestore
          .collection('scanEvents')
          .where('ticketId', '==', ticketId)
          .orderBy('createdAt', 'desc')
          .limit(10)
          .get();

        scanHistory = scanEvents.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        }));
      } catch (error) {
        apiLogger.warn('Error fetching scan history:', error);
      }
    }

    // Log successful ticket access
    logSecurityEvent('ticket_accessed', {
      ticketId,
      userId: user.id,
      userRole: user.role,
      clientIP,
      processingTime: Date.now() - startTime,
    });

    const response = NextResponse.json({
      ticket,
      gameDetails,
      vendorDetails,
      scanHistory,
    });

    // Add security headers
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('X-Frame-Options', 'DENY');
    response.headers.set(
      'Cache-Control',
      'no-cache, no-store, must-revalidate'
    );

    return response;
  } catch (error) {
    logSecurityEvent(
      'ticket_access_error',
      {
        ticketId: (await params).id,
        error: String(error),
        clientIP,
        processingTime: Date.now() - startTime,
      },
      'error'
    );

    apiLogger.error('Error fetching ticket details:', error);

    if (
      error instanceof Error &&
      error.message.includes('Authentication required')
    ) {
      return NextResponse.json(
        {
          error: 'Authentication required',
        },
        { status: 401 }
      );
    }

    return NextResponse.json(
      {
        error: 'Internal server error',
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const startTime = Date.now();
  const clientIP = request.headers.get('x-forwarded-for') || 'unknown';

  try {
    // Verify authentication
    const user = await requireAuth(request);
    const { id: ticketId } = await params;

    // Fetch ticket from Firestore
    const ticketRef = adminFirestore.collection('tickets').doc(ticketId);
    const ticketDoc = await ticketRef.get();

    if (!ticketDoc.exists) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    const ticket = { id: ticketDoc.id, ...ticketDoc.data() } as LotteryTicket;

    // Check permissions - only ticket owner can delete their own tickets
    if (ticket.userId !== user.id && user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized to delete this ticket' },
        { status: 403 }
      );
    }

    // Business rules for ticket deletion
    // Prevent deletion of winning tickets that have been claimed
    if (ticket.isWinner && ticket.claimedAt) {
      return NextResponse.json(
        {
          error: 'Cannot delete claimed winning ticket',
          code: 'CLAIMED_WINNER_TICKET',
        },
        { status: 400 }
      );
    }

    // Check if ticket is from an active/ongoing game
    if (ticket.gameId) {
      try {
        const gameDoc = await adminFirestore
          .collection('games')
          .doc(ticket.gameId)
          .get();

        if (gameDoc.exists) {
          const gameData = gameDoc.data();
          const now = Date.now();

          // Prevent deletion if game is completed or drawn
          if (
            gameData?.status === 'completed' ||
            gameData?.status === 'drawn'
          ) {
            return NextResponse.json(
              {
                error: 'Cannot delete ticket from completed game',
                code: 'COMPLETED_GAME_PROTECTION',
              },
              { status: 400 }
            );
          }

          // Prevent deletion if game is still active and close to end time
          if (gameData?.endTime && gameData.endTime > now) {
            const timeUntilEnd = gameData.endTime - now;
            const oneHour = 60 * 60 * 1000; // 1 hour in milliseconds

            if (timeUntilEnd < oneHour) {
              return NextResponse.json(
                {
                  error:
                    'Cannot delete ticket from active game within 1 hour of end time',
                  code: 'ACTIVE_GAME_PROTECTION',
                },
                { status: 400 }
              );
            }
          }
        }
      } catch (error) {
        apiLogger.warn(
          'Error checking game status for ticket deletion:',
          error
        );
      }
    }

    // Soft delete approach - mark as deleted instead of actually deleting
    // This maintains audit trail and prevents data loss
    await ticketRef.update({
      isDeleted: true,
      deletedAt: FieldValue.serverTimestamp(),
      deletedBy: user.id,
      originalStatus: ticket.status,
      status: 'deleted',
    });

    // Log the deletion event
    logSecurityEvent('ticket_deleted', {
      ticketId,
      userId: user.id,
      userRole: user.role,
      clientIP,
      processingTime: Date.now() - startTime,
      originalStatus: ticket.status,
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Ticket deleted successfully',
        ticketId,
      },
      { status: 200 }
    );
  } catch (error) {
    logSecurityEvent(
      'ticket_deletion_error',
      {
        ticketId: (await params).id,
        error: String(error),
        clientIP,
        processingTime: Date.now() - startTime,
      },
      'error'
    );

    apiLogger.error('Ticket deletion error:', error);

    if (
      error instanceof Error &&
      error.message.includes('Authentication required')
    ) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    return NextResponse.json(
      {
        error: 'Failed to delete ticket',
        details:
          process.env.NODE_ENV === 'development' ? String(error) : undefined,
      },
      { status: 500 }
    );
  }
}

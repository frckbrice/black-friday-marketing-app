import { adminFirestore } from '@/lib/firebase/admin';
import { logSecurityEvent } from '@/lib/security/middleware';
import { requireAuth } from '@/lib/utils/auth-helpers';
import { formatCurrency } from '@/lib/utils/currency';
import { LotteryTicket } from '@/types';
import jsPDF from 'jspdf';
import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';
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

    // Get ticket from Firestore
    const ticketDoc = await adminFirestore
      .collection('tickets')
      .doc(ticketId)
      .get();

    if (!ticketDoc.exists) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    const ticket = { id: ticketDoc.id, ...ticketDoc.data() } as LotteryTicket;

    // Check if user has permission to download this ticket
    const canDownload =
      ticket.userId === user.id || // Owner
      user.role === 'ADMIN'; // Admin

    if (!canDownload) {
      return NextResponse.json(
        { error: 'Unauthorized to download this ticket' },
        { status: 403 }
      );
    }

    // Get game information if available
    let gameData = null;
    if (ticket.gameId) {
      try {
        const gameDoc = await adminFirestore
          .collection('games')
          .doc(ticket.gameId)
          .get();
        if (gameDoc.exists) {
          gameData = gameDoc.data();
        }
      } catch (error) {
        apiLogger.warn('Error fetching game data for ticket download:', error);
      }
    }

    // Generate QR code for ticket verification
    const qrCodeData = JSON.stringify({
      ticketId: ticketId,
      ticketNumber: ticket.ticketNumber,
      gameId: ticket.gameId,
      userId: ticket.userId,
      purchaseDate: ticket.purchaseDate,
      isWinner: ticket.isWinner || false,
    });

    const qrCodeDataUrl = await QRCode.toDataURL(qrCodeData, {
      width: 128,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
    });

    // Create PDF
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    // Header with gradient background
    pdf.setFillColor(255, 87, 34); // Orange color
    pdf.rect(0, 0, pageWidth, 40, 'F');

    // Title
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(24);
    pdf.setFont('helvetica', 'bold');
    pdf.text('LOTTERY TICKET', pageWidth / 2, 25, { align: 'center' });

    // Ticket number (prominent display)
    pdf.setTextColor(0, 0, 0);
    pdf.setFontSize(20);
    pdf.setFont('courier', 'bold');
    pdf.text(`Ticket #: ${ticket.ticketNumber}`, pageWidth / 2, 55, {
      align: 'center',
    });

    // Winner badge if applicable
    if (ticket.isWinner) {
      pdf.setFillColor(76, 175, 80); // Green color
      pdf.roundedRect(pageWidth / 2 - 25, 60, 50, 15, 5, 5, 'F');
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'bold');
      pdf.text('WINNER!', pageWidth / 2, 70, { align: 'center' });
    }

    // Ticket details section
    pdf.setTextColor(0, 0, 0);
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'normal');

    let yPosition = ticket.isWinner ? 90 : 75;
    const leftMargin = 20;
    const rightMargin = pageWidth - 20;

    // Game information
    if (gameData) {
      pdf.setFont('helvetica', 'bold');
      pdf.text('Game:', leftMargin, yPosition);
      pdf.setFont('helvetica', 'normal');
      pdf.text(gameData.title || 'Unknown Game', leftMargin + 30, yPosition);
      yPosition += 10;
    }

    // Purchase date
    pdf.setFont('helvetica', 'bold');
    pdf.text('Purchase Date:', leftMargin, yPosition);
    pdf.setFont('helvetica', 'normal');
    const purchaseDate = new Date(ticket.purchaseDate).toLocaleDateString(
      'en-US',
      {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }
    );
    pdf.text(purchaseDate, leftMargin + 40, yPosition);
    yPosition += 10;

    // Price
    pdf.setFont('helvetica', 'bold');
    pdf.text('Price:', leftMargin, yPosition);
    pdf.setFont('helvetica', 'normal');
    const price = formatCurrency(ticket.price || 0, ticket.currency || 'USD');
    pdf.text(price, leftMargin + 25, yPosition);
    yPosition += 10;

    // Status
    pdf.setFont('helvetica', 'bold');
    pdf.text('Status:', leftMargin, yPosition);
    pdf.setFont('helvetica', 'normal');
    pdf.text(ticket.status || 'Active', leftMargin + 25, yPosition);
    yPosition += 10;

    // Prize amount if winner
    if (ticket.isWinner && ticket.prizeAmount) {
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(76, 175, 80); // Green
      pdf.text('Prize Amount:', leftMargin, yPosition);
      const prizeAmount = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: ticket.currency || 'USD',
      }).format(ticket.prizeAmount);
      pdf.text(prizeAmount, leftMargin + 40, yPosition);
      pdf.setTextColor(0, 0, 0);
      yPosition += 15;
    }

    // Alternative numbers if available
    if (ticket.alternativeNumbers) {
      yPosition += 5;
      pdf.setFont('helvetica', 'bold');
      pdf.text('Alternative Numbers:', leftMargin, yPosition);
      yPosition += 8;

      if (ticket.alternativeNumbers.readable) {
        pdf.setFont('helvetica', 'normal');
        pdf.text(
          `Readable: ${ticket.alternativeNumbers.readable}`,
          leftMargin + 5,
          yPosition
        );
        yPosition += 8;
      }

      if (ticket.alternativeNumbers.simple) {
        pdf.setFont('helvetica', 'normal');
        pdf.text(
          `Simple: ${ticket.alternativeNumbers.simple}`,
          leftMargin + 5,
          yPosition
        );
        yPosition += 8;
      }
    }

    // QR Code
    const qrSize = 60;
    const qrX = pageWidth - qrSize - 20;
    const qrY = 80;

    pdf.addImage(qrCodeDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'normal');
    pdf.text('Scan to verify', qrX + qrSize / 2, qrY + qrSize + 8, {
      align: 'center',
    });

    // Footer
    pdf.setDrawColor(200, 200, 200);
    pdf.line(20, pageHeight - 40, pageWidth - 20, pageHeight - 40);
    pdf.setFontSize(10);
    pdf.setTextColor(100, 100, 100);
    pdf.text(
      'This ticket is digitally generated and verified.',
      pageWidth / 2,
      pageHeight - 30,
      { align: 'center' }
    );
    pdf.text(
      `Generated on: ${new Date().toLocaleDateString()}`,
      pageWidth / 2,
      pageHeight - 20,
      { align: 'center' }
    );
    pdf.text(
      'Keep this ticket safe for verification purposes.',
      pageWidth / 2,
      pageHeight - 10,
      { align: 'center' }
    );

    // Generate PDF buffer
    const pdfBuffer = pdf.output('arraybuffer');

    // Log successful download
    logSecurityEvent('ticket_downloaded', {
      ticketId,
      userId: user.id,
      userRole: user.role,
      clientIP,
      processingTime: Date.now() - startTime,
    });

    // Return PDF as downloadable file
    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="ticket-${ticket.ticketNumber}.pdf"`,
        'Content-Length': pdfBuffer.byteLength.toString(),
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      },
    });
  } catch (error) {
    logSecurityEvent(
      'ticket_download_error',
      {
        ticketId: (await params).id,
        error: String(error),
        clientIP,
        processingTime: Date.now() - startTime,
      },
      'error'
    );

    apiLogger.error('Ticket download error:', error);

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
        error: 'Failed to generate ticket download',
        details:
          process.env.NODE_ENV === 'development' ? String(error) : undefined,
      },
      { status: 500 }
    );
  }
}

'use client';

import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { logger } from '@/lib/utils/logger';
import { generateQRCodeData } from '@/lib/utils/qr-utils';
import { LotteryTicket } from '@/types';
import {
  AlertCircle,
  CheckCircle,
  Download,
  QrCode,
  Share2,
} from 'lucide-react';
import QRCode from 'qrcode';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

interface TicketQRDisplayProps {
  ticket: LotteryTicket;
  showActions?: boolean;
}

export const TicketQRDisplay: React.FC<TicketQRDisplayProps> = ({
  ticket,
  showActions = true,
}) => {
  const { t } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Generate QR code with real data
  const generateQRCode = async () => {
    if (!canvasRef.current) return;

    setIsGenerating(true);
    setError(null);

    try {
      // Generate secure QR code data containing real ticket information
      const qrData = generateQRCodeData(ticket.id);

      // Generate real QR code using the qrcode library
      await QRCode.toCanvas(canvasRef.current, qrData, {
        width: 200,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
        errorCorrectionLevel: 'M', // Medium error correction for better scanning
      });

      // Also generate data URL for sharing/downloading
      const dataUrl = await QRCode.toDataURL(qrData, {
        width: 200,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
        errorCorrectionLevel: 'M',
      });

      setQrCodeUrl(dataUrl);
      setIsGenerating(false);
      toast.success(
        t('tickets.qrGenerated') || 'QR code generated successfully'
      );
    } catch (error) {
      logger.error('QR code generation failed:', error);
      setError(t('tickets.qrGenerationError') || 'Failed to generate QR code');
      setIsGenerating(false);
    }
  };

  // Download QR code as image
  const downloadQRCode = () => {
    if (!qrCodeUrl && !canvasRef.current) return;

    const dataUrl = qrCodeUrl || canvasRef.current?.toDataURL();
    if (!dataUrl) return;

    const link = document.createElement('a');
    link.download = `ticket-${ticket.ticketNumber}-qr-${Date.now()}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success(
      t('tickets.qrDownloaded') || 'QR code downloaded successfully'
    );
  };

  // Share QR code
  const shareQRCode = async () => {
    if (!qrCodeUrl && !canvasRef.current) return;

    try {
      if (qrCodeUrl) {
        // Convert data URL to blob for sharing
        const response = await fetch(qrCodeUrl);
        const blob = await response.blob();

        const file = new File([blob], `ticket-${ticket.ticketNumber}-qr.png`, {
          type: 'image/png',
        });

        if (navigator.share && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: t('tickets.shareTicket'),
            text: t('tickets.ticketNumber', { number: ticket.ticketNumber }),
            files: [file],
          });
        } else {
          // Fallback: copy QR data to clipboard
          const qrData = generateQRCodeData(ticket.id);
          await navigator.clipboard.writeText(qrData);
          toast.success(
            t('tickets.qrDataCopied') || 'QR code data copied to clipboard'
          );
        }
      } else if (canvasRef.current) {
        // Legacy canvas approach
        canvasRef.current.toBlob(async blob => {
          if (!blob) return;

          const file = new File(
            [blob],
            `ticket-${ticket.ticketNumber}-qr.png`,
            {
              type: 'image/png',
            }
          );

          if (navigator.share && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: t('tickets.shareTicket'),
              text: t('tickets.ticketNumber', { number: ticket.ticketNumber }),
              files: [file],
            });
          } else {
            // Fallback: copy QR data to clipboard
            const qrData = generateQRCodeData(ticket.id);
            await navigator.clipboard.writeText(qrData);
            toast.success(
              t('tickets.qrDataCopied') || 'QR code data copied to clipboard'
            );
          }
        });
      }
    } catch (error) {
      logger.error('Share failed:', error);
      toast.error(t('tickets.shareError') || 'Failed to share QR code');
    }
  };

  // Print ticket with QR code
  const printTicket = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const qrDataUrl = qrCodeUrl || canvasRef.current?.toDataURL();
    if (!qrDataUrl) {
      toast.error(t('tickets.qrNotReady') || 'QR code not ready for printing');
      printWindow.close();
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${t('tickets.ticketTitle')} - ${ticket.ticketNumber}</title>
          <style>
            body { 
              font-family: Arial, sans-serif; 
              text-align: center; 
              padding: 20px;
              max-width: 400px;
              margin: 0 auto;
            }
            .ticket-header {
              border-bottom: 2px solid #FF5722;
              padding-bottom: 10px;
              margin-bottom: 20px;
            }
            .qr-container {
              margin: 20px 0;
            }
            .ticket-info {
              text-align: left;
              margin: 20px 0;
              padding: 15px;
              border: 1px solid #ddd;
              border-radius: 5px;
            }
            .ticket-number {
              font-size: 24px;
              font-weight: bold;
              color: #FF5722;
            }
            @media print {
              body { padding: 0; }
            }
          </style>
        </head>
        <body>
          <div class="ticket-header">
            <h1>🎫 ${t('tickets.ticketTitle')}</h1>
            <div class="ticket-number">#${ticket.ticketNumber}</div>
          </div>
          
          <div class="qr-container">
            <img src="${qrDataUrl}" alt="QR Code" style="width: 200px; height: 200px;" />
            <p><strong>${t('tickets.scanToValidate')}</strong></p>
          </div>
          
          <div class="ticket-info">
            <p><strong>${t('tickets.gameId')}:</strong> ${ticket.gameId}</p>
            <p><strong>${t('tickets.purchaseDate')}:</strong> ${new Date(ticket.purchaseDate).toLocaleDateString()}</p>
            <p><strong>${t('tickets.price')}:</strong> ${ticket.currency} ${ticket.price}</p>
            <p><strong>${t('tickets.status')}:</strong> ${t(`tickets.status.${ticket.status}`)}</p>
            ${ticket.expiresAt ? `<p><strong>${t('tickets.expiresAt')}:</strong> ${new Date(ticket.expiresAt).toLocaleDateString()}</p>` : ''}
          </div>
          
          <div style="margin-top: 30px; font-size: 12px; color: #666;">
            <p>${t('tickets.authenticityNote')}</p>
            <p>${t('tickets.supportContact')}: support@blackfriday.com</p>
          </div>
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.onload = () => {
      printWindow.print();
      printWindow.close();
      toast.success(
        t('tickets.ticketPrinted') || 'Ticket sent to printer successfully'
      );
    };
  };

  useEffect(() => {
    generateQRCode();
  }, [ticket.id]);

  return (
    <Card className='w-full max-w-sm mx-auto'>
      <CardHeader>
        <CardTitle className='flex items-center space-x-2'>
          <QrCode className='w-5 h-5' />
          <span>{t('tickets.qrCode')}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className='text-center space-y-4'>
        {/* QR Code Display */}
        <div className='flex justify-center relative'>
          {isGenerating && (
            <div className='absolute inset-0 flex items-center justify-center bg-white bg-opacity-80 rounded-lg z-10'>
              <div className='flex items-center space-x-2'>
                <div className='animate-spin rounded-full h-6 w-6 border-b-2 border-orange-500'></div>
                <span className='text-sm text-gray-600'>
                  {t('tickets.generatingQR') || 'Generating QR code...'}
                </span>
              </div>
            </div>
          )}

          {error && (
            <div className='absolute inset-0 flex items-center justify-center bg-red-50 bg-opacity-90 rounded-lg z-10'>
              <div className='flex flex-col items-center space-y-2 text-center p-4'>
                <AlertCircle className='w-8 h-8 text-red-500' />
                <span className='text-sm text-red-600'>{error}</span>
                <Button
                  onClick={generateQRCode}
                  size='sm'
                  variant='outline'
                  className='text-xs'
                >
                  {t('common.retry') || 'Retry'}
                </Button>
              </div>
            </div>
          )}

          {!isGenerating && !error && qrCodeUrl && (
            <div className='absolute top-2 right-2 z-20'>
              <CheckCircle className='w-5 h-5 text-green-500' />
            </div>
          )}

          <canvas
            ref={canvasRef}
            className='border rounded-lg shadow-sm transition-opacity duration-200'
            style={{
              maxWidth: '200px',
              maxHeight: '200px',
              opacity: isGenerating || error ? 0.3 : 1,
            }}
          />
        </div>

        {/* Ticket Information */}
        <div className='text-left space-y-2 bg-gray-50 dark:bg-gray-800 p-4 rounded-lg'>
          <div className='flex justify-between'>
            <span className='font-medium'>{t('tickets.ticketNumber')}:</span>
            <span className='text-orange-600 dark:text-orange-400 font-mono'>
              #{ticket.ticketNumber}
            </span>
          </div>
          <div className='flex justify-between'>
            <span className='font-medium'>{t('tickets.status')}:</span>
            <span
              className={`capitalize ${
                ticket.status === 'valid'
                  ? 'text-green-600'
                  : ticket.status === 'used'
                    ? 'text-gray-600'
                    : ticket.status === 'expired'
                      ? 'text-red-600'
                      : 'text-yellow-600'
              }`}
            >
              {t(`tickets.status.${ticket.status}`)}
            </span>
          </div>
          <div className='flex justify-between'>
            <span className='font-medium'>{t('tickets.price')}:</span>
            <span>
              {ticket.currency} {ticket.price}
            </span>
          </div>
          {ticket.expiresAt && (
            <div className='flex justify-between'>
              <span className='font-medium'>{t('tickets.expiresAt')}:</span>
              <span>{new Date(ticket.expiresAt).toLocaleDateString()}</span>
            </div>
          )}
        </div>

        {/* Winner/Coupon Information */}
        {ticket.isWinner && ticket.prizeAmount && (
          <div className='bg-green-50 dark:bg-green-900/20 p-4 rounded-lg'>
            <h4 className='font-bold text-green-800 dark:text-green-200 flex items-center'>
              🏆 {t('tickets.congratulations')}
            </h4>
            <p className='text-green-700 dark:text-green-300'>
              {t('tickets.prizeWon')}: {ticket.currency} {ticket.prizeAmount}
            </p>
          </div>
        )}

        {ticket.coupon && !ticket.coupon.used && (
          <div className='bg-orange-50 dark:bg-orange-900/20 p-4 rounded-lg'>
            <h4 className='font-bold text-orange-800 dark:text-orange-200'>
              🎟️ {t('tickets.consolationPrize')}
            </h4>
            <p className='text-orange-700 dark:text-orange-300'>
              {ticket.coupon.amountOff}% {t('tickets.discount')}
            </p>
            <p className='text-sm text-orange-600 dark:text-orange-400 font-mono'>
              {t('tickets.code')}: {ticket.coupon.code}
            </p>
          </div>
        )}

        {/* Action Buttons */}
        {showActions && (
          <div className='grid grid-cols-2 gap-2'>
            <Button
              onClick={downloadQRCode}
              variant='outline'
              size='sm'
              className='flex items-center space-x-1'
              disabled={isGenerating || !!error || !qrCodeUrl}
            >
              <Download className='w-4 h-4' />
              <span>{t('common.download')}</span>
            </Button>
            <Button
              onClick={shareQRCode}
              variant='outline'
              size='sm'
              className='flex items-center space-x-1'
              disabled={isGenerating || !!error || !qrCodeUrl}
            >
              <Share2 className='w-4 h-4' />
              <span>{t('common.share')}</span>
            </Button>
            <Button
              onClick={printTicket}
              variant='outline'
              size='sm'
              className='col-span-2 flex items-center justify-center space-x-1'
              disabled={isGenerating || !!error || !qrCodeUrl}
            >
              <QrCode className='w-4 h-4' />
              <span>{t('tickets.printTicket')}</span>
            </Button>
          </div>
        )}

        {/* Security Note */}
        <div className='text-xs text-gray-500 dark:text-gray-400 mt-4 p-2 bg-gray-50 dark:bg-gray-800 rounded'>
          <p>{t('tickets.securityNote')}</p>
        </div>
      </CardContent>
    </Card>
  );
};

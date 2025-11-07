import { APP_URL } from '@/lib/constants';
import QRCode from 'qrcode';
import { generateQRCodeData } from './qr-utils';
import { logger } from '@/lib/utils/logger';

/**
 * Server-side QR code generation utilities
 * Used for generating secure QR codes in server environments (API routes, email templates)
 */

export interface QRCodeOptions {
  width?: number;
  margin?: number;
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  type?: 'image/png' | 'image/jpeg' | 'image/webp';
  quality?: number;
}

/**
 * Generate a secure QR code data URL for a ticket
 */
export async function generateTicketQRCodeDataURL(
  ticketId: string,
  options: QRCodeOptions = {}
): Promise<string> {
  const {
    width = 200,
    margin = 2,
    errorCorrectionLevel = 'M',
    type = 'image/png',
    quality = 0.92,
  } = options;

  try {
    // Generate secure QR code data
    const qrData = generateQRCodeData(ticketId);

    // Generate QR code as data URL
    const qrOptions: any = {
      width,
      margin,
      errorCorrectionLevel,
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
    };

    // Add quality only for JPEG/WebP formats
    if (type === 'image/jpeg' || type === 'image/webp') {
      qrOptions.quality = quality;
    }

    const dataURL = await new Promise<string>((resolve, reject) => {
      QRCode.toDataURL(qrData, qrOptions, (error, url) => {
        if (error) reject(error);
        else resolve(url);
      });
    });

    return dataURL;
  } catch (error) {
    logger.error('Failed to generate QR code:', error);
    throw new Error('QR code generation failed');
  }
}

/**
 * Generate a secure QR code buffer for a ticket (for email attachments)
 */
export async function generateTicketQRCodeBuffer(
  ticketId: string,
  options: QRCodeOptions = {}
): Promise<Buffer> {
  const { width = 200, margin = 2, errorCorrectionLevel = 'M' } = options;

  try {
    // Generate secure QR code data
    const qrData = generateQRCodeData(ticketId);

    // Generate QR code as buffer
    const buffer = await QRCode.toBuffer(qrData, {
      width,
      margin,
      errorCorrectionLevel,
      type: 'png',
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
    });

    return buffer;
  } catch (error) {
    logger.error('Failed to generate QR code buffer:', error);
    throw new Error('QR code generation failed');
  }
}

/**
 * Generate QR code with validation URL (for external scanning)
 */
export async function generateTicketValidationQRCode(
  ticketId: string,
  options: QRCodeOptions = {}
): Promise<string> {
  try {
    // Create validation URL with encrypted ticket data
    const qrData = generateQRCodeData(ticketId);
    const validationUrl = `${APP_URL}/validate?data=${encodeURIComponent(qrData)}`;

    // Generate QR code with validation URL
    const dataURL = await QRCode.toDataURL(validationUrl, {
      width: options.width || 200,
      margin: options.margin || 2,
      errorCorrectionLevel: options.errorCorrectionLevel || 'M',
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
    });

    return dataURL;
  } catch (error) {
    logger.error('Failed to generate validation QR code:', error);
    throw new Error('Validation QR code generation failed');
  }
}

/**
 * Generate QR code for print-friendly tickets
 */
export async function generatePrintableTicketQR(
  ticketId: string,
  size: 'small' | 'medium' | 'large' = 'medium'
): Promise<string> {
  const sizeMap = {
    small: 150,
    medium: 200,
    large: 300,
  };

  return generateTicketQRCodeDataURL(ticketId, {
    width: sizeMap[size],
    margin: 3,
    errorCorrectionLevel: 'H', // High error correction for print
  });
}

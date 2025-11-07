import nodemailer from 'nodemailer';
import { APP_URL } from '../constants';
import { generateTicketQRCodeDataURL } from '../utils/server-qr-utils';
import { logger } from '@/lib/utils/logger';

export interface EmailData {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export class EmailService {
  private static instance: EmailService;
  private transporter: nodemailer.Transporter;

  private constructor() {
    // Create reusable transporter object using SMTP transport
    this.transporter = nodemailer.createTransport({
      service: 'gmail', // You can change this to other services like 'outlook', 'yahoo', etc.
      auth: {
        user: process.env.NEXT_PUBLIC_MAIL,
        pass: process.env.NEXT_PUBLIC_PASSWORD,
      },
    });
  }

  public static getInstance(): EmailService {
    if (!EmailService.instance) {
      EmailService.instance = new EmailService();
    }
    return EmailService.instance;
  }

  // Send email notification
  async sendEmail(emailData: EmailData): Promise<boolean> {
    try {
      // Verify transporter configuration
      await this.transporter.verify();

      // Send email
      const info = await this.transporter.sendMail({
        from: `"BlackFriday Marketing App" <${process.env.NEXT_PUBLIC_MAIL}>`,
        to: emailData.to,
        subject: emailData.subject,
        text: emailData.text || emailData.html.replace(/<[^>]*>/g, ''), // Strip HTML for text version
        html: emailData.html,
      });

      // logger.log('Email sent successfully:', info.messageId);
      return true;
    } catch (error) {
      logger.error('Error sending email:', error);
      return false;
    }
  }

  // Send vendor application status email
  async sendVendorApplicationEmail(
    userEmail: string,
    status: 'APPROVED' | 'REJECTED',
    companyName: string,
    rejectionReason?: string
  ): Promise<boolean> {
    let subject: string;
    let html: string;

    if (status === 'APPROVED') {
      subject = '🎉 Vendor Application Approved!';
      html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center; color: white;">
            <h1 style="margin: 0; font-size: 28px;">🎉 Congratulations!</h1>
            <p style="margin: 10px 0 0 0; font-size: 18px;">Your vendor application has been approved!</p>
          </div>
          
          <div style="padding: 30px; background: #f9f9f9;">
            <h2 style="color: #333; margin-bottom: 20px;">Vendor Application Approved</h2>
            <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
              Great news! Your vendor application for <strong>${companyName}</strong> has been approved.
            </p>
            
            <div style="background: #e8f5e8; border-left: 4px solid #4caf50; padding: 15px; margin: 20px 0;">
              <h3 style="color: #2e7d32; margin: 0 0 10px 0;">What's Next?</h3>
              <ul style="color: #2e7d32; margin: 0; padding-left: 20px;">
                <li>Access your vendor dashboard</li>
                <li>Create and manage BlackFriday games</li>
                <li>Track your earnings and analytics</li>
                <li>Manage your business profile</li>
              </ul>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/en/vendor-dashboard" 
                 style="background: #4caf50; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
                Go to Dashboard
              </a>
            </div>
            
            <p style="color: #666; font-size: 14px; text-align: center; margin-top: 30px;">
              If you have any questions, please contact our support team.
            </p>
          </div>
          
          <div style="background: #333; color: white; text-align: center; padding: 20px; font-size: 12px;">
            <p style="margin: 0;">© 2025 BlackFriday App. All rights reserved.</p>
          </div>
        </div>
      `;
    } else {
      subject = 'Vendor Application Update';
      html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%); padding: 20px; text-align: center; color: white;">
            <h1 style="margin: 0; font-size: 28px;">Application Update</h1>
            <p style="margin: 10px 0 0 0; font-size: 18px;">Your vendor application status has been updated</p>
          </div>
          
          <div style="padding: 30px; background: #f9f9f9;">
            <h2 style="color: #333; margin-bottom: 20px;">Vendor Application Status</h2>
            <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
              Your vendor application for <strong>${companyName}</strong> was not approved at this time.
            </p>
            
            ${
              rejectionReason
                ? `
              <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
                <h3 style="color: #856404; margin: 0 0 10px 0;">Reason for Rejection:</h3>
                <p style="color: #856404; margin: 0; line-height: 1.6;">${rejectionReason}</p>
              </div>
            `
                : ''
            }
            
            <div style="background: #e3f2fd; border-left: 4px solid #2196f3; padding: 15px; margin: 20px 0;">
              <h3 style="color: #1976d2; margin: 0 0 10px 0;">Next Steps:</h3>
              <ul style="color: #1976d2; margin: 0; padding-left: 20px;">
                <li>Review the feedback provided</li>
                <li>Address any issues mentioned</li>
                <li>Submit a new application when ready</li>
                <li>Contact support if you need clarification</li>
              </ul>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${APP_URL || 'http://localhost:3000'}/en/vendor-application" 
                 style="background: #2196f3; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
                Submit New Application
              </a>
            </div>
            
            <p style="color: #666; font-size: 14px; text-align: center; margin-top: 30px;">
              We encourage you to apply again once you've addressed the feedback.
            </p>
          </div>
          
          <div style="background: #333; color: white; text-align: center; padding: 20px; font-size: 12px;">
            <p style="margin: 0;">© 2025 BlackFriday App. All rights reserved.</p>
          </div>
        </div>
      `;
    }

    return this.sendEmail({
      to: userEmail,
      subject,
      html,
    });
  }

  // Send BlackFriday ticket email
  async sendTicketEmail(
    userEmail: string,
    userName: string,
    ticketData: {
      ticketNumber: string;
      gameTitle: string;
      price: number;
      currency: string;
      purchaseDate: string;
      drawDate: string;
      qrCode?: string; // Made optional since we'll generate it securely
      ticketId?: string; // Added for secure QR generation
    }
  ): Promise<boolean> {
    // Generate secure QR code
    let secureQRCode = ticketData.qrCode || '';
    if (ticketData.ticketId) {
      try {
        secureQRCode = await generateTicketQRCodeDataURL(ticketData.ticketId, {
          width: 150,
          errorCorrectionLevel: 'M',
        });
      } catch (error) {
        logger.error('Failed to generate secure QR code for email:', error);
        // Fallback to provided QR code or placeholder
        secureQRCode =
          ticketData.qrCode ||
          'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iI2YwZjBmMCIvPjx0ZXh0IHg9IjUwIiB5PSI1MCIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjEyIiBmaWxsPSIjNjY2IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+UVIgQ29kZTwvdGV4dD48L3N2Zz4=';
      }
    }

    const subject = `🎫 Your BlackFriday Ticket - ${ticketData.ticketNumber}`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #FF5722 0%, #FF9800 100%); padding: 30px; text-align: center; color: white;">
          <h1 style="margin: 0; font-size: 32px;">🎫 Your BlackFriday Ticket</h1>
          <p style="margin: 10px 0 0 0; font-size: 18px; opacity: 0.9;">${ticketData.gameTitle}</p>
        </div>
        
        <div style="padding: 30px; background: #f9f9f9;">
          <div style="background: white; padding: 25px; border-radius: 10px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); text-align: center; border: 2px dashed #FF5722;">
            <h2 style="color: #333; margin: 0 0 20px 0;">Ticket Details</h2>
            
            <div style="display: flex; justify-content: space-between; margin: 15px 0; padding: 10px; background: #f5f5f5; border-radius: 5px;">
              <span style="font-weight: bold; color: #666;">Ticket Number:</span>
              <span style="font-family: 'Courier New', monospace; font-weight: bold; color: #FF5722;">${ticketData.ticketNumber}</span>
            </div>
            
            <div style="display: flex; justify-content: space-between; margin: 15px 0; padding: 10px; background: #f5f5f5; border-radius: 5px;">
              <span style="font-weight: bold; color: #666;">Player:</span>
              <span style="font-weight: bold;">${userName}</span>
            </div>
            
            <div style="display: flex; justify-content: space-between; margin: 15px 0; padding: 10px; background: #f5f5f5; border-radius: 5px;">
              <span style="font-weight: bold; color: #666;">Price Paid:</span>
              <span style="font-weight: bold; color: #4CAF50;">${ticketData.price} ${ticketData.currency || 'XAF'}</span>
            </div>
            
            <div style="display: flex; justify-content: space-between; margin: 15px 0; padding: 10px; background: #f5f5f5; border-radius: 5px;">
              <span style="font-weight: bold; color: #666;">Purchase Date:</span>
              <span>${ticketData.purchaseDate}</span>
            </div>
            
            <div style="display: flex; justify-content: space-between; margin: 15px 0; padding: 10px; background: #fff3cd; border-radius: 5px; border: 1px solid #ffc107;">
              <span style="font-weight: bold; color: #856404;">Draw Date:</span>
              <span style="font-weight: bold; color: #856404;">${ticketData.drawDate}</span>
            </div>
            
            <div style="margin: 25px 0; padding: 20px; background: #e8f5e8; border-radius: 10px;">
              <p style="margin: 0 0 10px 0; font-weight: bold; color: #2e7d32;">QR Code for Verification:</p>
              <img src="${secureQRCode}" alt="Secure Ticket QR Code" style="width: 120px; height: 120px; border: 2px solid #4CAF50; border-radius: 5px; background: white; padding: 5px;" />
              <p style="margin: 10px 0 0 0; font-size: 12px; color: #666;">Scan this code to verify your ticket</p>
            </div>
          </div>
          
          <div style="background: #e3f2fd; border-left: 4px solid #2196f3; padding: 20px; margin: 20px 0; border-radius: 5px;">
            <h3 style="color: #1976d2; margin: 0 0 10px 0;">🍀 Good Luck!</h3>
            <ul style="color: #1976d2; margin: 0; padding-left: 20px; line-height: 1.6;">
              <li>Keep this ticket safe until the draw</li>
              <li>Check the results on the draw date</li>
              <li>Winners will be notified automatically</li>
              <li>Use the QR code to verify your ticket anytime</li>
            </ul>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${APP_URL || 'http://localhost:3000'}/en/profile" 
               style="background: #FF5722; color: white; padding: 15px 30px; text-decoration: none; border-radius: 25px; display: inline-block; font-weight: bold; font-size: 16px; margin: 5px;">
              View My Tickets
            </a>
            <a href="${APP_URL || 'http://localhost:3000'}/en/games" 
               style="background: #4CAF50; color: white; padding: 15px 30px; text-decoration: none; border-radius: 25px; display: inline-block; font-weight: bold; font-size: 16px; margin: 5px;">
              Play More Games
            </a>
          </div>
        </div>
        
        <div style="background: #333; color: white; text-align: center; padding: 20px; font-size: 12px;">
          <p style="margin: 0;">© 2025 BlackFriday Marketing App. All rights reserved.</p>
          <p style="margin: 5px 0 0 0;">This is an automated message. Please do not reply to this email.</p>
        </div>
      </div>
    `;

    return this.sendEmail({
      to: userEmail,
      subject,
      html,
    });
  }

  // Send general notification email
  async sendNotificationEmail(
    userEmail: string,
    title: string,
    message: string,
    type: 'success' | 'info' | 'warning' | 'error'
  ): Promise<boolean> {
    const colorMap = {
      success: '#4caf50',
      info: '#2196f3',
      warning: '#ff9800',
      error: '#f44336',
    };

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: ${colorMap[type]}; padding: 20px; text-align: center; color: white;">
          <h1 style="margin: 0; font-size: 28px;">${title}</h1>
        </div>
        
        <div style="padding: 30px; background: #f9f9f9;">
          <div style="background: white; padding: 20px; border-radius: 5px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <p style="color: #333; line-height: 1.6; margin: 0; font-size: 16px;">${message}</p>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/en/dashboard" 
               style="background: ${colorMap[type]}; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
              Go to Dashboard
            </a>
          </div>
        </div>
        
        <div style="background: #333; color: white; text-align: center; padding: 20px; font-size: 12px;">
          <p style="margin: 0;">© 2025 BlackFriday Marketing App. All rights reserved.</p>
        </div>
      </div>
    `;

    return this.sendEmail({
      to: userEmail,
      subject: title,
      html,
    });
  }

  // Send order confirmation email
  async sendOrderConfirmationEmail(
    userEmail: string,
    orderData: {
      orderId: string;
      customerName: string;
      items: Array<{
        name: string;
        quantity: number;
        price: number;
        imageUrl?: string;
      }>;
      totalAmount: number;
      currency: string;
      orderDate: string;
      deliveryDate?: string;
      shippingAddress?: string;
      trackingNumber?: string;
    }
  ): Promise<boolean> {
    const subject = `🛍️ Order Confirmation - ${orderData.orderId}`;

    const itemsHtml = orderData.items
      .map(
        item => `
      <tr style="border-bottom: 1px solid #eee;">
        <td style="padding: 15px 10px; text-align: left;">
          <div style="display: flex; align-items: center;">
            ${item.imageUrl ? `<img src="${item.imageUrl}" alt="${item.name}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 5px; margin-right: 15px;" />` : ''}
            <div>
              <h4 style="margin: 0; color: #333; font-size: 16px;">${item.name}</h4>
              <p style="margin: 5px 0 0 0; color: #666; font-size: 14px;">Quantity: ${item.quantity}</p>
            </div>
          </div>
        </td>
        <td style="padding: 15px 10px; text-align: right; font-weight: bold; color: #FF5722;">
          ${item.price.toLocaleString()} ${orderData.currency}
        </td>
      </tr>
    `
      )
      .join('');

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #4CAF50 0%, #8BC34A 100%); padding: 30px; text-align: center; color: white;">
          <h1 style="margin: 0; font-size: 32px;">🛍️ Order Confirmed!</h1>
          <p style="margin: 10px 0 0 0; font-size: 18px; opacity: 0.9;">Thank you for your purchase</p>
        </div>
        
        <div style="padding: 30px; background: #f9f9f9;">
          <div style="background: white; padding: 25px; border-radius: 10px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <h2 style="color: #333; margin: 0 0 20px 0;">Order Details</h2>
            
            <div style="background: #e8f5e8; border-left: 4px solid #4CAF50; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <div style="display: flex; justify-content: space-between; margin: 10px 0;">
                <span style="font-weight: bold; color: #2e7d32;">Order ID:</span>
                <span style="font-family: 'Courier New', monospace; color: #2e7d32;">${orderData.orderId}</span>
              </div>
              <div style="display: flex; justify-content: space-between; margin: 10px 0;">
                <span style="font-weight: bold; color: #2e7d32;">Customer:</span>
                <span style="color: #2e7d32;">${orderData.customerName}</span>
              </div>
              <div style="display: flex; justify-content: space-between; margin: 10px 0;">
                <span style="font-weight: bold; color: #2e7d32;">Order Date:</span>
                <span style="color: #2e7d32;">${orderData.orderDate}</span>
              </div>
              ${
                orderData.deliveryDate
                  ? `
              <div style="display: flex; justify-content: space-between; margin: 10px 0;">
                <span style="font-weight: bold; color: #2e7d32;">Expected Delivery:</span>
                <span style="color: #2e7d32;">${orderData.deliveryDate}</span>
              </div>
              `
                  : ''
              }
            </div>
            
            <h3 style="color: #333; margin: 25px 0 15px 0;">Items Ordered</h3>
            <table style="width: 100%; border-collapse: collapse; background: white; border-radius: 5px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              <thead>
                <tr style="background: #f5f5f5;">
                  <th style="padding: 15px 10px; text-align: left; font-weight: bold; color: #333;">Item</th>
                  <th style="padding: 15px 10px; text-align: right; font-weight: bold; color: #333;">Price</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
                <tr style="background: #e8f5e8; font-weight: bold;">
                  <td style="padding: 20px 10px; text-align: left; color: #2e7d32; font-size: 18px;">Total Amount</td>
                  <td style="padding: 20px 10px; text-align: right; color: #2e7d32; font-size: 18px;">${orderData.totalAmount.toLocaleString()} ${orderData.currency}</td>
                </tr>
              </tbody>
            </table>
            
            ${
              orderData.shippingAddress
                ? `
            <div style="background: #e3f2fd; border-left: 4px solid #2196F3; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <h3 style="color: #1976d2; margin: 0 0 10px 0;">📍 Shipping Address</h3>
              <p style="color: #1976d2; margin: 0; line-height: 1.6;">${orderData.shippingAddress}</p>
            </div>
            `
                : ''
            }
            
            ${
              orderData.trackingNumber
                ? `
            <div style="background: #fff3cd; border-left: 4px solid #FF9800; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <h3 style="color: #f57c00; margin: 0 0 10px 0;">📦 Tracking Information</h3>
              <p style="color: #f57c00; margin: 0; line-height: 1.6;">
                Tracking Number: <strong>${orderData.trackingNumber}</strong>
              </p>
            </div>
            `
                : ''
            }
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/en/profile?tab=orders" 
                 style="background: #4CAF50; color: white; padding: 15px 30px; text-decoration: none; border-radius: 25px; display: inline-block; font-weight: bold; font-size: 16px; margin: 5px;">
                Track Your Order
              </a>
              <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/en/shops" 
                 style="background: #FF5722; color: white; padding: 15px 30px; text-decoration: none; border-radius: 25px; display: inline-block; font-weight: bold; font-size: 16px; margin: 5px;">
                Continue Shopping
              </a>
            </div>
          </div>
        </div>
        
        <div style="background: #333; color: white; text-align: center; padding: 20px; font-size: 12px;">
          <p style="margin: 0;">© 2025 BlackFriday Marketing App. All rights reserved.</p>
          <p style="margin: 5px 0 0 0;">Questions? Contact our support team for assistance.</p>
        </div>
      </div>
    `;

    return this.sendEmail({
      to: userEmail,
      subject,
      html,
    });
  }

  // Send order status update email
  async sendOrderStatusUpdateEmail(
    userEmail: string,
    orderData: {
      orderId: string;
      customerName: string;
      status: 'processing' | 'shipped' | 'delivered' | 'cancelled';
      trackingNumber?: string;
      estimatedDelivery?: string;
      cancellationReason?: string;
    }
  ): Promise<boolean> {
    const statusConfig = {
      processing: {
        title: '⚡ Order is Being Processed',
        color: '#FF9800',
        message:
          'Your order is currently being prepared and will be shipped soon.',
        icon: '📦',
      },
      shipped: {
        title: '🚚 Order Shipped',
        color: '#2196F3',
        message: 'Great news! Your order is on its way to you.',
        icon: '🚛',
      },
      delivered: {
        title: '✅ Order Delivered',
        color: '#4CAF50',
        message:
          'Your order has been successfully delivered. Thank you for your purchase!',
        icon: '🎉',
      },
      cancelled: {
        title: '❌ Order Cancelled',
        color: '#F44336',
        message:
          'Your order has been cancelled and you will receive a full refund.',
        icon: '💔',
      },
    };

    const config = statusConfig[orderData.status];
    const subject = `${config.icon} ${config.title} - ${orderData.orderId}`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: ${config.color}; padding: 30px; text-align: center; color: white;">
          <h1 style="margin: 0; font-size: 32px;">${config.icon} ${config.title}</h1>
          <p style="margin: 10px 0 0 0; font-size: 18px; opacity: 0.9;">Order ${orderData.orderId}</p>
        </div>
        
        <div style="padding: 30px; background: #f9f9f9;">
          <div style="background: white; padding: 25px; border-radius: 10px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <h2 style="color: #333; margin: 0 0 20px 0;">Hi ${orderData.customerName},</h2>
            
            <p style="color: #666; line-height: 1.6; margin-bottom: 20px; font-size: 16px;">
              ${config.message}
            </p>
            
            <div style="background: rgba(${config.color === '#4CAF50' ? '76, 175, 80' : config.color === '#2196F3' ? '33, 150, 243' : config.color === '#FF9800' ? '255, 152, 0' : '244, 67, 54'}, 0.1); border-left: 4px solid ${config.color}; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <div style="display: flex; justify-content: space-between; margin: 10px 0;">
                <span style="font-weight: bold; color: ${config.color};">Order ID:</span>
                <span style="font-family: 'Courier New', monospace; color: ${config.color};">${orderData.orderId}</span>
              </div>
              <div style="display: flex; justify-content: space-between; margin: 10px 0;">
                <span style="font-weight: bold; color: ${config.color};">Status:</span>
                <span style="color: ${config.color}; text-transform: capitalize; font-weight: bold;">${orderData.status}</span>
              </div>
              ${
                orderData.trackingNumber && orderData.status === 'shipped'
                  ? `
              <div style="display: flex; justify-content: space-between; margin: 10px 0;">
                <span style="font-weight: bold; color: ${config.color};">Tracking Number:</span>
                <span style="color: ${config.color}; font-family: 'Courier New', monospace;">${orderData.trackingNumber}</span>
              </div>
              `
                  : ''
              }
              ${
                orderData.estimatedDelivery && orderData.status === 'shipped'
                  ? `
              <div style="display: flex; justify-content: space-between; margin: 10px 0;">
                <span style="font-weight: bold; color: ${config.color};">Estimated Delivery:</span>
                <span style="color: ${config.color};">${orderData.estimatedDelivery}</span>
              </div>
              `
                  : ''
              }
            </div>
            
            ${
              orderData.cancellationReason && orderData.status === 'cancelled'
                ? `
            <div style="background: #ffebee; border-left: 4px solid #f44336; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <h3 style="color: #c62828; margin: 0 0 10px 0;">Cancellation Reason:</h3>
              <p style="color: #c62828; margin: 0; line-height: 1.6;">${orderData.cancellationReason}</p>
            </div>
            `
                : ''
            }
            
            ${
              orderData.status === 'delivered'
                ? `
            <div style="background: #e8f5e8; border-left: 4px solid #4CAF50; padding: 20px; margin: 20px 0; border-radius: 5px;">
              <h3 style="color: #2e7d32; margin: 0 0 15px 0;">🌟 How was your experience?</h3>
              <p style="color: #2e7d32; margin: 0 0 15px 0; line-height: 1.6;">
                We'd love to hear your feedback about your purchase and delivery experience.
              </p>
              <div style="text-align: center;">
                <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/en/profile?tab=orders&review=${orderData.orderId}" 
                   style="background: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 20px; display: inline-block; font-weight: bold; font-size: 14px;">
                  Leave a Review
                </a>
              </div>
            </div>
            `
                : ''
            }
            
            <div style="text-align: center; margin: 30px 0;">
              ${
                orderData.status !== 'cancelled'
                  ? `
              <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/en/profile?tab=orders" 
                 style="background: ${config.color}; color: white; padding: 15px 30px; text-decoration: none; border-radius: 25px; display: inline-block; font-weight: bold; font-size: 16px; margin: 5px;">
                ${orderData.status === 'shipped' ? 'Track Package' : 'View Order Details'}
              </a>
              `
                  : ''
              }
              <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/en/shops" 
                 style="background: #666; color: white; padding: 15px 30px; text-decoration: none; border-radius: 25px; display: inline-block; font-weight: bold; font-size: 16px; margin: 5px;">
                Continue Shopping
              </a>
            </div>
          </div>
        </div>
        
        <div style="background: #333; color: white; text-align: center; padding: 20px; font-size: 12px;">
          <p style="margin: 0;">© 2025 BlackFriday Marketing App. All rights reserved.</p>
          <p style="margin: 5px 0 0 0;">Questions about your order? Contact our support team.</p>
        </div>
      </div>
    `;

    return this.sendEmail({
      to: userEmail,
      subject,
      html,
    });
  }

  // Send newsletter welcome email
  async sendNewsletterWelcomeEmail(userEmail: string): Promise<boolean> {
    const subject = '🎉 Welcome to BlackFriday Marketing App Newsletter!';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #FF5722 0%, #FF9800 100%); padding: 30px; text-align: center; color: white;">
          <h1 style="margin: 0; font-size: 32px;">🎉 Welcome to Our Newsletter!</h1>
          <p style="margin: 10px 0 0 0; font-size: 18px; opacity: 0.9;">Get the latest jackpot updates and exclusive offers</p>
        </div>
        
        <div style="padding: 30px; background: #f9f9f9;">
          <div style="background: white; padding: 25px; border-radius: 10px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <h2 style="color: #333; margin: 0 0 20px 0; text-align: center;">Thank You for Subscribing!</h2>
            
            <p style="color: #666; line-height: 1.6; margin-bottom: 20px; text-align: center;">
              You're now part of our exclusive community! We'll keep you updated with:
            </p>
            
            <div style="background: #e8f5e8; border-left: 4px solid #4caf50; padding: 20px; margin: 20px 0; border-radius: 5px;">
              <h3 style="color: #2e7d32; margin: 0 0 15px 0;">🎰 What You'll Receive:</h3>
              <ul style="color: #2e7d32; margin: 0; padding-left: 20px; line-height: 1.8;">
                <li><strong>Jackpot Updates:</strong> Latest winning amounts and game results</li>
                <li><strong>Exclusive Offers:</strong> Special discounts and promotional campaigns</li>
                <li><strong>New Game Notifications:</strong> Be the first to know about new games</li>
                <li><strong>Winner Stories:</strong> Inspiring stories from our community winners</li>
              </ul>
            </div>
            
            <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <h3 style="color: #856404; margin: 0 0 10px 0;">🎁 Special Welcome Bonus!</h3>
              <p style="color: #856404; margin: 0; line-height: 1.6;">
                As a newsletter subscriber, you'll get exclusive access to early bird specials and subscriber-only games!
              </p>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.NEXT_PUBLIC_ || 'http://localhost:3000'}/en/games" 
                 style="background: #FF5722; color: white; padding: 15px 30px; text-decoration: none; border-radius: 25px; display: inline-block; font-weight: bold; font-size: 16px; margin: 5px;">
                Start Playing Now
              </a>
              <a href="${process.env.NEXT_PUBLIC_ || 'http://localhost:3000'}/en/profile" 
                 style="background: #4CAF50; color: white; padding: 15px 30px; text-decoration: none; border-radius: 25px; display: inline-block; font-weight: bold; font-size: 16px; margin: 5px;">
                Manage Preferences
              </a>
            </div>
            
            <div style="background: #e3f2fd; border-left: 4px solid #2196f3; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <h3 style="color: #1976d2; margin: 0 0 10px 0;">📱 Stay Connected</h3>
              <p style="color: #1976d2; margin: 0; line-height: 1.6; font-size: 14px;">
                Follow us on social media for real-time updates, winner announcements, and community highlights!
              </p>
            </div>
          </div>
        </div>
        
        <div style="background: #333; color: white; text-align: center; padding: 20px; font-size: 12px;">
          <p style="margin: 0;">© 2025 BlackFriday Marketing App. All rights reserved.</p>
          <p style="margin: 5px 0 0 0;">You can unsubscribe at any time by clicking the link in any email.</p>
        </div>
      </div>
    `;

    return this.sendEmail({
      to: userEmail,
      subject,
      html,
    });
  }
}

export const emailService = EmailService.getInstance();

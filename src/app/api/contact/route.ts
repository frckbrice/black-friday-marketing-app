import { adminFirestore } from '@/lib/firebase/admin';
import { EmailService } from '@/lib/services/emailService';
import { apiLogger } from '@/lib/utils/logger';
import { NextRequest, NextResponse } from 'next/server';

const emailService = EmailService.getInstance();

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, subject, message, category } = body;

    // Validate required fields
    if (!name || !email || !subject || !message || !category) {
      return NextResponse.json(
        {
          success: false,
          error: 'All fields are required',
        },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid email format',
        },
        { status: 400 }
      );
    }

    // Create contact message in Firestore for admin review
    const contactMessage = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      subject: subject.trim(),
      message: message.trim(),
      category,
      status: 'pending', // pending, in_progress, resolved, closed
      priority: 'normal', // low, normal, high, urgent
      isRead: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      userAgent: req.headers.get('user-agent') || 'unknown',
      ipAddress:
        req.headers.get('x-forwarded-for') ||
        req.headers.get('x-real-ip') ||
        'unknown',
    };

    const docRef = await adminFirestore
      .collection('contactMessages')
      .add(contactMessage);

    // Send notification email to admins using existing email service
    const adminEmail = process.env.PROJECT_MAIL || process.env.NEXT_PUBLIC_MAIL;
    if (adminEmail) {
      try {
        await emailService.sendEmail({
          to: adminEmail,
          subject: `New Contact Form Submission: ${subject}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center; color: white;">
                <h1 style="margin: 0; font-size: 28px;">📧 New Contact Message</h1>
              </div>
              
              <div style="padding: 30px; background: #f9f9f9;">
                <h2 style="color: #333; margin-bottom: 20px;">Contact Form Submission</h2>
                
                <div style="background: white; padding: 20px; border-radius: 10px; margin-bottom: 20px;">
                  <p style="margin: 10px 0;"><strong>From:</strong> ${name}</p>
                  <p style="margin: 10px 0;"><strong>Email:</strong> <a href="mailto:${email}">${email}</a></p>
                  <p style="margin: 10px 0;"><strong>Category:</strong> ${category}</p>
                  <p style="margin: 10px 0;"><strong>Subject:</strong> ${subject}</p>
                  <p style="margin: 10px 0;"><strong>Message ID:</strong> ${docRef.id}</p>
                </div>
                
                <div style="background: #e3f2fd; border-left: 4px solid #2196f3; padding: 15px; margin: 20px 0;">
                  <h3 style="color: #1976d2; margin: 0 0 10px 0;">Message:</h3>
                  <p style="color: #333; line-height: 1.6; white-space: pre-wrap;">${message}</p>
                </div>
                
                <div style="text-align: center; margin: 30px 0;">
                  <a href="${process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/admin/contact-messages" 
                     style="background: #4caf50; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
                    View in Admin Panel
                  </a>
                </div>
              </div>
            </div>
          `,
        });
      } catch (emailError) {
        apiLogger.error('Failed to send admin notification email:', emailError);
        // Continue even if email fails
      }
    }

    // Send confirmation email to user using existing email service
    try {
      await emailService.sendEmail({
        to: email,
        subject: 'We received your message - BlackFriday Marketing App',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #FF5722 0%, #FF9800 100%); padding: 20px; text-align: center; color: white;">
              <h1 style="margin: 0; font-size: 28px;">✅ Message Received!</h1>
            </div>
            
            <div style="padding: 30px; background: #f9f9f9;">
              <p style="color: #333; font-size: 18px; margin-bottom: 20px;">
                Hello ${name},
              </p>
              
              <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
                Thank you for contacting us! We have received your message and our support team will get back to you as soon as possible.
              </p>
              
              <div style="background: white; padding: 20px; border-radius: 10px; margin: 20px 0;">
                <h3 style="color: #333; margin: 0 0 15px 0;">Your Message Details:</h3>
                <p style="margin: 10px 0;"><strong>Subject:</strong> ${subject}</p>
                <p style="margin: 10px 0;"><strong>Category:</strong> ${category}</p>
                <p style="margin: 10px 0;"><strong>Reference ID:</strong> ${docRef.id}</p>
              </div>
              
              <div style="background: #e8f5e8; border-left: 4px solid #4caf50; padding: 15px; margin: 20px 0;">
                <p style="color: #2e7d32; margin: 0;">
                  <strong>Expected Response Time:</strong> Within 24-48 hours
                </p>
              </div>
              
              <p style="color: #666; font-size: 14px; text-align: center; margin-top: 30px;">
                This is an automated confirmation. Please do not reply to this email.
              </p>
            </div>
            
            <div style="background: #333; color: white; text-align: center; padding: 20px; font-size: 12px;">
              <p style="margin: 0;">© 2025 BlackFriday Marketing App. All rights reserved.</p>
            </div>
          </div>
        `,
      });
    } catch (confirmEmailError) {
      apiLogger.error(
        'Failed to send user confirmation email:',
        confirmEmailError
      );
      // Continue even if email fails
    }

    return NextResponse.json({
      success: true,
      data: {
        id: docRef.id,
        message:
          'Your message has been sent successfully. We will get back to you soon.',
      },
    });
  } catch (error) {
    apiLogger.error('Error handling contact form:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to send message. Please try again later.',
      },
      { status: 500 }
    );
  }
}

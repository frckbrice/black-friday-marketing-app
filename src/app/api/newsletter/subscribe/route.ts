import { emailService } from '@/lib/services/emailService';
import { newsletterService } from '@/lib/services/newsletterService';
import { apiLogger } from '@/lib/utils/api-logger';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    // Validate email format
    if (!email || !email.includes('@') || !email.includes('.')) {
      return NextResponse.json(
        { error: 'Please enter a valid email address' },
        { status: 400 }
      );
    }

    // Normalize email (lowercase, trim)
    const normalizedEmail = email.toLowerCase().trim();

    // Check if email already exists and is active
    const existingSubscription =
      await newsletterService.getNewsletterSubscription(normalizedEmail);

    if (existingSubscription) {
      if (existingSubscription.isActive) {
        return NextResponse.json(
          { error: 'This email is already subscribed to our newsletter' },
          { status: 409 }
        );
      } else {
        // Reactivate existing subscription
        await newsletterService.updateNewsletterSubscription(normalizedEmail, {
          isActive: true,
          reactivatedAt: new Date().toISOString(),
        });

        // Send welcome email for reactivation
        const welcomeEmailSent =
          await emailService.sendNewsletterWelcomeEmail(normalizedEmail);

        return NextResponse.json(
          {
            message:
              'Welcome back! Your newsletter subscription has been reactivated',
            email: normalizedEmail,
            welcomeEmailSent,
            reactivated: true,
          },
          { status: 200 }
        );
      }
    }

    // Create new subscription
    const subscriptionData = {
      email: normalizedEmail,
      subscribedAt: new Date().toISOString(),
      isActive: true,
      source: 'homepage-footer',
      preferences: {
        jackpotUpdates: true,
        exclusiveOffers: true,
        gameNotifications: true,
      },
      metadata: {
        userAgent: request.headers.get('user-agent') || 'unknown',
        ipAddress:
          request.headers.get('x-forwarded-for') ||
          request.headers.get('x-real-ip') ||
          'unknown',
        referer: request.headers.get('referer') || 'direct',
      },
    };

    // Save subscription to Firestore
    const subscriptionId =
      await newsletterService.addNewsletterSubscription(subscriptionData);
    // apiLogger.log(
    //   `Newsletter subscription created: ${subscriptionId} for ${normalizedEmail}`
    // );
    // Send welcome email
    let welcomeEmailSent = false;
    try {
      welcomeEmailSent =
        await emailService.sendNewsletterWelcomeEmail(normalizedEmail);
      // apiLogger.log(
      //   `Welcome email ${welcomeEmailSent ? 'sent successfully' : 'failed to send'} to ${normalizedEmail}`
      // );
    } catch (emailError) {
      apiLogger.error('Failed to send welcome email:', emailError);
      // Don't fail the subscription if email fails
    }

    return NextResponse.json(
      {
        message:
          'Successfully subscribed to newsletter! Check your email for confirmation.',
        email: normalizedEmail,
        subscriptionId,
        welcomeEmailSent,
      },
      { status: 200 }
    );
  } catch (error) {
    apiLogger.error('Newsletter subscription error:', error);

    // Return appropriate error message based on error type
    if (error instanceof Error) {
      if (error.message.includes('permission')) {
        return NextResponse.json(
          { error: 'Service temporarily unavailable. Please try again later.' },
          { status: 503 }
        );
      }
      if (
        error.message.includes('network') ||
        error.message.includes('timeout')
      ) {
        return NextResponse.json(
          {
            error: 'Network error. Please check your connection and try again.',
          },
          { status: 503 }
        );
      }
    }

    return NextResponse.json(
      { error: 'Failed to subscribe to newsletter. Please try again later.' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json(
    { message: 'Newsletter subscription endpoint' },
    { status: 200 }
  );
}

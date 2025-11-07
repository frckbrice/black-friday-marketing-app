import { NextRequest, NextResponse } from 'next/server';
import { detectSuspiciousActivity, logSecurityEvent } from './middleware';

// Enhanced security middleware for Next.js
export function createSecurityMiddleware() {
  return async function securityMiddleware(request: NextRequest) {
    const startTime = Date.now();
    const pathname = request.nextUrl.pathname;

    // Security checks
    const suspiciousCheck = detectSuspiciousActivity(request);

    if (suspiciousCheck.suspicious) {
      logSecurityEvent(
        'suspicious_request',
        {
          pathname,
          reasons: suspiciousCheck.reasons,
          ip: request.headers.get('x-forwarded-for') || 'unknown',
          userAgent: request.headers.get('user-agent') || '',
        },
        'warn'
      );

      // Block suspicious requests to sensitive endpoints
      if (pathname.startsWith('/api/') && suspiciousCheck.reasons.length > 1) {
        return new NextResponse('Request blocked for security reasons', {
          status: 403,
        });
      }
    }

    // Rate limiting for API routes
    if (pathname.startsWith('/api/')) {
      const rateLimitKey = `${request.headers.get('x-forwarded-for') || 'unknown'}:${pathname}`;

      const rateLimitCheck = checkBasicRateLimit(rateLimitKey);
      if (!rateLimitCheck.allowed) {
        return new NextResponse('Rate limit exceeded', {
          status: 429,
          headers: {
            'Retry-After': rateLimitCheck.retryAfter.toString(),
          },
        });
      }
    }

    // Create response with security headers
    const response = NextResponse.next();

    // Add comprehensive security headers
    const securityHeaders = {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
      'Strict-Transport-Security':
        'max-age=31536000; includeSubDomains; preload',
      'X-Response-Time': `${Date.now() - startTime}ms`,
    };

    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    // Enhanced CSP for production with anti-inspection measures
    if (process.env.NODE_ENV === 'production') {
      const cspValue = [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' https://apis.google.com https://accounts.google.com https://www.gstatic.com https://ssl.gstatic.com https://www.google.com https://va.vercel-scripts.com",
        "style-src 'self' 'unsafe-inline' https: https://fonts.googleapis.com https://accounts.google.com",
        "font-src 'self' https: data: https://fonts.gstatic.com",
        "img-src 'self' data: https: blob: https://lh3.googleusercontent.com https://www.google.com",
        "connect-src 'self' https: wss: https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com https://accounts.google.com https://ssl.gstatic.com",
        "frame-src 'self' https: https://accounts.google.com https://apis.google.com https://ssl.gstatic.com https://www.google.com",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self' https://accounts.google.com",
        "frame-ancestors 'none'",
        'upgrade-insecure-requests',
        'block-all-mixed-content',
        'referrer no-referrer',
      ].join('; ');

      response.headers.set('Content-Security-Policy', cspValue);
    }

    // Anti-inspection headers
    response.headers.set('X-DNS-Prefetch-Control', 'off');
    response.headers.set('X-Download-Options', 'noopen');
    response.headers.set('X-Permitted-Cross-Domain-Policies', 'none');
    response.headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
    // Use 'same-origin-allow-popups' to allow OAuth popup windows while maintaining security
    // This enables window.closed checks for cross-origin popups (like Google OAuth)
    response.headers.set(
      'Cross-Origin-Opener-Policy',
      'same-origin-allow-popups'
    );
    response.headers.set('Cross-Origin-Resource-Policy', 'same-origin');

    // Prevent caching of sensitive pages
    if (request.nextUrl.pathname.startsWith('/api/')) {
      response.headers.set(
        'Cache-Control',
        'no-store, no-cache, must-revalidate, proxy-revalidate'
      );
      response.headers.set('Pragma', 'no-cache');
      response.headers.set('Expires', '0');
      response.headers.set('Surrogate-Control', 'no-store');
    }

    return response;
  };
}

// Basic rate limiting for middleware
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

function checkBasicRateLimit(key: string): {
  allowed: boolean;
  retryAfter: number;
} {
  const now = Date.now();
  const windowMs = 60000; // 1 minute
  const maxRequests = 100; // Basic limit

  const existing = rateLimitStore.get(key);

  if (!existing || existing.resetTime < now) {
    rateLimitStore.set(key, {
      count: 1,
      resetTime: now + windowMs,
    });
    return { allowed: true, retryAfter: 0 };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfter: Math.ceil((existing.resetTime - now) / 1000),
    };
  }

  existing.count++;
  return { allowed: true, retryAfter: 0 };
}

// Security middleware for API routes
export function createAPISecurityMiddleware() {
  return async function apiSecurityMiddleware(request: NextRequest) {
    const pathname = request.nextUrl.pathname;

    // Skip security checks for health endpoint
    if (pathname === '/api/health') {
      return NextResponse.next();
    }

    // Enhanced security for API routes
    const suspiciousCheck = detectSuspiciousActivity(request);

    if (suspiciousCheck.suspicious) {
      logSecurityEvent(
        'suspicious_api_request',
        {
          pathname,
          reasons: suspiciousCheck.reasons,
          ip: request.headers.get('x-forwarded-for') || 'unknown',
          userAgent: request.headers.get('user-agent') || '',
          method: request.method,
        },
        'warn'
      );
    }

    // Check for required headers
    const contentType = request.headers.get('content-type');
    if (
      ['POST', 'PUT', 'PATCH'].includes(request.method || '') &&
      !contentType?.includes('application/json')
    ) {
      return new NextResponse('Content-Type must be application/json', {
        status: 400,
      });
    }

    // Check for valid origin
    const origin = request.headers.get('origin');
    const allowedOrigins = [
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      process.env.NEXT_PUBLIC_APP_URL,
      process.env.APP_URL,
    ].filter(Boolean);

    if (
      origin &&
      !allowedOrigins.some(allowed => allowed && origin.includes(allowed))
    ) {
      logSecurityEvent(
        'invalid_origin',
        {
          origin,
          pathname,
          ip: request.headers.get('x-forwarded-for') || 'unknown',
        },
        'warn'
      );
    }

    return NextResponse.next();
  };
}

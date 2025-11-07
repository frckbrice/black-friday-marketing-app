import { NextRequest, NextResponse } from 'next/server';

const defaultLocale = 'en';
const locales = ['en', 'fr'];
const LOCALE_COOKIE_NAME = 'NEXT_LOCALE';

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Skip static assets - they must be served directly without redirects
  // Static files in public folder should not have locale prefixes
  const isStaticAsset =
    pathname.startsWith('/images/') ||
    pathname.startsWith('/icons/') ||
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/.well-known/') ||
    pathname === '/favicon.ico' ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml' ||
    pathname === '/manifest.json' ||
    // Common icon files (can be requested with or without locale prefix)
    pathname.endsWith('/icon.png') ||
    pathname.endsWith('/icon.svg') ||
    pathname.endsWith('/apple-touch-icon.png') ||
    pathname.endsWith('/favicon-16x16.png') ||
    pathname.endsWith('/favicon-32x32.png') ||
    /\.(png|jpg|jpeg|gif|svg|ico|webp|avif)$/i.test(pathname);

  if (isStaticAsset) {
    // Return early without any processing - let Next.js serve the file directly
    return NextResponse.next();
  }

  // Skip service worker files - they must be served directly without redirects
  // Browsers disallow service worker scripts that are behind redirects
  // This includes locale-prefixed paths like /en/firebase-messaging-sw.js
  const isServiceWorkerFile =
    pathname.endsWith('sw.js') ||
    pathname.includes('firebase-messaging-sw.js') ||
    pathname.includes('workbox-') ||
    pathname.includes('fallback-') ||
    pathname === '/en/manifest.json' ||
    pathname === '/fr/manifest.json';

  if (isServiceWorkerFile) {
    // Return early without any processing - let Next.js serve the file directly
    return NextResponse.next();
  }

  // Check if the pathname has a locale
  const pathnameHasLocale = locales.some(
    locale => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  );

  if (pathnameHasLocale) {
    // Extract locale from URL and save to cookie for persistence
    const currentLocale = pathname.split('/')[1];
    const response = NextResponse.next();
    response.cookies.set(LOCALE_COOKIE_NAME, currentLocale, {
      path: '/',
      maxAge: 31536000, // 1 year
      sameSite: 'lax',
    });
    return response;
  }

  // Get preferred locale from cookie
  const preferredLocale = request.cookies.get(LOCALE_COOKIE_NAME)?.value;
  const localeToUse =
    preferredLocale && locales.includes(preferredLocale)
      ? preferredLocale
      : defaultLocale;

  // Redirect to preferred locale if no locale is present
  if (pathname === '/') {
    const response = NextResponse.redirect(
      new URL(`/${localeToUse}`, request.url)
    );
    response.cookies.set(LOCALE_COOKIE_NAME, localeToUse, {
      path: '/',
      maxAge: 31536000,
      sameSite: 'lax',
    });
    return response;
  }

  // Redirect to preferred locale for other paths, preserving query parameters
  const url = new URL(`/${localeToUse}${pathname}`, request.url);
  url.search = request.nextUrl.search; // Preserve query parameters
  const response = NextResponse.redirect(url);
  response.cookies.set(LOCALE_COOKIE_NAME, localeToUse, {
    path: '/',
    maxAge: 31536000,
    sameSite: 'lax',
  });
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static and _next/image (Next.js internal files)
     * - API routes
     * - Static files (images, fonts, etc. in public folder)
     *
     * Note: We intentionally include service worker files (.js) in the matcher
     * so the middleware can detect and handle them properly (early return without redirects)
     */
    // eslint-disable-next-line no-useless-escape
    '/((?!_next/static|_next/image|api|favicon.ico|robots.txt|sitemap|images|icons|manifest.json|\.well-known|icon\.png|icon\.svg|apple-touch-icon|favicon-).*)',
  ],
};

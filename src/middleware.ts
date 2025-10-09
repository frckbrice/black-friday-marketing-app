import { NextRequest, NextResponse } from 'next/server';

const defaultLocale = 'en';
const locales = ['en', 'fr'];
const LOCALE_COOKIE_NAME = 'NEXT_LOCALE';

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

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
    // Skip all internal paths (_next), API routes, static assets, and styles
    '/((?!_next|api|favicon.ico|.well-known|styles|icons|images).*)',
  ],
};

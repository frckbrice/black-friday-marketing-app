import { NextRequest, NextResponse } from 'next/server';

const defaultLocale = 'en';
const locales = ['en', 'fr'];

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Check if the pathname has a locale
  const pathnameHasLocale = locales.some(
    locale => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  );

  if (pathnameHasLocale) return;

  // Redirect to default locale if no locale is present
  if (pathname === '/') {
    return NextResponse.redirect(new URL(`/${defaultLocale}`, request.url));
  }

  // Redirect to default locale for other paths, preserving query parameters
  const url = new URL(`/${defaultLocale}${pathname}`, request.url);
  url.search = request.nextUrl.search; // Preserve query parameters
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    // Skip all internal paths (_next), API routes, static assets, and styles
    '/((?!_next|api|favicon.ico|.well-known|styles|icons|images).*)',
  ],
};

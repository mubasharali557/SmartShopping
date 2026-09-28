import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('admin-token');
  
  const isAuthPage = request.nextUrl.pathname === '/admin-login';
  const isAdminPath = request.nextUrl.pathname.startsWith('/admin') && !isAuthPage;

  // Protect admin routes
  if (isAdminPath) {
    if (!token || token.value !== 'authenticated') {
      return NextResponse.redirect(new URL('/admin-login', request.url));
    }
  }

  // Redirect to dashboard if already logged in
  if (isAuthPage && token?.value === 'authenticated') {
    return NextResponse.redirect(new URL('/admin', request.url));
  }
}

export const config = {
  matcher: ['/admin/:path*', '/admin-login'],
};

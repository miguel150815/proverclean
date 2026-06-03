import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function proxy(request: NextRequest) {
  const sessionCookie = request.cookies.get('pc_session')?.value;

  // Protect Admin routes
  if (request.nextUrl.pathname.startsWith('/admin')) {
    // Exclude login page from redirect loop
    if (request.nextUrl.pathname === '/admin/login') {
      if (sessionCookie) {
        try {
          const session = JSON.parse(Buffer.from(sessionCookie, 'base64').toString());
          if (session.role === 'admin') {
            return NextResponse.redirect(new URL('/admin/dashboard', request.url));
          }
        } catch {}
      }
      return NextResponse.next();
    }

    if (!sessionCookie) {
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }

    try {
      const session = JSON.parse(Buffer.from(sessionCookie, 'base64').toString());
      if (session.role !== 'admin') {
        return NextResponse.redirect(new URL('/', request.url));
      }
    } catch {
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};

import { NextResponse } from 'next/server';
import { SESSION_COOKIE, verify } from '@/lib/session';

// Optimistic check only: is there a valid session cookie? Real checks happen in each API route.
export default async function proxy(request) {
  const session = await verify(request.cookies.get(SESSION_COOKIE)?.value);
  const onLogin = request.nextUrl.pathname === '/login';

  if (!session && !onLogin) return NextResponse.redirect(new URL('/login', request.url));
  if (session && onLogin) return NextResponse.redirect(new URL('/', request.url));
  return NextResponse.next();
}

// Pages only. API routes, Next internals and files with an extension (favicon, svg...) are skipped.
export const config = {
  matcher: ['/((?!api|_next/static|_next/image|.*\\..*).*)'],
};

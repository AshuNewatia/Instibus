import { NextResponse } from 'next/server';
import { completeLogin, LoginError } from '@/lib/google';
import { cookieOptions, sign, SESSION_COOKIE, verify } from '@/lib/session';
import { findOrCreateUser } from '@/lib/users';

const OAUTH_COOKIE = 'instibus_oauth';

// Step 2: Google sends the browser back here with ?code=...&state=...
export async function GET(request) {
  const fail = (code) => {
    const response = NextResponse.redirect(new URL(`/login?error=${code}`, request.url));
    response.cookies.delete(OAUTH_COOKIE);
    return response;
  };

  const params = request.nextUrl.searchParams;
  if (params.get('error')) return fail('denied'); // user pressed Cancel on Google's screen

  const attempt = await verify(request.cookies.get(OAUTH_COOKIE)?.value);
  const code = params.get('code');
  if (!attempt || !code || params.get('state') !== attempt.state) return fail('state');

  try {
    const profile = await completeLogin({ code, verifier: attempt.verifier, nonce: attempt.nonce });
    const userId = await findOrCreateUser(profile);

    const response = NextResponse.redirect(new URL('/', request.url));
    response.cookies.set(SESSION_COOKIE, await sign({ userId }), cookieOptions());
    response.cookies.delete(OAUTH_COOKIE);
    return response;
  } catch (error) {
    if (error instanceof LoginError) return fail(error.code);
    console.error('Google login failed', error);
    return fail('failed');
  }
}

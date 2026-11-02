import { NextResponse } from 'next/server';
import { buildAuthUrl, isConfigured, newLoginAttempt } from '@/lib/google';
import { cookieOptions, sign } from '@/lib/session';

const OAUTH_COOKIE = 'instibus_oauth';

// Step 1: remember the secrets for this attempt, then send the browser to Google.
export async function GET(request) {
  if (!isConfigured()) return NextResponse.redirect(new URL('/login?error=config', request.url));

  const attempt = newLoginAttempt();
  const response = NextResponse.redirect(buildAuthUrl(attempt));
  response.cookies.set(
    OAUTH_COOKIE,
    await sign({ state: attempt.state, nonce: attempt.nonce, verifier: attempt.verifier }, 600),
    cookieOptions(600)
  );
  return response;
}

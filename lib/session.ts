import { SignJWT, jwtVerify } from 'jose';
import type { JWTPayload } from 'jose';
import { cookies } from 'next/headers';

export const SESSION_COOKIE = 'instibus_session';
const SESSION_SECONDS = 7 * 24 * 60 * 60; // 7 days

function secretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET is missing or too short. Generate one with: openssl rand -base64 32');
  }
  return new TextEncoder().encode(secret);
}

// Signs a small JWT. Used for the session cookie and the short-lived OAuth cookie.
export async function sign(payload: JWTPayload, seconds = SESSION_SECONDS): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + seconds)
    .sign(secretKey());
}

// Returns the payload, or null if the token is missing, tampered with or expired.
export async function verify(token?: string): Promise<JWTPayload | null> {
  if (!token) return null;
  const key = secretKey(); // outside try/catch so a missing secret fails loudly
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ['HS256'] });
    return payload;
  } catch {
    return null;
  }
}

export function cookieOptions(seconds = SESSION_SECONDS) {
  return {
    httpOnly: true,                                  // JS in the browser can't read it
    secure: process.env.NODE_ENV === 'production',   // https only in production
    sameSite: 'lax' as const,                        // sent on top-level navigations (needed for the Google redirect back)
    path: '/',
    maxAge: seconds,
  };
}

export async function createSession(userId: number): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, await sign({ userId }), cookieOptions());
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

// The one function API routes call to find out who is logged in. null = not logged in.
export async function getUserId(): Promise<number | null> {
  const store = await cookies();
  const session = await verify(store.get(SESSION_COOKIE)?.value);
  const id = Number(session?.userId);
  return Number.isInteger(id) ? id : null;
}

export const unauthorized = () => Response.json({ error: 'Please sign in.' }, { status: 401 });

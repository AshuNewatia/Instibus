import crypto from 'node:crypto';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { JWTPayload } from 'jose';

export interface GoogleProfile {
  email: string;
  name: string;
}

export interface LoginAttempt {
  state: string;
  nonce: string;
  verifier: string;
  challenge: string;
}

export type LoginErrorCode = 'denied' | 'domain' | 'unverified' | 'state' | 'config' | 'failed';

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_KEYS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

const b64url = (buf: Buffer): string => buf.toString('base64url');

// Empty ALLOWED_EMAIL_DOMAIN means "any Google account".
export const allowedDomain = () => (process.env.ALLOWED_EMAIL_DOMAIN ?? 'iiti.ac.in').trim().toLowerCase();

export const redirectUri = () =>
  `${(process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '')}/api/auth/google/callback`;

export function isConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

// state = CSRF protection, nonce = binds the ID token to this login, verifier/challenge = PKCE.
export function newLoginAttempt(): LoginAttempt {
  const verifier = b64url(crypto.randomBytes(32));
  return {
    state: b64url(crypto.randomBytes(16)),
    nonce: b64url(crypto.randomBytes(16)),
    verifier,
    challenge: b64url(crypto.createHash('sha256').update(verifier).digest()),
  };
}

export function buildAuthUrl({ state, nonce, challenge }: Pick<LoginAttempt, 'state' | 'nonce' | 'challenge'>): string {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirectUri(),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });
  const domain = allowedDomain();
  if (domain) params.set('hd', domain); // only a hint for the account picker; we enforce it ourselves later
  return `${AUTH_URL}?${params}`;
}

// Swaps the one-time code for tokens, then verifies the ID token's signature and claims.
// Returns { email, name } or throws a LoginError with a code the login page understands.
export async function completeLogin({ code, verifier, nonce }: { code: string; verifier: string; nonce: string }): Promise<GoogleProfile> {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: redirectUri(),
      grant_type: 'authorization_code',
      code_verifier: verifier,
    }),
  });
  const responseData: unknown = await res.json().catch(() => ({}));
  const tokens = responseData && typeof responseData === 'object' ? responseData as Record<string, unknown> : {};
  if (!res.ok || typeof tokens.id_token !== 'string' || !tokens.id_token) {
    console.error('Google token exchange failed', res.status, tokens.error, tokens.error_description);
    throw new LoginError('failed');
  }

  let claims: JWTPayload;
  try {
    ({ payload: claims } = await jwtVerify(tokens.id_token, GOOGLE_KEYS, {
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience: process.env.GOOGLE_CLIENT_ID,
    }));
  } catch (error) {
    console.error('Google ID token rejected', error instanceof Error ? error.message : 'Verification failed');
    throw new LoginError('failed');
  }

  if (claims.nonce !== nonce) throw new LoginError('state');
  if (typeof claims.email !== 'string' || !claims.email || claims.email_verified !== true) throw new LoginError('unverified');

  const domain = allowedDomain();
  const email = String(claims.email).toLowerCase();
  if (domain && (!email.endsWith('@' + domain) || claims.hd !== domain)) throw new LoginError('domain');

  return { email, name: String(claims.name || email.split('@')[0]) };
}

export class LoginError extends Error {
  constructor(public code: LoginErrorCode) {
    super(code);
  }
}

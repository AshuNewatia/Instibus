
import ErrorNotice from '@/components/ErrorNotice';
import Developers from '@/components/Developers';
import ThemeToggle from '@/components/ThemeToggle';

import {
  ArrowRight,
  Bus,
  CalendarDays,
  ShieldCheck,
  Ticket,
} from 'lucide-react';

export const metadata = {
  title: 'Sign in | InstiBus Transit',
};

const ERRORS = {
  denied: 'Sign-in was cancelled. Try again whenever you are ready.',
  domain: 'Please use your institute Google account (@iiti.ac.in).',
  unverified: 'That Google account has no verified email address.',
  state: 'Your sign-in session expired. Please try again.',
  config: 'Google sign-in is not configured on this server yet.',
  failed: 'Something went wrong while signing you in. Please try again.',
};

function GoogleLogo() {
  return (
    <svg
      viewBox="0 0 48 48"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"
      />

      <path
        fill="#4285F4"
        d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"
      />

      <path
        fill="#FBBC05"
        d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z"
      />

      <path
        fill="#34A853"
        d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"
      />
    </svg>
  );
}

function TileArtwork() {
  const backgrounds = ['var(--bg)', 'var(--accent-soft)', 'var(--sage)'];
  return <svg viewBox="0 0 360 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="tile-artwork">
    {Array.from({ length: 12 }, (_, index) => <g key={index} transform={`translate(${(index % 3) * 120} ${Math.floor(index / 3) * 120})`}>
      <rect width="120" height="120" fill={backgrounds[index % 3]} />
      <g transform={`rotate(${(index % 4) * 90} 60 60)`}>
        <path d="M0 0H120A120 120 0 0 1 0 120Z" fill={[2, 7, 10].includes(index) ? 'var(--accent)' : backgrounds[(index + 1) % 3]} />
        {index % 3 === 1 && <path d="M0 0H60A60 60 0 0 1 0 60Z" fill="var(--surface)" />}
      </g>
    </g>)}
  </svg>;
}

interface LoginPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error } = await searchParams;
  const message = typeof error === 'string' && Object.hasOwn(ERRORS, error)
    ? ERRORS[error as keyof typeof ERRORS] : undefined;

  return (
    <main className="login-page">
      <div className="login-split">
        <section className="login-form-side">
          <header className="login-brand">
            <div className="brand-lockup"><span className="brand-mark"><Bus size={24} aria-hidden="true" /></span><span><strong>InstiBus Transit</strong><small>IIT Indore campus transport</small></span></div>
            <ThemeToggle />
          </header>
          <section aria-labelledby="sign-in-title" className="login-form">
            <span className="status-badge">Student portal</span>
            <h1 id="sign-in-title">Welcome back</h1>
            <p>Sign in with your institute Google account to access InstiBus.</p>
            {message && <ErrorNotice className="notice-error">{message}</ErrorNotice>}
            <a href="/api/auth/google" className="google-signin"><GoogleLogo />Continue with Google<ArrowRight size={18} aria-hidden="true" /></a>
            <div className="login-trust"><ShieldCheck size={20} aria-hidden="true" /><p>Only <strong>@iiti.ac.in</strong> accounts can sign in. We read your name and email, nothing else.</p></div>
            <div className="login-support">
              <p className="eyebrow">Your campus, connected</p>
              <h2>Your next ride starts here.</h2>
              <p>Find campus routes, reserve your seat, and keep track of your journeys in one place.</p>
              <div className="login-benefits">
                <div><CalendarDays size={20} aria-hidden="true" /><span><strong>Weekly schedules</strong><small>Find a departure that works for you.</small></span></div>
                <div><Ticket size={20} aria-hidden="true" /><span><strong>Your bookings</strong><small>Access your reserved seats in one place.</small></span></div>
              </div>
            </div>
            <p className="login-service">IIT Indore campus shuttle service</p>
          </section>
        </section>
        <aside className="login-art"><TileArtwork /></aside>
      </div>
      <Developers />
    </main>
  );
}

import Developers from '@/components/Developers';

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

interface LoginPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error } = await searchParams;
  const message = typeof error === 'string' && Object.hasOwn(ERRORS, error)
    ? ERRORS[error as keyof typeof ERRORS] : undefined;

  return (
    <main className="min-h-screen bg-slate-900 text-white">
      {/* Top strip */}
      <div className="flex justify-between bg-slate-950 px-4 py-1.5 text-[10px] font-bold tracking-wider text-teal-300 sm:px-6 sm:text-xs">
        <span>CAMPUS TRANSIT &amp; LOGISTICS SERVICES</span>

        <span className="hidden sm:inline">
          IIT INDORE STUDENT PORTAL
        </span>
      </div>

      {/* Header */}
      <header className="border-b border-slate-700 bg-slate-900">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-4 sm:px-6">
          <span className="rounded-lg bg-[#99f6e4] p-2.5 text-slate-950">
            <Bus className="h-6 w-6" />
          </span>

          <div>
            <p className="text-lg font-extrabold leading-tight tracking-tight">
              INSTIBUS TRANSIT
            </p>

            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
              IIT Indore campus transport
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:min-h-[calc(100vh-110px)] lg:grid-cols-2 lg:gap-20 lg:py-16">
        {/* Introduction */}
        <section>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-300">
            Your campus, connected
          </p>

          <h1 className="mt-4 max-w-lg text-4xl font-black leading-tight tracking-tight sm:text-5xl">
            Your next ride starts here.
          </h1>

          <p className="mt-4 max-w-lg text-base leading-7 text-slate-300">
            Find campus routes, reserve your seat, and keep track of your
            journeys in one place.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-700 bg-slate-800 p-4 shadow-sm">
              <CalendarDays className="h-5 w-5 text-teal-300" />

              <p className="mt-3 text-sm font-bold">
                Weekly schedules
              </p>

              <p className="mt-1 text-xs leading-5 text-slate-400">
                Find a departure that works for you.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-700 bg-slate-800 p-4 shadow-sm">
              <Ticket className="h-5 w-5 text-teal-300" />

              <p className="mt-3 text-sm font-bold">
                Your bookings
              </p>

              <p className="mt-1 text-xs leading-5 text-slate-400">
                Access your reserved seats in one place.
              </p>
            </div>
          </div>
        </section>

        {/* Sign-in card */}
        <section
          aria-labelledby="sign-in-title"
          className="w-full max-w-md justify-self-center rounded-2xl border border-slate-700 bg-slate-800 p-6 shadow-sm sm:p-9"
        >
          <span className="inline-flex rounded-full border border-teal-700 bg-teal-950 px-3 py-1 text-xs font-bold text-teal-200">
            Student portal
          </span>

          <h2
            id="sign-in-title"
            className="mt-5 text-3xl font-black tracking-tight"
          >
            Welcome back
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-300">
            Sign in with your institute Google account to access InstiBus.
          </p>

          {message && (
            <p
              role="alert"
              className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
            >
              {message}
            </p>
          )}

          <a
            href="/api/auth/google"
            className="mt-8 flex w-full items-center justify-center gap-3 rounded-xl border border-slate-600 bg-slate-900 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:border-teal-400 hover:bg-slate-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-teal-800"
          >
            <GoogleLogo />

            Continue with Google

            <ArrowRight className="h-4 w-4 text-slate-400" />
          </a>

          <div className="mt-6 flex items-start gap-3 rounded-xl bg-slate-900 p-4 text-xs leading-5 text-slate-300">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />

            <span>
              Only <strong>@iiti.ac.in</strong> accounts can sign in.
              We read your name and email, nothing else.
            </span>
          </div>

          <p className="mt-6 text-center text-xs text-slate-400">
            IIT Indore campus shuttle service
          </p>
        </section>
      </div>

      <Developers />
    </main>
  );
}

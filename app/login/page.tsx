import ThemeToggle from '@/components/ThemeToggle';
import Image from 'next/image';

import {
  ArrowRight,
  Bus,
  ShieldCheck,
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
    <main className="min-h-screen bg-background text-ink">
      {/* Top strip */}
      <div className="flex justify-between bg-accent-soft px-4 py-1.5 text-[10px] font-bold tracking-wider text-accent sm:px-6 sm:text-xs">
        <span>CAMPUS TRANSIT &amp; LOGISTICS SERVICES</span>

        <span className="hidden sm:inline">
          IIT INDORE STUDENT PORTAL
        </span>
      </div>

      {/* Header */}
      <div className="grid min-h-[calc(100vh-29px)] lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.9fr)]">
        <div className="flex min-w-0 flex-col">
          <header className="border-b border-line bg-surface">
            <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
              <span className="flex items-center gap-3">
                <span className="rounded-[14px] bg-accent p-2.5 text-on-accent">
                  <Bus className="h-6 w-6" />
                </span>

                <div>
                  <p className="font-heading text-lg font-bold leading-tight tracking-tight">
                    INSTIBUS TRANSIT
                  </p>

                  <p className="text-[10px] font-medium uppercase tracking-wide text-muted">
                    IIT Indore campus transport
                  </p>
                </div>
              </span>
              <ThemeToggle />
            </div>
          </header>

          <div className="relative h-24 overflow-hidden border-b border-line lg:hidden">
            <Image
              src="/login-hero.webp"
              alt="A campus bus driving along a winding road through green hills"
              fill
              priority
              sizes="100vw"
              className="object-cover object-[60%_70%] dark:brightness-75"
            />
          </div>

          <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-6 sm:px-6 lg:py-8">
            <section
              aria-labelledby="sign-in-title"
              className="mx-auto w-full max-w-md rounded-2xl border border-line bg-surface p-6 sm:p-8"
            >
              <h1
                id="sign-in-title"
                className="font-heading text-3xl font-bold tracking-tight"
              >
                Welcome back
              </h1>

              <p className="mt-2 text-sm leading-6 text-muted">
                Sign in with your institute Google account to access InstiBus.
              </p>

              {message && (
                <p
                  role="alert"
                  className="mt-5 rounded-[14px] border border-danger bg-danger-surface px-4 py-3 text-sm font-medium text-danger"
                >
                  {message}
                </p>
              )}

              <a
                href="/api/auth/google"
                className="mt-5 flex min-h-12 w-full items-center justify-center gap-3 rounded-[14px] border border-line bg-background px-5 text-base font-bold text-ink hover:border-accent hover:bg-accent-soft"
              >
                <GoogleLogo />

                Continue with Google

                <ArrowRight className="h-4 w-4 text-muted" />
              </a>

              <div className="mt-4 flex items-start gap-3 rounded-[14px] border border-line bg-accent-soft p-4 text-sm leading-6 text-ink">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" />

                <span>
                  Only <strong>@iiti.ac.in</strong> accounts can sign in.
                  We read your name and email, nothing else.
                </span>
              </div>

              <p className="mt-4 text-center text-sm text-muted">
                IIT Indore campus shuttle service
              </p>
            </section>
          </div>
        </div>

        <aside className="relative hidden min-h-[calc(100vh-29px)] overflow-hidden border-l border-line lg:block">
          <Image
            src="/login-hero.webp"
            alt="A campus bus driving along a winding road through green hills"
            fill
            priority
            sizes="(min-width: 1024px) 47vw, 0px"
            className="object-cover object-[60%_70%] dark:brightness-75"
          />
          <p className="absolute left-6 top-6 text-xs font-mono text-ink/70">
            IIT Indore campus transport
          </p>
        </aside>
      </div>
    </main>
  );
}

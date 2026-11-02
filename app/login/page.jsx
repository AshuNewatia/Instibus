import { Bus, Clock, MapPin, ShieldCheck, Ticket } from 'lucide-react';

export const metadata = { title: 'Sign in | InstiBus Transit' };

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
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
      <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

export default async function LoginPage({ searchParams }) {
  const { error } = await searchParams;
  const message = ERRORS[error];

  return (
    <main className="grid min-h-screen bg-[#fffdf5] lg:grid-cols-2">
      {/* Brand panel */}
      <section className="relative hidden overflow-hidden border-r border-yellow-200 bg-gradient-to-br from-yellow-300 via-yellow-200 to-yellow-50 p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-yellow-400/40 blur-2xl" />
        <div className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-white/60 blur-2xl" />

        <div className="relative flex items-center gap-2.5">
          <div className="rounded-xl bg-slate-950 p-2 text-yellow-300 shadow-sm">
            <Bus className="h-5 w-5" />
          </div>
          <span className="text-xl font-black tracking-tight text-slate-950">
            InstiBus <span className="text-yellow-800">Transit</span>
          </span>
        </div>

        <div className="relative max-w-md">
          <h1 className="text-4xl font-black leading-tight tracking-tight text-slate-950 xl:text-5xl">
            Your campus,<br />on schedule.
          </h1>
          <p className="mt-4 text-base leading-7 text-slate-800">
            Check the weekly shuttle timetable, reserve a seat, and keep your boarding pass in one place.
          </p>

          <ul className="mt-8 space-y-3 text-sm font-semibold text-slate-900">
            {[
              [Clock, 'Monday to Saturday timetable'],
              [Ticket, 'Reserve seats in a few clicks'],
              [MapPin, 'Every stop, in order'],
            ].map(([Icon, text]) => (
              <li key={text} className="flex items-center gap-3">
                <span className="rounded-lg bg-white/70 p-2 text-yellow-800 shadow-sm"><Icon className="h-4 w-4" /></span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        {/* Decorative route line */}
        <div className="relative flex items-center gap-2" aria-hidden="true">
          <span className="h-3 w-3 rounded-full border-2 border-slate-950 bg-white" />
          <span className="h-0.5 flex-1 border-t-2 border-dashed border-slate-950/50" />
          <span className="rounded-full bg-slate-950 p-2 text-yellow-300"><Bus className="h-4 w-4" /></span>
          <span className="h-0.5 flex-1 border-t-2 border-dashed border-slate-950/50" />
          <span className="h-3 w-3 rounded-full bg-slate-950" />
        </div>
      </section>

      {/* Sign-in panel */}
      <section className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center justify-center gap-2.5 lg:hidden">
            <div className="rounded-xl bg-yellow-400 p-2 text-slate-950 shadow-sm"><Bus className="h-5 w-5" /></div>
            <span className="text-xl font-black tracking-tight text-slate-950">
              InstiBus <span className="text-yellow-600">Transit</span>
            </span>
          </div>

          <div className="rounded-3xl border border-yellow-200 bg-white p-8 shadow-lg shadow-yellow-100/60 sm:p-10">
            <div className="mb-3 inline-flex rounded-full bg-yellow-400 px-3 py-1 text-xs font-black uppercase tracking-wider text-slate-950">
              Student portal
            </div>
            <h2 className="text-3xl font-black tracking-tight text-slate-950">Welcome back</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Sign in with your institute Google account to book trips and view your tickets.
            </p>

            {message && (
              <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
                {message}
              </p>
            )}

            <a
              href="/api/auth/google"
              className="mt-8 flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-bold text-slate-900 shadow-sm transition hover:border-yellow-400 hover:bg-yellow-50 hover:shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-yellow-200"
            >
              <GoogleLogo />
              Continue with Google
            </a>

            <div className="mt-6 flex items-start gap-2.5 rounded-xl bg-yellow-50 px-4 py-3 text-xs leading-5 text-slate-700">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-yellow-700" />
              <span>Only <strong>@iiti.ac.in</strong> accounts can sign in. We read your name and email, nothing else.</span>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-500">IIT Indore campus shuttle service</p>
        </div>
      </section>
    </main>
  );
}

import type { Metadata } from "next";
import { DM_Mono, DM_Sans, Familjen_Grotesk } from "next/font/google";
import "./globals.css";
import { AnnouncementProvider } from '@/components/Announcements';

const heading = Familjen_Grotesk({ subsets: ['latin'], weight: '700', display: 'swap', variable: '--font-heading-family' });
const sans = DM_Sans({ subsets: ['latin'], weight: ['400', '500'], display: 'swap', variable: '--font-sans-family' });
const mono = DM_Mono({ subsets: ['latin'], weight: '400', display: 'swap', variable: '--font-mono-family' });

export const metadata: Metadata = {
  title: "InstiBus Transit",
  description: "IIT Indore campus shuttle schedules and reservations.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const themeScript = `try { const saved = localStorage.getItem('instibus-theme'); const dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches; document.documentElement.classList.toggle('dark', dark); } catch { document.documentElement.classList.toggle('dark', window.matchMedia('(prefers-color-scheme: dark)').matches); }`;

  return (
    <html lang="en" suppressHydrationWarning className={`h-full antialiased ${heading.variable} ${sans.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full"><AnnouncementProvider>{children}</AnnouncementProvider></body>
    </html>
  );
}

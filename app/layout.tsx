import type { Metadata } from "next";
import "./globals.css";
import { Familjen_Grotesk, DM_Sans, DM_Mono } from "next/font/google";

const bodyFont = DM_Sans({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-body", display: "swap" });
const displayFont = Familjen_Grotesk({ subsets: ["latin"], weight: "700", variable: "--font-display", display: "swap" });
const numberFont = DM_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-numbers", display: "swap" });

const themeScript = `(function(){var theme=null;try{theme=localStorage.getItem('instibus-theme')}catch(e){}var dark=theme==='dark'||(theme!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',dark)})();`;

export const metadata: Metadata = {
  title: "InstiBus Transit",
  description: "IIT Indore campus shuttle schedules and reservations.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${bodyFont.variable} ${displayFont.variable} ${numberFont.variable} h-full antialiased`}>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}

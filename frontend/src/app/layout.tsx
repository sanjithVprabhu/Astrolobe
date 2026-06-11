import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "@/styles/globals.css";
import "@/styles/fonts.css";
import "@/styles/components.css";
import "@/styles/shells.css";
import { CommandPalette } from "@/components/CommandPalette";
import { NotificationCenter } from "@/components/NotificationCenter";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// The editorial italic clause (the second half of a display headline).
// Self-hosted via next/font/google so the browser never reaches Google.
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Astrolobe Console",
  description: "AI-native database console UI",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable}`}
    >
      <body>
        {children}
        {/* Global ⌘K command palette (client component). */}
        <CommandPalette />
        {/* Global notification drawer (client component). The Topbar's
            bell button carries a `data-notifications-trigger` attribute
            and opens this panel via document-level event delegation —
            the Topbar itself stays a server component. */}
        <NotificationCenter />
      </body>
    </html>
  );
}

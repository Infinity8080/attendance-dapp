import type { Metadata } from "next";

import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-500.css";
import "@fontsource/ibm-plex-sans/latin-600.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";

import "./globals.css";

export const metadata: Metadata = {
  title: "Attendance Ledger",
  description:
    "A blockchain attendance register for students and teachers. Built with Solidity, Foundry and Next.js.",
};

/**
 * The root layout stays free of wallet providers on purpose.
 * Only the (shell) routes load wagmi and RainbowKit, so the public landing
 * page can render on the server and ship almost no client JavaScript.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans">{children}</body>
    </html>
  );
}

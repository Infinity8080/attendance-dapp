import type { Metadata } from "next";

import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-700.css";
import "@fontsource/ibm-plex-mono/latin-400.css";

import "./globals.css";

export const metadata: Metadata = {
  title: "Attendance Ledger",
  description:
    "A class register that keeps every change. Students sign up, teachers mark the class, and nobody can edit a past day without leaving a note.",
};

/**
 * The root layout stays free of wallet providers on purpose.
 * Only the (shell) routes load wagmi and RainbowKit, so the public page
 * can render on the server and ship almost no client JavaScript.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}

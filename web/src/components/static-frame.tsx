import Link from "next/link";

import { cn } from "@/lib/utils";

const links = [
  { href: "#how", label: "How it works" },
  { href: "/admin", label: "Office" },
  { href: "/teacher", label: "Teacher" },
  { href: "/student", label: "Student" },
];

/** Header and footer for the public page. No wallet code loads here. */
export function StaticFrame({
  children,
  blockNumber,
  online,
}: {
  children: React.ReactNode;
  blockNumber: number;
  online: boolean;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-white/70 bg-white/55 backdrop-blur-xl backdrop-saturate-150 [box-shadow:inset_0_1px_0_hsl(0_0%_100%/0.65)]">
        <div className="page flex h-16 items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-lime ring-1 ring-black/10" />
            <span className="display text-[21px] leading-none">Attendance Ledger</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Pages">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-full px-3.5 py-2 text-[13px] text-muted-foreground transition-colors hover:bg-white/70 hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <Link
            href="/student"
            className="glass-ink inline-flex h-9 items-center rounded-full px-4 text-[13px] font-medium transition-opacity hover:opacity-90"
          >
            Open the app
          </Link>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-white/70 bg-white/40 backdrop-blur-md">
        <div className="page flex flex-wrap items-center gap-x-5 gap-y-2 py-6 text-[12px] text-muted-foreground">
          <span className="flex items-center gap-2">
            <span
              className={cn("h-1.5 w-1.5 rounded-full", online ? "bg-lime" : "bg-coral")}
            />
            {online ? `Chain running · block ${blockNumber.toLocaleString("en-US")}` : "Chain not running"}
          </span>
          <span className="ml-auto">Runs on your computer. Nothing leaves it.</span>
        </div>
      </footer>
    </div>
  );
}

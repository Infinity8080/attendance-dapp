import Link from "next/link";
import { registryAddress, registryChainId } from "@/lib/contract";
import { shortAddress } from "@/lib/format";

const links = [
  { href: "/", index: "00", label: "Ledger" },
  { href: "/admin", index: "01", label: "Admin" },
  { href: "/teacher", index: "02", label: "Teacher" },
  { href: "/student", index: "03", label: "Student" },
];

/** Header and footer for routes that do not load a wallet provider. */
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
      <header className="border-b border-ink/15">
        <div className="mx-auto flex max-w-[1180px] items-end justify-between gap-6 px-6 pb-4 pt-6">
          <Link href="/" className="group">
            <div className="flex items-center gap-2">
              <span className="inline-block h-1.5 w-1.5 rotate-45 bg-stamp" />
              <span className="rule-label">Proof of presence · Foundry local chain</span>
            </div>
            <span className="mt-2 block font-display text-[34px] leading-none tracking-[-0.01em] transition-colors group-hover:text-ink-soft">
              Attendance <span className="italic">Ledger</span>
            </span>
          </Link>

          <Link href="/student" className="btn">
            Open the app
          </Link>
        </div>

        <nav className="mx-auto max-w-[1180px] px-6" aria-label="Sections">
          <ul className="flex items-stretch border-t border-ink/10">
            {links.map((link) => {
              const active = link.href === "/";

              return (
                <li key={link.href} className="border-r border-ink/10">
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-2 px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.2em] transition-colors ${
                      active ? "bg-ink text-paper" : "text-ink-soft hover:bg-paper-deep hover:text-ink"
                    }`}
                  >
                    <span className={active ? "text-stamp" : "text-ink-faint"}>{link.index}</span>
                    <span>{link.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-[1180px] flex-1 px-6 py-10">{children}</main>

      <footer className="border-t border-ink/15">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-x-6 gap-y-2 px-6 py-4 font-mono text-[10px] uppercase tracking-[0.16em] text-ink-faint">
          <span>Chain {registryChainId}</span>
          <span className="hidden sm:inline">Registry {shortAddress(registryAddress, 6)}</span>
          {online ? <span>Block {blockNumber.toLocaleString("en-US")}</span> : null}
          <span className="ml-auto flex items-center gap-2">
            <span className={`h-1.5 w-1.5 rounded-full ${online ? "bg-ledger" : "bg-stamp"}`} />
            {online ? "Node online · read only" : "Node offline"}
          </span>
        </div>
      </footer>
    </div>
  );
}

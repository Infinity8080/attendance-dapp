"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useBlockNumber } from "wagmi";
import { registryAddress, registryChainId } from "@/lib/contract";
import { shortAddress } from "@/lib/format";
import { useIdentity, type Role } from "@/lib/role";

const links = [
  { href: "/", index: "00", label: "Ledger" },
  { href: "/admin", index: "01", label: "Admin" },
  { href: "/teacher", index: "02", label: "Teacher" },
  { href: "/student", index: "03", label: "Student" },
] as const;

const roleLabel: Record<Role, string> = {
  admin: "Administrator",
  teacher: "Teacher",
  student: "Student",
  guest: "No role",
};

function canOpen(href: string, role: Role): boolean {
  if (href === "/admin") return role === "admin";
  if (href === "/teacher") return role === "admin" || role === "teacher";
  if (href === "/student") return role === "student";
  return true;
}

export function SiteFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { role, isConnected } = useIdentity();
  const { data: blockNumber } = useBlockNumber({ watch: true });

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-ink/15 bg-paper/85 backdrop-blur-[3px]">
        <div className="mx-auto flex max-w-[1180px] items-end justify-between gap-6 px-6 pb-4 pt-6">
          <Link href="/" className="group">
            <div className="flex items-center gap-2">
              <span className="inline-block h-1.5 w-1.5 rotate-45 bg-stamp" />
              <span className="rule-label">Proof of presence · Foundry local chain</span>
            </div>
            <h1 className="mt-2 font-display text-[34px] leading-none tracking-[-0.01em] transition-colors group-hover:text-ink-soft">
              Attendance <span className="italic">Ledger</span>
            </h1>
          </Link>
          <WalletButton />
        </div>

        <nav className="mx-auto max-w-[1180px] px-6" aria-label="Sections">
          <ul className="flex items-stretch border-t border-ink/10">
            {links.map((link) => {
              const active = pathname === link.href;
              const allowed = isConnected && canOpen(link.href, role);

              return (
                <li key={link.href} className="border-r border-ink/10">
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-2 px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.2em] transition-colors ${
                      active
                        ? "bg-ink text-paper"
                        : "text-ink-soft hover:bg-paper-deep hover:text-ink"
                    }`}
                  >
                    <span className={active ? "text-stamp" : "text-ink-faint"}>{link.index}</span>
                    <span>{link.label}</span>
                    {allowed ? (
                      <span className="h-1 w-1 rounded-full bg-ledger" aria-label="you have access" />
                    ) : (
                      <span className="h-1 w-1 rounded-full bg-ink/15" aria-hidden />
                    )}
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
          {blockNumber !== undefined ? <span>Block {blockNumber.toLocaleString("en-US")}</span> : null}
          <span className="ml-auto flex items-center gap-2">
            <span
              className={`h-1.5 w-1.5 rounded-full ${isConnected && role !== "guest" ? "bg-ledger" : "bg-ink/25"}`}
            />
            {isConnected ? roleLabel[role] : "Wallet not connected"}
          </span>
        </div>
      </footer>
    </div>
  );
}

function WalletButton() {
  return (
    <ConnectButton.Custom>
      {({ account, chain, openAccountModal, openChainModal, openConnectModal, authenticationStatus, mounted }) => {
        const ready = mounted && authenticationStatus !== "loading";
        const connected = ready && account && chain;

        if (!ready) {
          return <div className="h-9 w-36 animate-pulse border border-ink/15 bg-ink/[0.04]" aria-hidden />;
        }

        if (!connected) {
          return (
            <button type="button" onClick={openConnectModal} className="btn">
              Connect wallet
            </button>
          );
        }

        if (chain.unsupported) {
          return (
            <button type="button" onClick={openChainModal} className="btn">
              Switch network
            </button>
          );
        }

        return (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={openChainModal}
              className="stamp border-ink/20 bg-paper-card text-ink-soft transition-colors hover:border-ink/50"
            >
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-ledger" />
              {chain.name}
            </button>
            <button
              type="button"
              onClick={openAccountModal}
              className="stamp border-ink bg-ink text-paper transition-colors hover:bg-ink-soft"
            >
              {account.ensName ?? shortAddress(account.address)}
            </button>
          </div>
        );
      }}
    </ConnectButton.Custom>
  );
}

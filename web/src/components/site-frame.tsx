"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { toast } from "sonner";
import { useAccount, useBlockNumber } from "wagmi";

import { Button } from "@/components/ui/button";
import { registryChainId } from "@/lib/contract";
import { shortAddress } from "@/lib/format";
import { useIdentity, type Role } from "@/lib/role";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Home" },
  { href: "/admin", label: "Office" },
  { href: "/teacher", label: "Teacher" },
  { href: "/student", label: "Student" },
] as const;

const roleLabel: Record<Role, string> = {
  admin: "Office account",
  teacher: "Teacher account",
  student: "Student account",
  guest: "Wallet not on the list",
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
  const { chainId } = useAccount();

  // Speak up when the wallet sits on the wrong network, and when it finds
  // the local chain again.
  const chainState = useRef<"off" | "ok" | "bad">("off");
  useEffect(() => {
    const state = !isConnected ? "off" : chainId === registryChainId ? "ok" : "bad";
    if (chainState.current !== state) {
      if (state === "bad") {
        toast.error("Wrong network. Switch your wallet to the local chain (31337).");
      } else if (chainState.current === "bad" && state === "ok") {
        toast.success("Connected to the local chain.");
      }
    }
    chainState.current = state;
  }, [isConnected, chainId]);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-white/70 bg-white/55 backdrop-blur-xl backdrop-saturate-150 [box-shadow:inset_0_1px_0_hsl(0_0%_100%/0.65)]">
        <div className="page flex h-16 items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-lime ring-1 ring-black/10" />
            <span className="display text-[21px] leading-none">Attendance Ledger</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Pages">
            {links.map((link) => {
              const active = pathname === link.href;
              const allowed = isConnected && canOpen(link.href, role);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] transition-colors",
                    active
                      ? "bg-white/75 font-medium text-foreground shadow-[inset_0_1px_0_hsl(0_0%_100%/0.6)]"
                      : "text-muted-foreground hover:bg-white/60 hover:text-foreground",
                  )}
                >
                  {link.label}
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      allowed ? "bg-lime" : "bg-border",
                    )}
                    aria-hidden
                  />
                </Link>
              );
            })}
          </nav>

          <WalletButton />
        </div>
      </header>

      <main className="page flex-1 py-10 sm:py-14">{children}</main>

      <footer className="border-t border-white/70 bg-white/40 backdrop-blur-md">
        <div className="page flex flex-wrap items-center gap-x-5 gap-y-2 py-5 text-[12px] text-muted-foreground">
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-lime" />
            {roleLabel[role]}
          </span>
          <span className="hidden sm:inline">Test chain {registryChainId}</span>
          {blockNumber !== undefined ? (
            <span className="hidden sm:inline">Block {blockNumber.toLocaleString("en-US")}</span>
          ) : null}
          <span className="ml-auto hidden sm:inline">
            Data resets when the local node restarts.
          </span>
        </div>
      </footer>
    </div>
  );
}

function WalletButton() {
  return (
    <ConnectButton.Custom>
      {({
        account,
        chain,
        openAccountModal,
        openChainModal,
        openConnectModal,
        authenticationStatus,
        mounted,
      }) => {
        const ready = mounted && authenticationStatus !== "loading";
        const connected = ready && account && chain;

        if (!ready) {
          return <div className="h-9 w-28 animate-pulse rounded-full bg-secondary" aria-hidden />;
        }

        if (!connected) {
          return (
            <Button size="sm" className="rounded-full px-4" onClick={openConnectModal}>
              Connect wallet
            </Button>
          );
        }

        if (chain.unsupported) {
          return (
            <Button size="sm" className="rounded-full px-4" onClick={openChainModal}>
              Switch network
            </Button>
          );
        }

        return (
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="hidden rounded-full sm:inline-flex"
              onClick={openChainModal}
            >
              <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-lime" />
              {chain.name}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full px-3.5 font-normal"
              onClick={openAccountModal}
            >
              {account.ensName ?? shortAddress(account.address)}
            </Button>
          </div>
        );
      }}
    </ConnectButton.Custom>
  );
}

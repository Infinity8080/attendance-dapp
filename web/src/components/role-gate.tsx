"use client";

import Link from "next/link";
import { useConnectModal } from "@rainbow-me/rainbowkit";

import { Button } from "@/components/ui/button";
import { useIdentity } from "@/lib/role";

/** Asks for a wallet and nothing else. */
export function ConnectGate({
  title = "Connect your wallet",
  body = "Your wallet is your name here. There is no password and no email.",
}: {
  title?: string;
  body?: string;
}) {
  const { openConnectModal } = useConnectModal();

  return (
    <div className="soft-card mx-auto max-w-[520px] p-10 text-center">
      <span className="mx-auto block h-2.5 w-2.5 rounded-full bg-lime ring-1 ring-black/10" />
      <h1 className="display mt-5 text-[32px] leading-tight">{title}</h1>
      <p className="mx-auto mt-3 max-w-[360px] text-[13px] leading-relaxed text-muted-foreground">
        {body}
      </p>
      <Button className="mt-6 rounded-full px-5" onClick={openConnectModal}>
        Connect wallet
      </Button>
      <p className="mt-4 text-[11px] text-muted-foreground">
        Use an account from the demo list in the readme.
      </p>
    </div>
  );
}

const needLabel = {
  admin: "office",
  teacher: "teacher",
} as const;

/** Blocks a page until the connected wallet holds the required role. */
export function RoleGate({
  need,
  children,
}: {
  need: keyof typeof needLabel;
  children: React.ReactNode;
}) {
  const identity = useIdentity();

  if (!identity.isConnected) {
    return <ConnectGate />;
  }

  if (identity.isLoading) {
    return <div className="soft-card mx-auto max-w-[560px] h-56 animate-pulse" />;
  }

  const allowed = need === "admin" ? identity.isAdmin : identity.isTeacher;

  if (!allowed) {
    return (
      <div className="soft-card mx-auto max-w-[560px] p-10">
        <span className="inline-flex items-center rounded-full bg-[hsl(3_100%_71%_/_0.24)] px-3 py-1 text-[11px] font-medium text-[hsl(3_66%_42%)]">
          Wrong account
        </span>
        <h1 className="display mt-5 text-[32px] leading-tight">
          This wallet is not a {needLabel[need]} account.
        </h1>
        <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
          Switch to the {needLabel[need]} account in your wallet. The page reads the role from
          the register, so it opens only for a wallet that holds it.
        </p>
        <div className="mt-6 flex gap-2">
          <Button asChild variant="outline" className="rounded-full">
            <Link href="/">Back to the start</Link>
          </Button>
          <Button asChild className="rounded-full">
            <Link href="/student">Go to my record</Link>
          </Button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

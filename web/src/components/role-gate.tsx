"use client";

import Link from "next/link";
import { useConnectModal } from "@rainbow-me/rainbowkit";
import { useIdentity } from "@/lib/role";
import { Panel } from "./ui";

const needLabel = {
  admin: "administrator",
  teacher: "teacher",
  student: "registered student",
} as const;

/** Blocks a page until the connected wallet holds the required role. */
export function RoleGate({
  need,
  children,
}: {
  need: keyof typeof needLabel;
  children: React.ReactNode;
}) {
  const { openConnectModal } = useConnectModal();
  const identity = useIdentity();

  if (!identity.isConnected) {
    return (
      <Panel className="p-10 text-center">
        <div className="mx-auto max-w-[440px]">
          <div className="rule-label">Wallet required</div>
          <h2 className="mt-3 font-display text-[32px] leading-none">Connect to prove who you are</h2>
          <p className="mt-3 text-[13px] leading-relaxed text-ink-soft">
            The register reads your role from the contract. There is no password and no email. The
            wallet address is the identity.
          </p>
          <button type="button" className="btn mt-7" onClick={openConnectModal}>
            Connect wallet
          </button>
        </div>
      </Panel>
    );
  }

  const allowed =
    need === "admin" ? identity.isAdmin : need === "teacher" ? identity.isTeacher : identity.isStudent;

  if (!allowed) {
    return (
      <Panel className="p-10">
        <div className="mx-auto max-w-[520px]">
          <div className="inline-block rotate-[-2deg] border-2 border-stamp/60 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.24em] text-stamp">
            Not on the list
          </div>
          <h2 className="mt-6 font-display text-[32px] leading-tight">
            This wallet is not a {needLabel[need]}.
          </h2>
          <p className="mt-3 text-[13px] leading-relaxed text-ink-soft">
            Switch to another account in your wallet, or ask an administrator to appoint this
            address. The contract rejected the read, so the page stays closed.
          </p>
          <Link href="/" className="btn btn-ghost mt-7">
            Back to the ledger
          </Link>
        </div>
      </Panel>
    );
  }

  return <>{children}</>;
}

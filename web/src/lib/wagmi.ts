"use client";

import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { injectedWallet } from "@rainbow-me/rainbowkit/wallets";
import { foundry } from "wagmi/chains";

/**
 * The app talks to a local Foundry node. Only the injected connector is enabled,
 * so no WalletConnect project id is needed to run the demo.
 *
 * EIP-6963 discovery stays on: every installed extension (MetaMask, Backpack,
 * Phantom, Rabby, ...) then shows up in the modal under its own name, and the
 * row connects to exactly that extension.
 */
export const wagmiConfig = getDefaultConfig({
  appName: "Attendance Ledger",
  projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ?? "local-anvil-demo",
  chains: [foundry],
  wallets: [
    {
      groupName: "Browser",
      wallets: [injectedWallet],
    },
  ],
  ssr: true,
});

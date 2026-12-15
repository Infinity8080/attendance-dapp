"use client";

import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { injectedWallet } from "@rainbow-me/rainbowkit/wallets";
import { foundry } from "wagmi/chains";

/**
 * The app talks to a local Foundry node. Only the injected connector is enabled,
 * so no WalletConnect project id is needed to run the demo.
 */
export const wagmiConfig = getDefaultConfig({
  appName: "Attendance Ledger",
  projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ?? "local-anvil-demo",
  chains: [foundry],
  wallets: [
    {
      groupName: "Local node",
      wallets: [injectedWallet],
    },
  ],
  ssr: true,
});

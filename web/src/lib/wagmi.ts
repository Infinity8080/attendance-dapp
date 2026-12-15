"use client";

import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { injectedWallet } from "@rainbow-me/rainbowkit/wallets";
import { foundry } from "wagmi/chains";

/**
 * The app talks to a local Foundry node. Only the injected connector is enabled,
 * so no WalletConnect project id is needed to run the demo.
 *
 * `multiInjectedProviderDiscovery: false` stops wagmi from adding one connector
 * per EIP-6963 announcement. Wallets that announce twice with the same id (for
 * example Backpack) then showed up twice in the modal and React warned about a
 * duplicate key. The single injected wallet covers every extension instead.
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
  multiInjectedProviderDiscovery: false,
  ssr: true,
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // `next dev` writes to its own folder, so a running dev server can never
  // fight with `next build` over .next.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",

  // Pull only the icons and helpers that a page uses.
  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "@hugeicons/react",
      "@hugeicons/core-free-icons",
    ],
  },

  // `next dev --turbopack` uses this block. `next build` uses the webpack
  // block below, so both paths must resolve the same optional modules.
  turbopack: {
    resolveAlias: {
      "@react-native-async-storage/async-storage": "./src/lib/empty.ts",
      "pino-pretty": "./src/lib/empty.ts",
    },
  },

  webpack: (config) => {
    // MetaMask SDK and WalletConnect import these optional modules. The browser
    // build never reaches them, so resolve both to an empty module.
    const optional = {
      "@react-native-async-storage/async-storage": false,
      "pino-pretty": false,
    };

    config.resolve.fallback = { ...config.resolve.fallback, ...optional };
    config.resolve.alias = { ...config.resolve.alias, ...optional };

    return config;
  },
};

export default nextConfig;

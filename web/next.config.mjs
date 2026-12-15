/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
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

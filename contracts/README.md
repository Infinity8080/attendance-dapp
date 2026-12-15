# Contracts

Foundry project for `AttendanceRegistry`.

```bash
forge build
forge test -vv
```

Deploy and seed against a local node:

```bash
anvil --host 127.0.0.1 --port 8545 --chain-id 31337
forge script script/Seed.s.sol:Seed --rpc-url http://127.0.0.1:8545 --broadcast
```

The scripts write `deployments/<chainId>.json`. `node ../scripts/sync.mjs` copies that file
and the compiled ABI into the Next.js app.

See the repository [README](../README.md) for the full walkthrough.

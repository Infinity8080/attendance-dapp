# Attendance Ledger

A blockchain attendance register for a college. An admin enrols students and appoints
teachers. A teacher opens a class session and signs the whole class in one transaction.
A student reads the record and sees every correction that ever touched it.

The chain is a local Foundry (Anvil) node. No testnet and no funds are needed.

| Layer | Choice |
| --- | --- |
| Contracts | Solidity 0.8.28, Foundry 1.5, OpenZeppelin AccessControl |
| Chain | Anvil, chain id 31337 |
| Frontend | Next.js 15 App Router, React 19, TypeScript, Tailwind |
| Wallet | RainbowKit 2 over wagmi 2 and viem 2 |
| Data | On chain only. No database. |

---

## Quick start

You need Foundry, Node.js 20 or newer, pnpm, and a browser wallet such as MetaMask.

```bash
git clone https://github.com/Infinity8080/attendance-dapp.git
cd attendance-dapp
make install
```

Then use three terminals, or two if you background the node.

```bash
# terminal 1 - the chain
make chain

# terminal 2 - deploy the contract and write demo data
make demo

# terminal 2 - the web app
make dev
```

Open <http://localhost:3000>.

`make demo` deploys a fresh contract, seeds it, and copies the address into
`web/src/lib/deployment.json`. Run it again after every Anvil restart, because Anvil
keeps its state in memory only.

`make install` also runs `git submodule update --init`. Run that command by hand if the
submodule folders are empty. The contracts need `forge-std` and `openzeppelin-contracts`
only; OpenZeppelin's own nested test libraries are not required.

---

## Demo accounts

Anvil prints ten funded accounts. The seed script uses them like this.

| # | Role | Address | Private key |
| --- | --- | --- | --- |
| 0 | Admin | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80` |
| 1 | Teacher | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d` |
| 2 | Teacher | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | `0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a` |
| 3 | Student | `0x90F79bf6EB2c4f870365E785982E1f101E93b906` | `0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6` |
| 4 | Student | `0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65` | `0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a` |
| 5 | Student | `0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc` | `0x8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba` |
| 6 | Student | `0x976EA74026E726554dB657fA54763abd0C3a0aa9` | `0x92db14e403b83dfe3df233f83dfa3a0d7096f21ca9b0d6d6b8d88b2b4ec1564e` |
| 7 | Student | `0x14dC79964da2C08b23698B3D3cc7Ca32193d9955` | `0x4bbbf85ce3377467afe5d46f804f221813b2bb87f24d81f60f1fcdbf7cbf4356` |
| 8 | Student | `0x23618e81E3f5cdF7f54C3d65f7FBc0aBf5B21E8f` | `0xdbda1821b80551c9d65939329250298aa3472ba22feea921c0cf5d620ea67b97` |
| 9 | Student | `0xa0Ee7A142d267C1f36714E4a8F75612F20a79720` | `0x2a871d0798f97d79848a013d4936a73bf4cc922c825d33c1cf7073dff6d409c6` |

These keys are public test keys. Never use them on a real network.

### MetaMask setup

1. Add a network. RPC URL `http://127.0.0.1:8545`, chain id `31337`, currency `ETH`.
2. Import a private key from the table.
3. Repeat for the other accounts you need. Give each account a clear name.

---

## Walkthrough for the review

1. **Admin.** Connect account 0. Open `/admin`. Register a new student, or appoint a teacher.
2. **Teacher.** Switch to account 1. Open `/teacher`. Create a session for today, slot 1.
3. **Mark.** Select the session. The sheet lists every enrolled student. Press `P` or `A`, then
   press **Save register**. One transaction writes the whole class.
4. **Correct.** Change one mark. Press **Save register** again. Open `/student` as account 3 and
   expand that row. The trail shows both values with the time and the wallet that wrote each one.
5. **Lock.** Press **Lock session** on the teacher page. Every further write now reverts with
   `SessionLocked`.
6. **Gate.** Open `/admin` as a student. The contract refuses the role and the page stays closed.

---

## Contract

`contracts/src/AttendanceRegistry.sol`

### Roles

- `ADMIN_ROLE` enrols students, appoints teachers, and can unlock any session.
- `TEACHER_ROLE` opens sessions and writes attendance.
- The deployer receives both the default admin role and `ADMIN_ROLE`.

### Data

| Struct | Fields |
| --- | --- |
| `Student` | `name`, `rollNo`, `registered`, `active`, `presentCount`, `markedCount` |
| `Session` | `subject`, `date` (UTC midnight), `slot`, `teacher`, `createdAt`, `open`, `presentCount`, `absentCount` |
| `Mark` | `present`, `timestamp`, `markedBy` |

### Why the teacher writes, not the student

A student-signed check-in needs one transaction per student and depends on a live network
window. It also lets a student hand a key to a friend. Here a single teacher transaction
covers the class, the gas cost stays flat, and presence cannot be forged from a browser.

The trade-off is honest: the teacher is trusted to submit the truth. The chain makes that
submission permanent and auditable, which is what the register needs.

### Corrections

`markBatch` never deletes. A write appends a `Mark` to the student's trail for that session.
`getMark` reads the last entry. `getTrail` returns every entry, in order. Counts move only
when a value actually changes, so the totals stay correct after any number of edits.

### Errors

`EmptyField`, `AlreadyRegistered`, `StudentNotRegistered`, `UnknownSession`,
`DuplicateSession`, `SessionLocked`, `NotSessionOwner`, `SameValue`, `InvalidRange`.

---

## Tests

```bash
make test
```

35 tests cover role checks, enrolment, duplicate sessions, locking, batch writes, edits that
keep history, and count integrity after many corrections.

```bash
cd contracts && forge test -vv --gas-report
```

---

## Public API

The landing page renders on the server. It reads the chain directly and needs no wallet.

```
GET /api/ledger
```

Returns the student count, every session, and the totals. A 503 status means the node is down.

---

## Project layout

```
.
├── contracts/
│   ├── src/AttendanceRegistry.sol
│   ├── test/AttendanceRegistry.t.sol
│   ├── script/Deploy.s.sol        # deploy only
│   ├── script/Seed.s.sol          # deploy + demo data
│   └── deployments/31337.json     # written by the scripts
├── web/
│   └── src/
│       ├── app/page.tsx           # server component, no wallet
│       ├── app/(shell)/           # routes that load wagmi + RainbowKit
│       ├── app/api/ledger/        # public read route
│       ├── components/
│       └── lib/                   # contract target, hooks, ABI
└── scripts/sync.mjs               # copies ABI and address into the web app
```

---

## Make targets

| Target | What it does |
| --- | --- |
| `make install` | Fetch submodules, build contracts, install web dependencies |
| `make chain` | Start Anvil on `127.0.0.1:8545` with chain id 31337 |
| `make demo` | Deploy, seed demo data, sync the web app |
| `make deploy` | Deploy an empty contract and sync |
| `make dev` | Start the Next.js dev server |
| `make test` | Run the Foundry suite |
| `make fmt` | Format the contracts |
| `make sync` | Re-copy the ABI and address only |
| `make clean` | Remove contract and web build output |

---

## The same commands without make

Run these from the repository root if you do not have `make`.

```bash
# one-time setup
git submodule update --init
(cd contracts && forge build)
(cd web && pnpm install)

# terminal 1 - the chain
(cd contracts && anvil --host 127.0.0.1 --port 8545 --chain-id 31337)

# terminal 2 - deploy, seed, sync
(cd contracts && forge script script/Seed.s.sol:Seed --rpc-url http://127.0.0.1:8545 --broadcast)
node scripts/sync.mjs

# terminal 2 - the web app
(cd web && pnpm dev)
```

Other tasks:

```bash
(cd contracts && forge test -vv)      # tests
(cd contracts && forge fmt)           # format
(cd contracts && forge build)         # compile only
node scripts/sync.mjs                 # re-copy ABI and address
(cd contracts && forge clean)         # remove build output
rm -rf web/.next                      # remove the Next.js build cache
```

To deploy an empty contract instead of the demo data, use `script/Deploy.s.sol:Deploy`
in place of `script/Seed.s.sol:Seed`.

If `forge` or `anvil` is not found, add the Foundry folder to `PATH` for the session:

```bash
export PATH="$PATH:$HOME/.config/.foundry/bin"
```

---

## Troubleshooting

**The page shows zeros and "the local chain did not answer".**
Anvil is not running. Start `make chain`, then `make demo`.

**The wallet shows "Switch network".**
MetaMask is on another chain. Switch to chain 31337.

**Every write reverts with an unknown account or a stale address.**
Anvil restarted, so the old contract is gone. Run `make demo` again.

**`Port 8545 is already in use`.**
An older Anvil is still running. Stop it, or run `make chain` on another port and start the
web app with `LEDGER_RPC_URL` pointed at it.

**The build fails with `ENOENT ... routes-manifest.json`.**
A dev server and a production build wrote to `.next` at the same time. Stop the dev server
before `pnpm build`.

**The dev server prints warnings about `pino-pretty` or `@react-native-async-storage`.**
These are optional imports inside the MetaMask and WalletConnect SDKs. The production build
stubs them. They do not affect behaviour.

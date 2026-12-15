# Attendance Ledger

A class register for a college. A student signs up with their own wallet. The office
approves the request. A teacher marks the whole room in one go. Every correction stays on
the record with the time and the account that made it.

The chain runs on your computer as a local Foundry node. No testnet and no funds are needed.

| Layer | Choice |
| --- | --- |
| Contracts | Solidity 0.8.28, Foundry 1.5, OpenZeppelin AccessControl |
| Chain | Anvil, chain id 31337 |
| Frontend | Next.js 15 App Router, React 19, TypeScript, Tailwind, shadcn/ui |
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

Then use two terminals.

```bash
# terminal 1 - the chain
make chain

# terminal 2 - deploy, seed, then start the app
make demo
make dev
```

Open <http://localhost:3000>.

`make demo` deploys a fresh contract, writes the demo data, and copies the address into
`web/src/lib/deployment.json`. Run it again after every Anvil restart, because Anvil keeps
its state in memory only.

`make install` also runs `git submodule update --init`. Run that command by hand if the
submodule folders are empty. The contracts need `forge-std` and `openzeppelin-contracts`
only; OpenZeppelin's own nested test libraries are not required.

---

## Demo accounts

Anvil prints ten funded accounts. The seed script uses them like this.

| # | Role | Address | Private key |
| --- | --- | --- | --- |
| 0 | Office | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80` |
| 1 | Teacher | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d` |
| 2 | Teacher | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | `0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a` |
| 3 | Student | `0x90F79bf6EB2c4f870365E785982E1f101E93b906` | `0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6` |
| 4 | Student | `0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65` | `0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a` |
| 5 | Student | `0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc` | `0x8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba` |
| 6 | Student | `0x976EA74026E726554dB657fA54763abd0C3a0aa9` | `0x92db14e403b83dfe3df233f83dfa3a0d7096f21ca9b0d6d6b8d88b2b4ec1564e` |
| 7 | Student | `0x14dC79964da2C08b23698B3D3cc7Ca32193d9955` | `0x4bbbf85ce3377467afe5d46f804f221813b2bb87f24d81f60f1fcdbf7cbf4356` |
| 8 | Student | `0x23618e81E3f5cdF7f54C3d65f7FBc0aBf5B21E8f` | `0xdbda1821b80551c9d65939329250298aa3472ba22feea921c0cf5d620ea67b97` |
| 9 | Free | `0xa0Ee7A142d267C1f36714E4a8F75612F20a79720` | `0x2a871d0798f97d79848a013d4936a73bf4cc922c825d33c1cf7073dff6d409c6` |

Accounts 3 to 8 are enrolled at seed time. Account 9 is left free on purpose: use it to run
the sign-up path from start to finish.

The seed script also leaves one request waiting from the wallet
`0x6E9972213BF459853FA33E28Ab7219e9157C8d02`, so the office page has work to show.

These keys are public test keys. Never use them on a real network.

### MetaMask setup

1. Add a network. RPC URL `http://127.0.0.1:8545`, chain id `31337`, currency `ETH`.
2. Import a private key from the table.
3. Repeat for the other accounts you need. Give each account a clear name.

---

## Walkthrough for the review

Every write answers with a toast, so the pages stay quiet and the result is always visible.

1. **A student signs up.** Import account 9 into the wallet (the free one). Open `/student`.
   Type a name and a roll number. Press **Send request**. The page shows the request waiting.
2. **The office approves.** Switch to account 0. Open `/admin`. The request sits at the top
   under *Sign-up requests*. Press **Approve**.
3. **The student sees the record.** Switch back to account 9. `/student` notices the
   approval on its own and opens the record with the counts, the subject breakdown, and the
   class list.
4. **A teacher marks the class.** Switch to account 1. Open `/teacher`. Open a class for
   today, morning session. Its sheet opens right away, with everyone already present. Press
   `A` for who is away, then press **Save the class**.
5. **A correction keeps both values.** Change one mark and save again. On `/student`, tap
   that class row. The history shows both entries with the time and the account behind each.
6. **A locked class stops new marks.** Press **Lock class** on the teacher page. A further
   save is refused.
7. **A wrong account gets nothing.** Open `/admin` as a student wallet. The page stays closed.

---

## Contract

`contracts/src/AttendanceRegistry.sol`

### Roles

- `ADMIN_ROLE` approves sign-ups, enrols students by hand, and appoints teachers.
- `TEACHER_ROLE` opens classes and writes attendance.
- The deployer receives both the default admin role and `ADMIN_ROLE`.

### Sign-up path

| Step | Who calls it | What happens |
| --- | --- | --- |
| `requestRegistration(name, rollNo)` | the student wallet | stores a pending request. No student record is made. |
| `approveRegistration(wallet)` | the office | makes the student record from the stored name and roll number |
| `rejectRegistration(wallet)` | the office | marks the request rejected. The student may ask again. |

`registerStudent(wallet, name, rollNo)` still exists in the contract for the case where a
student cannot connect, and `addTeacher` appoints a teacher. The office page does not show
them: the demo setup pre-assigns both teachers and self sign-up covers the rest. Call them
from the CLI if you need them:

```bash
cast send $REGISTRY "addTeacher(address)" 0xTeacherWallet \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
  --rpc-url http://127.0.0.1:8545
```

### Data

| Struct | Fields |
| --- | --- |
| `RegistrationRequest` | `name`, `rollNo`, `requestedAt`, `status` (none, pending, approved, rejected) |
| `Student` | `name`, `rollNo`, `registered`, `active`, `presentCount`, `markedCount` |
| `Session` | `subject`, `date` (UTC midnight), `slot`, `teacher`, `createdAt`, `open`, `presentCount`, `absentCount`. The contract keeps a slot number; the pages show it as a named session: morning, midday, afternoon or evening. |
| `Mark` | `present`, `timestamp`, `markedBy` |

### Why the teacher writes, not the student

A student-signed check-in needs one transaction per student and depends on a live network
window. It also lets a student hand a key to a friend. Here a single teacher transaction
covers the class, the gas cost stays flat, and presence cannot be forged from a browser.

The trade-off is honest: the teacher is trusted to submit the truth. The chain makes that
submission permanent and auditable, which is what the register needs.

### Corrections

`markBatch` never deletes. A write appends a `Mark` to the student's history for that class.
`getMark` reads the last entry. `getTrail` returns every entry, in order. Counts move only
when a value actually changes, so the totals stay correct after any number of edits.

The office can also correct a class when the marking teacher is unavailable: `ADMIN_ROLE`
passes the marking guard, and the trail records the office account as the author of the
new entry. Teacher, office, and student all see who wrote what.

### Cost

Gas measured with `forge test --gas-report` on the contract, unit by unit:

| Call | Gas (avg) | Gas (max in tests) | When |
| --- | --- | --- | --- |
| `requestRegistration` | 131,530 | 162,874 | student sends a sign-up |
| `approveRegistration` | 91,944 | 136,261 | office admits one student |
| `openSession` | 127,023 | 140,951 | teacher opens one class |
| `markBatch` | 103,714 | 209,263 | one save for the whole class |
| `markAttendance` | 97,481 | 130,651 | one student, first write |
| `setSessionOpen` | 32,050 | 35,138 | lock or unlock |

Each additional student in a `markBatch` adds about 100,000 gas, which is one trail write.
A 30-student class costs roughly 3.1 million gas in one transaction, about 10% of a 30M
block. At 30 gwei and ETH at $3,000 that is about $280 on Ethereum mainnet; a few cents on
an L2 (Layer 2) or testnet, and zero on the local chain. The attendance literature has no
per-mark gas table at all; the nearest published figure is 76,449 gas per record in an
employee system (Absenin, 2024).

### Errors

`EmptyField`, `AlreadyRegistered`, `AlreadyPending`, `NoPendingRequest`,
`StudentNotRegistered`, `UnknownSession`, `DuplicateSession`, `SessionLocked`,
`NotSessionOwner`, `SameValue`, `InvalidRange`.

---

## Tests

```bash
make test
```

50 tests cover roles, sign-up and approval, duplicate requests, enrolment, duplicate
classes, locking, batch writes, corrections that keep history, and count integrity after
many edits.

```bash
cd contracts && forge test -vv --gas-report
```

---

## Pages

| Route | Who | What it does |
| --- | --- | --- |
| `/` | anyone | the public view of the register, no wallet needed |
| `/admin` | office | sign-up requests, students, teachers |
| `/teacher` | teacher | open a class, mark the room, lock the class |
| `/student` | student | sign up, then read the record and its history |

The public page renders on the server and reads the chain directly. The three account pages
load the wallet library, because they sign transactions.

`GET /api/ledger` returns the same public numbers as JSON. A 503 status means the node is
down.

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
│   ├── src/app/page.tsx           # public page, no wallet code
│   ├── src/app/(shell)/           # routes that load wagmi + RainbowKit
│   ├── src/app/api/ledger/        # JSON view of the register
│   ├── src/components/ui/         # shadcn/ui primitives
│   ├── src/components/kit.tsx     # page headers, stats, pills, meters
│   ├── src/components/reactbits/  # React Bits pieces: Aurora, Counter, Stepper, Spotlight Card, Shiny Text
│   └── src/lib/                   # contract target, hooks, ABI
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
rm -rf web/.next web/.next-dev        # remove the Next.js caches
```

To deploy an empty contract instead of the demo data, use `script/Deploy.s.sol:Deploy`
in place of `script/Seed.s.sol:Seed`.

If `forge` or `anvil` is not found, add the Foundry folder to `PATH` for the session:

```bash
export PATH="$PATH:$HOME/.config/.foundry/bin"
```

---

## Speed notes

- The dev server runs Turbopack and writes to `web/.next-dev`. A production build writes to
  `web/.next`, so the two never overwrite each other.
- No page polls on a timer, except the student waiting card. It checks the office list
  every four seconds until the approval lands, then stops. Every other page reads once,
  and a confirmed write clears the query cache.
- Only the public page renders on the server. It ships no wallet code.
- The hero aurora is one WebGL canvas. It stops drawing when it scrolls out of view, when
  the tab is hidden, or when the system asks for reduced motion.
- The home page ships no animation library. Every motion component is dependency free
  except the step-through, which pulls three icons from `@hugeicons/core-free-icons`.

---

## Credits

The public page uses four pieces from [React Bits](https://reactbits.dev) by David Haz:
the Aurora hero background, the Counter odometer behind every stat, the Stepper under
"How it works", and the Spotlight Card hover on the role cards. They are vendored under
`web/src/components/reactbits/` and used under the MIT + Commons Clause license. The
notice sits at the top of each file.

---

## Troubleshooting

**The page shows zeros.** Anvil is not running. Start `make chain`, then `make demo`.

**The wallet shows "Switch network".** MetaMask is on another chain. Switch to chain 31337.

**Every write fails with an unknown account or a stale address.** Anvil restarted, so the
old contract is gone. Run `make demo` again.

**`Port 8545 is already in use`.** An older Anvil is still running. Stop it, or start the
node on another port and set `LEDGER_RPC_URL`.

**A student cannot sign up.** The wallet needs gas. Use one of the Anvil accounts, which
arrive funded.

**The build fails with `ENOENT ... routes-manifest.json`.** An older dev server and a build
wrote to the same folder. Pull the current version: the two now use separate folders.

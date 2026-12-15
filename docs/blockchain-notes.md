
# Blockchain Attendance Crash Course

**The system in five lines:**
- The app records class attendance on an Ethereum blockchain that runs on your own computer.
- A Solidity contract named `AttendanceRegistry` stores students, class sessions, and the full edit trail of every mark.
- Three roles share the work: the office approves and enrols, teachers open classes and mark students, students join with their own wallet.
- A Next.js web app reads data from the chain and sends transactions through the teacher or admin wallet.
- A local Anvil node keeps the demo free, fast, and easy to reset.

---

## 1. How a blockchain works

### Blocks and hashes

A blockchain is a shared ledger (a record of data) that many computers hold at the same time. The data is grouped into **blocks**. Each block holds:

| Part | Meaning |
|---|---|
| Transactions | The writes of that block, for example a mark or a registration |
| Timestamp | The time when the block was added |
| Header | A small summary with the block number and the link to the last block |

A **hash** is the output of a hash function. A hash function turns any data into a short string of fixed length. The same input always gives the same output. Change one letter in the input and the output changes completely. Ethereum uses the `keccak256` hash function.

### The chain link

Each block header stores the hash of the block before it. This makes a chain:

```
Block 40        Block 41        Block 42
[data, hash] <- [data, hash(40)] <- [data, hash(41)]
```

Suppose someone edits one mark in Block 40. The data of Block 40 changes, so the hash of Block 40 changes. Block 41 no longer points to the new hash, so the link breaks. Every node rejects the broken chain. This is why history is hard to change: you must re-do every block after the edit, and every node must accept your new version.

### Nodes and decentralization

A **node** is a computer that keeps a full copy of the chain and checks every transaction. Ethereum has thousands of nodes. No single company owns them. This is **decentralization**. If one node fails or lies, the others outvote it. To rewrite history, an attacker must control most nodes at the same time. With thousands of independent nodes, that is not realistic.

### Consensus

Consensus is the rule set that lets all nodes agree on the next block. In **Proof of Work (PoW)**, used by Bitcoin, nodes burn electricity to solve a hard number puzzle; the first node with a valid answer adds the block, and the waste of energy makes attacks too expensive. In **Proof of Stake (PoS)**, nodes lock money (their *stake*) as a promise of honest work; the protocol picks a staker to propose each block, and a staker that cheats loses part of the stake. Ethereum runs PoS since 2022. Anvil, our local node, is a single node, so consensus is not needed: Anvil accepts each valid transaction at once.

---

## 2. Ethereum specifics

### Accounts

Ethereum has two kinds of accounts:

| Kind | Name | Has code? | Controlled by | Example in this project |
|---|---|---|---|---|
| **EOA** (Externally Owned Account) | A user account | No | A private key held by a person | The office wallet, teacher wallets, student wallets |
| Contract account | A smart contract | Yes | Its own code | `AttendanceRegistry` |

### Keys and addresses

- A **private key** is a secret number of 256 bits. Only the owner knows it.
- A **public address** is a 20-byte string derived from the private key. People share the address; nobody shares the key.
- A signature made with the private key proves that the owner of that address sent the message.
- The Anvil demo keys are public test keys. You can use them only on a test chain.

### Transactions

A transaction is a signed request to change the chain:

| Field | Meaning |
|---|---|
| `from` | The sender address (from the signature, not written by hand) |
| `to` | The target address, empty when you create a contract |
| `data` | The function name and its arguments, encoded as bytes |
| `value` | ETH (Ether, the coin of Ethereum) sent with the call |
| `nonce` | A counter of the transactions sent by this account |
| `gas limit` | The most work you allow for this transaction |
| fee fields | The price per gas unit you accept to pay |
| signature | Proof that the holder of the private key approves this exact content |

### Nonces and signatures

The nonce starts at 0 and grows by one with each transaction. Each nonce must be used exactly once and in order. This stops a **replay attack**: someone copies your signed transaction and sends it again. The node sees a used nonce and rejects the copy.

A signature proves three things:
1. The holder of the private key made this transaction.
2. Nobody changed the content after the signature.
3. The sender cannot deny it later. This is called non-repudiation.

---

## 3. Smart contracts

A smart contract is a program stored on the chain at its own address. Once deployed, anyone can call its functions. Nobody can change the code of a deployed contract.

Key points:

- **Deterministic execution.** Every node runs the same function with the same input and gets the same result. This is why all nodes agree on the state without asking each other.
- **EVM (Ethereum Virtual Machine).** The EVM is the virtual computer that runs contract code on every node. Solidity compiles to EVM bytecode (a compact machine-readable form).
- **ABI (Application Binary Interface).** The ABI is a description of the contract: function names, argument types, and events. The web app uses the ABI to encode a call like `markBatch` into bytes for the `data` field, and to decode the returned values.
- **Events.** An event is a log entry that a contract writes during a transaction. Logs are cheaper than storage, and the UI (User Interface) can filter them. Our contract emits `AttendanceMarked`, `SessionOpened`, and others. Events form the audit trail visible to tools.
- **Revert.** A function can stop with an error. When it reverts, all state changes of the transaction are undone, but the gas spent up to that point is lost. The chain keeps the failed call in history. Our contract reverts with named errors, for example `DuplicateSession`, `SessionLocked`, `SameValue`.

---

## 4. Solidity basics — the real contract

Solidity is the language of the contract. Our contract is `contracts/src/AttendanceRegistry.sol`, version 0.8.28. Here are the building blocks:

| Solidity feature | Meaning | In our contract |
|---|---|---|
| Contract | One deployable program | `contract AttendanceRegistry is AccessControl` |
| State variable | A value stored on the chain between calls | `_sessions`, `_trails`, `_requests` |
| Mapping | A key-to-value table, like a dictionary | `mapping(address => Student)` |
| Struct | A group of named fields | `Student`, `Session`, `Mark` |
| Array | An ordered list | `_studentList`, `Mark[]` |
| Function visibility | Who may call a function | see below |
| Modifier | A check that runs before the function body | `onlyRole(ADMIN_ROLE)` |
| Custom error | A named, cheap failure message | `DuplicateSession`, `SessionLocked` |
| Event | A log entry for the UI and for audit | `AttendanceMarked` |

Visibility types: `public` (anyone, inside and outside), `external` (only outside callers), `internal` (this contract and child contracts), `private` (only this contract). A `view` function only reads state and costs no gas when called off-chain.

### Roles with OpenZeppelin AccessControl

OpenZeppelin is a reviewed, widely tested contract library. Its `AccessControl` module gives named roles. Our contract has two:

| Role | Holder | Powers |
|---|---|---|
| `ADMIN_ROLE` | The office | Approves sign-ups, enrols students, appoints teachers, can correct any class |
| `TEACHER_ROLE` | A teacher | Opens sessions and marks students |

The deployer holds `ADMIN_ROLE` at start. The office then grants `TEACHER_ROLE` with `addTeacher`. Why roles and not one owner? One owner cannot share work safely; roles let the office give each teacher only the teacher power, and remove it later. Each check is one line:

```solidity
function approveRegistration(address student) external onlyRole(ADMIN_ROLE) { ... }
function openSession(string calldata subject, uint64 date, uint8 slot)
    external onlyRole(TEACHER_ROLE) returns (uint256 sessionId) { ... }
```

### Sessions and the mark trail

A session is one class period. The contract computes a hash key from subject, date, and slot, so the same class cannot open twice:

```solidity
bytes32 key = keccak256(abi.encode(subject, date, slot));
if (_sessionKey[key] != 0) revert DuplicateSession();
_sessionKey[key] = sessionId + 1; // session 0 is valid, so the map stores id + 1
```

Every mark appends one entry to a trail. There is no update and no delete:

```solidity
struct Mark {
    bool present;
    uint64 timestamp;
    address markedBy;
}

mapping(uint256 sessionId => mapping(address student => Mark[])) private _trails;

// inside _mark:
trail.push(Mark({present: present, timestamp: uint64(block.timestamp), markedBy: msg.sender}));
emit AttendanceMarked(sessionId, student, present, trail.length, msg.sender);
```

The last entry of the trail is the current value. A correction adds a new entry and keeps the old one, so the record is auditable. Counters (`presentCount`, `absentCount`) adjust on each change and stay correct across edits.

### One save, one transaction

`markBatch` writes the whole class in a single call. It takes two lists: the present students and the absent students. The transaction is atomic: either every mark lands, or nothing lands. Ids that already hold the requested value are skipped, not reverted. A single student edit uses `markAttendance`, which reverts on `SameValue` to stop pointless writes.

---

## 5. Gas

| Term | Meaning |
|---|---|
| Gas | A unit that measures the work a transaction does |
| Gas limit | The cap you set: the most work you allow |
| Gas used | The work actually done; you pay for this, unused limit returns to you |
| gwei | A price unit: 1 ETH = 1,000,000,000 gwei |
| Out of gas | The used gas reached the limit; the call reverts and you lose the gas spent |

Gas exists for two reasons. First, it stops spam and infinite loops: useless work costs money. Second, it pays the node operators who run the network.

What makes a transaction expensive:

- **Storage writes cost most.** A new storage word costs about 20,000 gas; an update of an existing word costs about 5,000. This is why `markBatch` is efficient: one transaction carries the fixed cost once, instead of once per student.
- Computation is cheap. Reading is free off-chain.
- Every transaction has a base cost of 21,000 gas plus a small cost per byte of input data.

On a real network you pay ETH per gas, at a network-set base price plus a tip. Our demo runs on a local Anvil chain where the base price is about zero, so gas is free and tests run without a wallet balance worry. If the demo ran on a public test chain, each class save would still cost only a tiny fraction of a cent.

---

## 6. How this app is built

### Contract side: Foundry

Foundry is a toolkit for Ethereum development. It ships three tools:

| Tool | Job |
|---|---|
| `forge` | Compiles, runs tests, and runs deployment scripts |
| `cast` | Sends transactions and calls from the command line |
| `anvil` | Runs a local Ethereum node for development |

Project layout:

| Path | Content |
|---|---|
| `contracts/src/AttendanceRegistry.sol` | The contract (the single source of truth) |
| `contracts/test/AttendanceRegistry.t.sol` | The test suite: 50 tests that cover roles, sessions, marks, corrections, and the request flow |
| `contracts/script/Seed.s.sol` | Deploys the contract and fills it with demo data |
| `contracts/deployments/31337.json` | The deployed address and the chain id, written by the seed script |

Commands: `forge test -vv` runs the tests with named traces. `forge script script/Seed.s.sol:Seed --rpc-url http://127.0.0.1:8545 --broadcast` deploys and seeds.

### Web side: Next.js, wagmi, viem

| Part | Role |
|---|---|
| Next.js 15 (App Router) | The React web framework; routes live in `web/src/app/` |
| TypeScript | Adds types to JavaScript, so the compiler catches mistakes early |
| Tailwind + shadcn/ui | Styles and ready-made UI components (buttons, tables, dialogs) |
| wagmi | React hooks for Ethereum |
| viem | The Ethereum library under wagmi; it encodes calls and parses results |
| RainbowKit | The ready-made "Connect Wallet" modal |

The app uses three wagmi hooks in a pattern:

1. `useWriteContract` sends a write, for example `markBatch`. The wallet opens, the user checks and signs.
2. `useWaitForTransactionReceipt` waits until the block includes the transaction, then reports success or failure.
3. `useReadContract` reads state, for example `getTrail`, `getStudents`, `getSessions`.

Every call needs the contract address and the ABI. The sync script copies both from the contracts folder into `web/src/lib/`, so the UI always points at the current deployment.

### How the wallet talks to the node

The wallet talks JSON-RPC (a remote procedure call protocol that sends JSON text over HTTP). One request per action: `eth_sendRawTransaction` to submit a signed transaction, `eth_getTransactionReceipt` to wait for a result, `eth_call` to read state. The wallet signs locally with the private key; the key never leaves the wallet.

---

## 7. How it runs

You need two terminals:

| Terminal | Command | What happens |
|---|---|---|
| 1 | `make chain` | Starts Anvil on `127.0.0.1:8545`, chain id 31337, and prints ten funded accounts with their private keys |
| 2 | `make demo` | Runs the seed script: deploys the contract, adds 2 teachers, enrols 6 students, opens sessions in 3 subjects, marks a class, corrects one mark, and leaves one student request pending; then `scripts/sync.mjs` copies the ABI and address into `web/src/lib/` |
| 2 (again) | `make dev` | Starts the Next.js app on `localhost:3000` |

MetaMask is a browser wallet. Set it up once:

1. Add a custom network: RPC `http://127.0.0.1:8545`, chain id `31337`, currency ETH.
2. Import two or more Anvil accounts with the printed private keys (one office, one teacher, one student).

Note the address book after `make demo`: account 0 is the office, accounts 1 and 2 are teachers, accounts 3 to 8 are enrolled students, and one seeded wallet waits for approval.

---

## 8. The user flow end to end

1. **Student joins.** The student connects the wallet and sends name and roll number with `requestRegistration`. The contract stores a pending request. This call reverts if the wallet is already registered or already pending.
2. **Office approves.** The admin page lists pending requests. The office sends `approveRegistration(student)`, and the contract enrols the wallet. The office can also reject a request; a rejected student may ask again.
3. **Teacher opens a class.** The teacher sends `openSession(subject, date, slot)`. The contract creates a session id and returns it. A second teacher who tries the same subject, date, and slot gets `DuplicateSession`.
4. **Teacher marks.** The teacher selects present and absent students. One save sends one `markBatch` transaction. The wallet shows the details; the user signs; the block includes it.
5. **Correction.** The teacher changes a student and saves again. `markBatch` appends a new trail entry with a new timestamp and the writer address. The old entry stays. The office can correct any class when the marking teacher is away.
6. **Student reads.** The student page calls view functions: `getStudent`, `studentStats`, `getSessions`, `getTrail`. Every value comes from the chain. No database holds the truth; the UI is a window on the chain.

---

## 9. Revision: 15 questions

| Question | Answer |
|---|---|
| What is a block? | A group of transactions with a timestamp and the hash of the block before it. |
| Why is old data hard to change? | Any edit changes the hash, breaks the link to the next block, and all nodes reject the broken chain. |
| What does a signature prove? | The holder of the private key approved exactly this content, and the sender cannot deny it. |
| Why does a transaction need a nonce? | It orders transactions and stops a replay: a copy has a used nonce and the node rejects it. |
| What is gas? | A unit that measures transaction work; you pay gas times a price in gwei. |
| What is the difference between gas limit and gas used? | The limit is the cap you set; the used amount is what you actually pay for, and unused limit returns. |
| Why can nobody edit a mark? | The contract has no update or delete; a change appends a new trail entry and the old entry stays. |
| What happens when two teachers mark the same class? | Both work on the same session id; every mark appends to the trail, and the last entry per student is the current value. |
| How does a correction work? | A new entry with a new timestamp and writer address is appended; the trail shows the full history. |
| What is the ABI? | The description of the contract functions and events, used to encode calls and decode results. |
| What happens when a transaction reverts? | All state changes are undone, the gas spent is lost, and the error name returns to the caller. |
| Why does the contract use roles instead of one owner? | Many people must share work with different powers, and the office can grant or remove each role. |
| What does `make demo` do? | It deploys the contract, seeds demo data, and copies the ABI and address into the web app. |
| How does the web app read data from the chain? | It calls view functions with `useReadContract` over JSON-RPC; reads are free and need no gas. |
| Why does the demo run on a local chain where gas is free? | Anvil gives instant blocks, free gas, and repeatable demo data, so the review shows the app, not the network fees. |

If you can answer every question in this table, you are ready to defend the project.

---

## 10. How this project differs from the published papers

Researchers compared this design with the published blockchain attendance literature
(SAAP 2023; Dongre and Verma 2020; BrWeb3 2026; BIOTC 2025; STAMP 2024; Absenin 2024;
Meyliana 2021; the Rustemi survey 2023). The papers share five weak points. This project
fixes them in its contract and pages. The table lists each weak point, what the papers do,
and what this project does instead.

| Weak point in the papers | What the papers do | What this project does |
|---|---|---|
| Wrong marks are permanent or edited in silence | Meyliana 2021: records "cannot be changed or updated forever". B-Education 2025: teachers edit grades with no trail. | A write never deletes. A correction appends a trail entry with the time and the writer address. `getTrail` shows every entry. |
| No cost numbers | Attendance papers stop at "did not exceed the gas limit" on a local simulator. | The readme carries a measured gas table per call, and the per-student and per-class math. |
| A hidden database holds the truth | The common pattern stores records off chain and only a hash on chain. Published critique: "the system still relies on centralized off-chain storage servers". | No database exists. Every student, session, and mark is on chain. The public page reads the chain directly. |
| Students cannot see their own data | Meyliana 2021: "there is no wallet created so that students cannot see the simulation's results". | The student page reads the chain with the student wallet, including the full correction trail. The public page shows the register to everyone. |
| One admin writes everything | The common pattern is one `Ownable` admin who registers all users and pays all fees. | Two roles with OpenZeppelin `AccessControl`. The office approves sign-ups and manages the roster. Teachers open and mark classes. A self sign-up path with an office approval queue starts the lifecycle. |
| Biometric data on chain or in a central store | Face systems keep templates centrally; a study prices one million templates on chain at about $49,000. The GDPR "right to be forgotten" conflicts with immutability. | No biometric is collected. Nothing sensitive exists to leak. |

Two more differences are small but visible:

- **Cost model.** Papers mark per student, so cost grows per student and every student
  wallet must sign. `markBatch` writes the whole class in one transaction. The cost per
  class stays flat in transaction count, and no student wallet signs anything.
- **An honest trade-off.** No paper connects the cost of presence verification to the
  trust it grants the teacher. This project states it in the readme: the teacher is
  trusted to submit the truth, and the chain makes that submission permanent and
  auditable.

### What stays open here

| Open problem | Why |
|---|---|
| The teacher is the source of truth | The chain cannot check that the entry was true. A dishonest teacher can mark an absent student present. |
| No presence proof | No geofence, beacon, or liveness check. Deliberate: they cost money, privacy, or both. |
| The roster is public | Names, roll numbers, and marks are readable by anyone with RPC access. |
| Demo scale | 50 contract tests, no formal audit, no mainnet measurement. |

Read the weak points as the research summary. Read the table in section 10 as the answer
to "what is new here": this project hardens the record layer, and states its trade-off
in plain words.

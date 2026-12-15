# Blockchain and Ethereum: the full course behind the attendance project

This course assumes zero knowledge. It builds every idea from the problem it solves. All
examples are real: they come from this project, this contract, and this chain. Read it top
to bottom. Worked numbers appear throughout, and section 18 turns the material into
questions you can answer in a review.

**The project in five lines**

- The app records class attendance on an Ethereum blockchain that runs on your own computer.
- A Solidity contract named `AttendanceRegistry` stores students, class sessions, and the
  full edit trail of every mark.
- Three roles share the work: the office approves and enrols, teachers open classes and
  mark students, students join with their own wallet.
- A Next.js web app reads data from the chain and sends transactions through the wallet.
- A local Anvil node keeps the demo free, fast, and easy to reset.

---

## Part 1 — The problem this technology solves

Start with the problem, not the technology.

A college keeps an attendance register. Who can edit it? Whoever holds the file or the
admin panel. That person can change yesterday's entry and nobody can prove it. Put the
register in a shared spreadsheet and it gets worse: many editors, no history, no proof.
Put it in a company database and you get one guarantee: the company says the data is
correct. You must trust the company.

The core problem is **shared truth without a trusted owner**. Many parties who do not
fully trust each other need one record, and they need proof that the record was never
silently changed.

A blockchain is the engineering answer. The rules:

1. Every change is a signed message from a known identity.
2. Every change is copied to many computers at once.
3. Every change links to the previous history by a fingerprint, so old data cannot be
   edited without the edit becoming visible.

That is the whole idea. Everything else in this course is detail.

In this project: the office, the teachers, and every student hold copies of the same
register. A teacher cannot quietly fix yesterday's numbers. An office cannot quietly add
a student the teachers never saw. The record layer does not lie.

---

## Part 2 — Hashes: the fingerprint of data

A **hash function** takes input of any size and returns a short, fixed-size string called
the **hash**. Ethereum uses `keccak256`, which always returns 32 bytes, written as 64 hex
characters. Hex is base-16 notation; digits run from 0 to 9 and then a to f.

Real output from this project's tooling (`cast keccak "..."`):

```text
keccak256("Attendance Ledger")
0x4b45f9d14f47cda39a541be9a646bf8a88355e910897e65173a2081614aa1305

keccak256("Alice was present")
0x53d2cad6688665d81d3f32063ffcd44932d3ecd61002947ec959165b282d9c00

keccak256("Alice was presen")          <- one letter removed
0x849f1e4480fd73fd8dd6b44f269c1ae15fe1e95efe0cf55a6ab6df0bcaca2cc8
```

Look at the last two. The inputs differ by one letter. The outputs share no pattern. This
is the **avalanche effect**: one changed bit flips about half of the output bits.

Properties that make hashes useful:

| Property | Meaning | Why you care here |
| --- | --- | --- |
| Deterministic | Same input, same output, always, on any computer | A mark hashed on the teacher's laptop matches on every node |
| One-way (pre-image resistance) | You cannot recover the input from the hash | A hash of a mark reveals nothing else |
| Collision resistance | Nobody can craft two different inputs with the same hash | A forged record cannot wear a valid hash |
| Avalanche | Tiny input change, totally different output | Any tampering is instantly visible |

The chain link in Part 4 uses this property. The session de-duplication in this project
uses it too: the contract computes `keccak256(subject, date, slot)` as a lookup key, so
"duplicate class" detection is one map read instead of a scan of every session.

---

## Part 3 — Keys, signatures, and addresses

Identity on Ethereum comes from cryptography, not from usernames. The scheme is called
public-key cryptography, and this project depends on it end to end.

**The key pair.** A **private key** is a 256-bit number that only its owner knows. From
it, math derives a **public key**. From the public key, a hash derives the **address**:
the 20-byte string like `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`. That address is
Anvil account 0 in this project, the office wallet.

The direction of the math matters:

- private key -> public key -> address: easy, one direction.
- address -> private key: impossible in practice. The search space is 2 to the power 256.
  Every guess is a new wallet.

**The signature.** A wallet can sign a message with the private key. Anyone can check the
signature against the address. The check answers one question: did the holder of that
private key approve exactly this content?

The signature gives three guarantees:

1. **Authenticity.** The signer holds the key.
2. **Integrity.** Nobody changed the content after signing. Change one byte and the
   signature check fails.
3. **Non-repudiation.** The signer cannot later deny it.

**Why this replaces a password.** A password proves that someone typed it. A signature
proves that a specific mathematical key approved a specific message. A college cannot
control who types a password; it can verify a signature over an exact register entry.

**In this project.** Every mark, every approval, and every sign-up is a signed
transaction. The trail stores the signer's address next to each mark:

```solidity
struct Mark {
    bool present;      // the value
    uint64 timestamp;  // when the chain received it
    address markedBy;  // who signed the transaction
}
```

The `markedBy` field is the signature system turned into a data column.

---

## Part 4 — The ledger: blocks and the chain link

A **blockchain** stores changes in **blocks**, and each block carries the fingerprint of
the block before it.

```
Block 40                     Block 41                     Block 42
transactions                 transactions                 transactions
hash(39)  ->  hash_40        hash(40)  ->  hash_41        hash(41)  ->  hash_42
```

Follow the attack. An attacker edits one mark inside Block 40.

1. The data of Block 40 changes, so `hash_40` changes.
2. Block 41 still records the old `hash(40)`. The link breaks visibly.
3. The attacker re-computes Block 41 to fix the link. That changes `hash_41`.
4. Block 42 now breaks. The attacker must rebuild every block after the edit.

On Ethereum, blocks arrive about every 12 seconds, and each block names one honest
producer. Rebuilding history means out-producing the entire network's honesty at the same
time. That is why history is hard to change: not because blocks are encrypted, but
because every block carries the fingerprint of all before it.

**The chain in this project.** Anvil runs the same block structure locally: blocks with
numbers, timestamps, parent hashes. The web app shows the live block number in the footer
of every page. When you mark a class, the block number ticks up by one, and your mark
lives in that block forever, as far as the chain is concerned.

---

## Part 5 — Nodes, networks, and consensus

A **node** is a computer that runs the Ethereum software: it holds a full copy of the
chain, receives new transactions, checks them, and forwards them.

**Decentralization** means no single owner. Ethereum has thousands of independent nodes.
If one node lies about the register, the other nodes outvote it, because each node
re-executes every change itself and keeps only valid results.

**Consensus** is the rule set that makes thousands of copies agree on the next block.

| Scheme | How it picks a block producer | Attack cost | Used by |
| --- | --- | --- | --- |
| Proof of Work (PoW) | Burn electricity on a number puzzle; the first valid answer wins | You must out-buy the whole network's hardware and power | Bitcoin (Ethereum stopped PoW in 2022) |
| Proof of Stake (PoS) | Lock money (a "stake") as a bond; the protocol calls stakers to propose blocks; cheating burns part of the stake | You must acquire and risk a large share of all staked coins | Ethereum today |

One more idea matters here: **fork choice**. When two valid histories appear at once, the
network follows the one with the most accumulated validation behind it. This is why a
transaction is called "confirmed" only after some blocks sit on top of it: history can
still reorganise briefly, and each new block makes a rewrite exponentially harder.

**In this project.** Anvil is a single node with instant blocks, so consensus and
reorganisation are not part of the demo. But the data structures, the transaction
handling, and the signing are the real Ethereum ones, byte for byte. That is why the
practice transfers: the same contract runs unchanged on any Ethereum network.

---

## Part 6 — Ethereum: a state machine made of accounts

Ethereum is one giant **state machine**. It holds one global state: every account balance
and every contract's storage. The only way to change the state is a **transaction**. Every
node re-executes every transaction and arrives at the same next state. Ethereum is not
primarily about coins; coins are the unit that pays for state changes.

### The two kinds of accounts

| Kind | Has code? | Has a key? | Controlled by | Example in this project |
| --- | --- | --- | --- | --- |
| EOA (Externally Owned Account) | No | Yes | A person with the private key | Office, teachers, students |
| Contract account | Yes | No | Its own code, started by a transaction | `AttendanceRegistry` |

Every account has: an address, an ETH balance, a **nonce** (the count of transactions it
sent), and, for contracts, code and storage.

**Contracts have no keys.** They act only when a transaction targets them. That is why
the attendance contract never "does something by itself": a person signs, the contract
obeys.

### The anatomy of a transaction

Every write in this app is one of these:

| Field | Meaning | Example from this project |
| --- | --- | --- |
| `from` | The sender, recovered from the signature | the teacher wallet |
| `to` | The target contract | the registry address |
| `data` | The function and arguments, ABI-encoded | `markBatch`, a session id, two address lists |
| `value` | ETH sent along | 0 for every call here |
| `nonce` | This account's transaction counter | used once, in order |
| `gas limit` | The maximum work allowed | set by the wallet |
| fee fields | Price per unit of gas | tiny or zero on Anvil |
| signature | The approval of exactly these bytes | produced by the wallet |

### The nonce, worked through

The office wallet has nonce 7. It sends `approveRegistration(student)`. That transaction
carries nonce 7 and becomes part of a block. The wallet's next transaction must carry
nonce 8. Now suppose an attacker copies the signed `approveRegistration` bytes and
broadcasts them again. Nodes see nonce 7 from an account whose nonce is already 9. The
copy is rejected on sight. One counter field defeats replay.

### Signatures, worked through

The teacher wallet holds the private key. MetaMask shows the human-readable call: "mark
students present: [...], absent: [...], contract at 0xDc64...". The user approves.
MetaMask signs the transaction bytes with the private key inside the browser extension.
The signature covers every field, so the node can prove later: this exact class list was
approved by this exact teacher address. The private key never leaves the extension.

---

## Part 7 — Smart contracts and the EVM

A **smart contract** is a program whose code lives on the chain at its own address. You
deploy it once with a transaction; after that, everyone can call it, and nobody can change
its code.

Three properties define the execution model:

1. **Deterministic.** Every node runs the same function with the same input and gets the
   same output. Nodes do not ask each other for answers; they recompute. Agreement comes
   from identical re-execution.
2. **Isolated.** Contract code runs in the **EVM (Ethereum Virtual Machine)**, a defined
   virtual computer every node implements identically. Solidity compiles to EVM bytecode.
   The EVM has no network access, no clock, and no file system. A contract cannot call a
   website or read a disk. It can only read and write its own storage and call other
   contracts. This is why the oracle problem exists: a contract cannot know anything
   outside the chain except through transactions.
3. **Finite.** Every step of execution costs gas. A program cannot loop forever, because
   the gas limit ends it.

### The ABI (Application Binary Interface)

The EVM does not understand function names. It understands bytes. The **ABI** is the
contract's published description: function names, argument types, return types, and
events. The web app and the wallet use the ABI to:

- encode a call like `markBatch(sessionId, present[], absent[])` into the `data` bytes,
- decode the values a function returns,
- decode error names like `SessionLocked` when a call reverts.

This is also why `scripts/sync.mjs` exists in this project: when the contract changes,
the compiled ABI must be copied into `web/src/lib/`, or the web app encodes calls the
contract cannot answer.

### Deploy and call, in this project

`make demo` runs a Foundry script. Under the hood, deployment is just a transaction with
an empty `to` field: the `data` field carries the compiled bytecode. The chain stores the
code at a fresh address, for example `0xDc64a140Aa3E981100a9becA4E685f962f0c6C9` from an
earlier run of this project. After that, every attendance action is a normal transaction
to that address.

---

## Part 8 — Solidity, through the real contract

Solidity is the language. This project's contract is
`contracts/src/AttendanceRegistry.sol`, Solidity 0.8.28. Learn the building blocks on the
real code.

### Storage: the contract's database

A **state variable** lives in the contract's storage, on the chain, between transactions.
Reading storage from inside a transaction costs gas; reading it from outside (a `view`
call through the web app) costs nothing.

The contract's storage holds three maps:

```solidity
mapping(address => Student) private _students;                  // one record per wallet
mapping(uint256 => Session) private _sessions;                  // one record per class
mapping(uint256 => mapping(address => Mark[])) private _trails;  // the history per class per student
```

A **mapping** is a hash table from key to value. Every possible key exists implicitly and
reads as zero until written. This is why "is this wallet registered?" is a single storage
read, not a search.

A **struct** groups fields:

```solidity
struct Student {
    string name;        // full name, on chain
    string rollNo;      // college roll number
    bool registered;    // the wallet holds a student record
    bool active;        // the office can pause a student
    uint32 presentCount;  // classes attended
    uint32 markedCount;   // classes with any mark
}

struct Session {
    string subject;
    uint64 date;        // UTC midnight of the class day
    uint8 slot;         // 1 morning, 2 midday, 3 afternoon, 4 evening
    address teacher;    // who opened it
    uint64 createdAt;   // when
    bool open;          // locked sessions refuse marks
    uint32 presentCount;
    uint32 absentCount;
}
```

### The session key: de-duplication with a hash

The contract must refuse "the same class twice". The key is the hash of the three fields
that define a class:

```solidity
bytes32 key = keccak256(abi.encode(subject, date, slot));
if (_sessionKey[key] != 0) revert DuplicateSession();
_sessionKey[key] = sessionId + 1;  // session 0 is valid, so the map stores id + 1
```

Read it as: "if this exact subject on this exact day in this exact session already
exists, refuse". The `+ 1` handles a boundary case: session id 0 is real, and a mapping
returns 0 for "never written", so the map stores id plus one.

### The mark trail: append only

The heart of the project. When a teacher saves a class, the contract appends one entry
per student:

```solidity
Mark[] storage trail = _trails[sessionId][student];

if (trail.length == 0) {
    // first mark for this student in this class
    _sessionStudents[sessionId].push(student);
    // update the present/absent counters
} else {
    bool current = trail[trail.length - 1].present;
    if (current == present) {
        if (revertOnSame) revert SameValue();
        return;                        // writing the same value again is a no-op
    }
    // counters move in opposite directions on a flip
}

trail.push(Mark({
    present: present,
    timestamp: uint64(block.timestamp),
    markedBy: msg.sender
}));
emit AttendanceMarked(sessionId, student, present, trail.length, msg.sender);
```

Three guarantees fall out of this shape:

1. **Corrections never erase.** Entry 1 says "absent, by teacher, at 10:02". Entry 2 says
   "present, by teacher, at 10:05". Both live forever.
2. **Authorship is exact.** `markedBy` is the address that signed. The office, correcting
   a class in the teacher's absence, is visible as the office.
3. **Counts stay honest.** `presentCount` and `absentCount` only move when the newest
   value actually flips, so totals stay correct across any number of edits.

The last entry of the trail is the current value. `getMark` returns it. `getTrail`
returns the full list.

### Guards: who may do what

Solidity cannot ask "are you the teacher?". It checks roles on chain. The contract uses
OpenZeppelin's `AccessControl`, a reviewed library:

| Role | Granted to | Powers |
| --- | --- | --- |
| `ADMIN_ROLE` | the office (the deployer) | approve or decline sign-ups, enrol by hand, appoint or remove teachers, pause students, correct any class |
| `TEACHER_ROLE` | each teacher | open classes, mark students, lock or unlock their own classes |

Guards are **modifiers**, named checks that wrap a function:

```solidity
function approveRegistration(address student) external onlyRole(ADMIN_ROLE) { ... }
function openSession(...) external onlyRole(TEACHER_ROLE) { ... }

modifier onlyTeacherOrAdmin() {
    if (!hasRole(TEACHER_ROLE, msg.sender) && !hasRole(ADMIN_ROLE, msg.sender)) {
        revert AccessControlUnauthorizedAccount(msg.sender, TEACHER_ROLE);
    }
    _;
}
```

The call reverts before the body runs if the signer lacks the role. Roles travel with the
wallet: switch MetaMask accounts and the app shows you a different page. There is no
login form anywhere, because the signature is the login.

### Errors

A Solidity function can stop with **revert**: all state changes of that call are undone,
and a named error travels back to the caller. Errors are cheap (they cost far less gas
than strings) and the web app maps each one to a plain sentence:

```text
DuplicateSession   -> "That session is already open for that day."
SessionLocked      -> the class is locked; unlock it to save
SameValue          -> you tried to write the value already stored
StudentNotRegistered, AlreadyRegistered, AlreadyPending, NoPendingRequest, ...
```

A revert still costs the gas burned up to the failure point. That is the fee for the
network's wasted work; the chain records the failed call.

---

## Part 9 — Gas, fully worked

Gas is the metering system. Every EVM instruction has a price. The transaction pays
`gas used x gas price`.

| Term | Meaning |
| --- | --- |
| Gas | A unit of work, same on every Ethereum network |
| Gas limit | The maximum the sender allows; unused gas returns |
| Gas used | What the work actually cost |
| gwei | A billionth of 1 ETH; gas price is quoted in gwei |
| Out of gas | The limit was hit: the call reverts and the spent gas is lost |

Why gas exists: it makes every operation cost something, so spam and infinite loops are
priced out, and it pays the node operators.

### What costs what

| Operation | Approximate cost |
| --- | --- |
| Transaction base (just to exist) | 21,000 gas |
| Write one new storage word | 20,000 gas |
| Update an existing storage word | 5,000 gas |
| Read storage inside a transaction | 2,100 gas (cold) |
| Pure computation steps | 1 to 10 gas each |

Storage dominates. This one fact explains most contract design, including this project's.

### The measured numbers from this project

From `forge test --gas-report` on the real contract:

| Call | Gas (average) | What it does |
| --- | --- | --- |
| `requestRegistration` | 131,530 | a student asks to join |
| `approveRegistration` | 91,944 | the office admits one student |
| `openSession` | 127,023 | a teacher opens one class |
| `markAttendance` | 97,481 | one student, first write |
| `markBatch` | 103,714 | the whole class, one transaction |
| `setSessionOpen` | 32,050 | lock or unlock |

Read the batch number correctly. The fixed overhead (session checks, function entry) is
about 30,000 gas. Each student adds about 100,000 gas, because a first mark writes a new
trail entry and updates counters. So:

```text
a class of 3 students:   ~30k  + 3  x 100k  =  ~330,000 gas
a class of 30 students:  ~30k  + 30 x 100k  =  ~3,030,000 gas
```

The 30-student class stays inside one transaction, well under the 30 million gas block
limit. The cost per class grows with the room, but the **transaction count stays one**:
one wallet confirmation, one signature, one receipt, no matter the size.

### From gas to money, worked twice

Mainnet formula: `cost in ETH = gas used x gas price in gwei / 1,000,000,000`.

Example 1: a single `markBatch` for 30 students.

```text
3,030,000 gas x 30 gwei = 90,900,000 gwei = 0.0909 ETH
at ETH = $3,000:         0.0909 x 3,000  = ~$273
```

Example 2: the same save on a public testnet or an L2 (Layer 2, a cheaper network that
settles to Ethereum).

```text
0.0909 ETH at testnet gas prices (0.02 gwei) = ~0.0000006 ETH = a fraction of a cent
```

And on this project's local Anvil chain: gas is metered and displayed, but nobody charges
for it. Every account holds 10,000 test ETH, so the demo never blocks on money.

Compare with the literature: an employee attendance paper (Absenin 2024) reports 76,449
gas per attendance record; a university credentials paper (Awaji 2022) reports $6.16 per
transaction on mainnet. The literature has no per-mark table for classroom attendance.
This project publishes one.

---

## Part 10 — Events: the chain's logbook

A contract can write **events** during a transaction. An event is a log entry: cheap,
permanent, and searchable. Events do not feed back into contract storage; they exist for
the outside world.

```solidity
event AttendanceMarked(
    uint256 indexed sessionId,
    address indexed student,
    bool present,
    uint256 revision,     // which trail entry this is
    address indexed markedBy
);
```

`indexed` means "build a searchable index on this field", so a tool can list every event
for one student, or every event in one class.

Events give the project its audit story: an indexer (a small program that listens for
events) could build a live dashboard from the chain without ever touching the contract's
storage. The web app currently reads state directly; events remain the scaling path for
larger deployments.

---

## Part 11 — The security model: what an attacker can and cannot do

Say each line out loud in a review.

**An attacker cannot:**

- edit or delete any past mark; the contract has no such function, and even the office
  only appends,
- mark a class without holding the teacher role, or approve a student without the office
  role; every guard reads the signer's roles on chain,
- forge the teacher's name on a mark; `markedBy` is the recovered signer address,
- create a duplicate class for the same subject, date, and session,
- change a locked class; the guard reverts with `SessionLocked`,
- secretly deploy a different contract and have the app use it; the web app pins the
  contract address in `web/src/lib/deployment.json`.

**An attacker can:**

- sign up wallets that are not real students; the office approves or declines each one by
  hand, which is the control point,
- send garbage and pay for it; every bad input reverts, and the attacker pays the gas,
- if they are the TEACHER: submit false marks. This is the honest limit of the design,
  stated in the readme: the chain guarantees that records are immutable and attributed,
  not that the teacher told the truth.

That last line is the **oracle problem** (Caldarelli 2025): a blockchain guarantees
integrity of data after it lands; it cannot guarantee the truth of data before it lands.
Every published attendance system shares this problem; most do not say it out loud.

---

## Part 12 — How the contract side is built: Foundry

**Foundry** is the development toolkit. Three tools matter:

| Tool | Job | Used in this project for |
| --- | --- | --- |
| `forge` | compile, test, script deployments | the 50-test suite, the seed script |
| `cast` | command-line wallet and calls | funded a test wallet, verified the office-correction flow |
| `anvil` | local Ethereum node | the demo chain |

**The layout.**

| Path | Content |
| --- | --- |
| `contracts/src/AttendanceRegistry.sol` | the contract, one file |
| `contracts/test/AttendanceRegistry.t.sol` | 50 tests: roles, sign-up, sessions, marks, corrections, counts |
| `contracts/script/Seed.s.sol` | deployment plus demo data |
| `contracts/deployments/31337.json` | the deployed address and chain id |

**Tests are Solidity.** They run against a local chain that Foundry creates in memory.
They use **cheat codes**, special test-only calls, for example `vm.prank(address)` to
make the next call come from that address, and `vm.expectRevert` to assert that a call
fails. Example from this project:

```solidity
function testOfficeCanCorrectAnyClass() public {
    uint256 sessionId = _openSession(SUBJECT, 1);

    vm.prank(teacher);
    registry.markAttendance(sessionId, alice, false);

    vm.prank(admin);
    registry.markAttendance(sessionId, alice, true);

    AttendanceRegistry.Mark[] memory trail = registry.getTrail(sessionId, alice);
    assertEq(trail.length, 2);
    assertEq(trail[1].markedBy, admin);
}
```

The test proves the office-correction rule end to end: two entries, authors preserved,
counts correct.

**The seed script.** `Seed.s.sol` runs as a transaction sender. Between
`vm.startBroadcast()` and `vm.stopBroadcast()`, every contract call becomes a real
transaction on the target chain. The script deploys the contract, appoints two teachers,
enrols six students, opens several classes, marks one, corrects one mark, and leaves one
sign-up request pending so the office page has work to show. It also writes
`deployments/31337.json`, and a small Node script copies the ABI and the address into the
web app.

---

## Part 13 — How the web app is built

The frontend is Next.js 15 with the App Router, written in TypeScript, styled with
Tailwind and shadcn/ui components.

**Two kinds of pages.**

- The landing page is a **server component**: it runs on the Node server, reads the chain
  directly through viem with no wallet, and ships no wallet code to the browser. Anyone
  can open it and see the register. It also exposes the same numbers as JSON at
  `/api/ledger`.
- The office, teacher, and student pages are **client components**: they load wagmi and
  RainbowKit in a shared layout, because they read with the user's wallet and write with
  the user's signature.

**The wagmi and viem layer.** wagmi gives React hooks; viem does the Ethereum work under
them.

| Hook | Used for |
| --- | --- |
| `useReadContract` | read `getStudents`, `getSessions`, `getTrail`, `getStudent` |
| `useWriteContract` | send `requestRegistration`, `approveRegistration`, `openSession`, `markBatch`, `setSessionOpen` |
| `useWaitForTransactionReceipt` | wait for the block that includes the write |
| `useAccount` | which wallet is connected, and on which chain |
| `useBlockNumber` | the live block number in the page footer |

The write pattern is one shared hook in this project:

1. `writeContract` sends the transaction; the wallet opens for a signature.
2. The receipt hook waits for inclusion in a block.
3. On success, the app clears its data cache, so every card re-reads the chain. No page
   runs a polling timer, except the student's waiting screen, which checks every four
   seconds until the office approves.

**RainbowKit** renders the "Connect a wallet" modal. It lists every installed browser
wallet; each row opens that exact wallet. The signature login and the network switch live
there.

**Where the contract address comes from.** `web/src/lib/deployment.json` holds the
address and the chain id. The sync script writes it after every deploy. All wagmi calls
read it, so the app always targets the current deployment.

---

## Part 14 — How a transaction travels, step by step

Follow one real action: the teacher presses **Save the class**.

1. The page encodes `markBatch(id, presentList, absentList)` into bytes using the ABI.
2. The wallet receives the bytes, decodes them back into readable text, and shows the
   human a confirmation screen. The user approves or rejects.
3. On approval, the wallet signs the transaction with the private key. Nothing leaves the
   wallet un-signed.
4. The wallet submits the signed bytes to the node over JSON-RPC
   (`eth_sendRawTransaction`). The node checks the signature, the nonce, and the gas
   limit, then includes the transaction in the next block. On Anvil that is immediate.
5. Every node re-executes the call: guards run, marks append to the trails, counters
   update, the event is written into the log.
6. The app's receipt hook sees the block, reads the status, and fires a toast: "Saved.
   The new marks are on the record."
7. The data cache clears; the list, the meters, and the student page re-read the chain
   and show the new state.

The student's later visit runs the same path for reads, minus signing: a `view` call is
free and touches no wallet.

---

## Part 15 — How it runs day to day

Two terminals.

| Terminal | Command | What happens |
| --- | --- | --- |
| 1 | `make chain` | Anvil starts on `127.0.0.1:8545`, chain id 31337, and prints ten funded accounts with private keys |
| 2 | `make demo` | deploys the contract, seeds the demo data, syncs the ABI and address into the web app |
| 2 | `make dev` | starts the web app on `localhost:3000` |

MetaMask setup, once:

1. Add a network: RPC `http://127.0.0.1:8545`, chain id `31337`, currency ETH.
2. Import the printed private keys, one per role, and rename them: office, teacher one,
   teacher two, students, one free account.

The address book after seeding: account 0 is the office, accounts 1 and 2 are teachers,
accounts 3 to 8 are enrolled students, account 9 is free for the sign-up demo, and one
seeded wallet waits in the approval queue.

**Remember:** Anvil keeps state in memory. A restart clears the chain. Run `make demo`
again after any restart; the address changes, and the sync step repoints the web app.

---

## Part 16 — The user flow, end to end

1. **A student signs up.** Connect the wallet on the student page, send a name and a roll
   number. That is `requestRegistration`. The wallet is now a pending request, not a
   student. The page shows the waiting state and checks the office list by itself.
2. **The office approves.** The office wallet opens the office page. The request waits in
   a queue. One press sends `approveRegistration`. The student wallet becomes a student
   record with the name and roll number from the request.
3. **A teacher opens a class.** Subject, date, session, one press:
   `openSession`. The sheet opens at once.
4. **The teacher marks.** A fresh class starts with everyone present. The teacher taps
   **A** for the absentees. One press on **Save the class** sends one `markBatch`
   transaction for the whole room.
5. **A correction.** Change a mark and save again. A new trail entry lands with the new
   time and writer. The old entry stays visible forever.
6. **The student reads.** The student page shows the counts, the subject breakdown inside
   the attendance card, and the class list with the full history per row.

Every step is a signed transaction or a free read. No step involves a server holding the
truth.

---

## Part 17 — How this project differs from the published papers

Researchers compared this design with the published attendance literature (SAAP 2023;
Dongre and Verma 2020; BrWeb3 2026; BIOTC 2025; STAMP 2024; Absenin 2024; Meyliana 2021;
the Rustemi survey 2023). The papers share five weak points. The table lists each weak
point, what the papers do, and what this project does instead.

| Weak point in the papers | What the papers do | What this project does |
| --- | --- | --- |
| Wrong marks are permanent or edited in silence | Meyliana 2021: records "cannot be changed or updated forever". B-Education 2025: teachers edit grades with no trail. | A write never deletes. A correction appends a trail entry with the time and the writer address. `getTrail` shows every entry. |
| No cost numbers | Attendance papers stop at "did not exceed the gas limit" on a local simulator. | A measured gas table per call, plus the per-student and per-class math. |
| A hidden database holds the truth | The common pattern stores records off chain and only a hash on chain. Published critique: "the system still relies on centralized off-chain storage servers". | No database exists. Every student, session, and mark is on chain. The public page reads the chain directly. |
| Students cannot see their own data | Meyliana 2021: "there is no wallet created so that students cannot see the simulation's results". | The student page reads the chain with the student wallet, including the full correction trail. The public page shows the register to everyone. |
| One admin writes everything | The common pattern is one `Ownable` admin who registers all users and pays all fees. | Two roles with OpenZeppelin `AccessControl`. The office approves sign-ups and manages the roster. A self sign-up path with an office approval queue starts the lifecycle. |
| Biometric data on chain or in a central store | Face systems keep templates centrally; a study prices one million templates on chain at about $49,000. The GDPR "right to be forgotten" conflicts with immutability. | No biometric is collected. Nothing sensitive exists to leak. |

Two more differences are small but visible:

- **Cost model.** Papers mark per student, so cost grows per student and every student
  wallet must sign. `markBatch` writes the whole class in one transaction. The cost per
  class stays flat in transaction count, and no student wallet signs anything.
- **An honest trade-off.** No paper connects the cost of presence verification to the
  trust it grants the teacher. This project states it: the teacher is trusted to submit
  the truth, and the chain makes that submission permanent and auditable.

### What stays open here

| Open problem | Why |
| --- | --- |
| The teacher is the source of truth | The chain cannot check that the entry was true. A dishonest teacher can mark an absent student present. |
| No presence proof | No geofence, beacon, or liveness check. Deliberate: they cost money, privacy, or both. |
| The roster is public | Names, roll numbers, and marks are readable by anyone with RPC access. |
| Demo scale | 50 contract tests, no formal audit, no mainnet measurement. |

---

## Part 18 — Revision: the questions a reviewer asks

| Question | Answer |
| --- | --- |
| What problem does a blockchain solve that a database does not? | Shared truth without a trusted owner: many parties hold and verify one record that nobody can silently edit. |
| What is a hash? | A fixed-size fingerprint of data: same input gives the same output, any change gives a totally different output. |
| Why is history hard to change? | Every block carries the hash of the previous block. Editing one block breaks the link, and rebuilding the rest means out-running the whole network. |
| What is a private key, an address? | A 256-bit secret; and the 20-byte public identifier derived from it. The key signs; the address receives. |
| What does a signature prove? | The key holder approved exactly this content; nobody altered it; the signer cannot deny it. |
| What is a nonce? | Each account's transaction counter. It orders transactions and defeats replay. |
| What is a smart contract? | A program on the chain at its own address, executed by every node, unchangeable after deploy. |
| What is the EVM? | The Ethereum Virtual Machine: the deterministic computer every node runs to execute contract bytecode. |
| What is the ABI? | The contract's published interface: names, argument types, and events, used to encode calls and decode results. |
| What is an event? | A cheap log entry a contract writes for the outside world; indexed fields make it searchable. |
| What happens when a transaction reverts? | All state changes are undone, the gas spent is lost, and a named error returns. |
| What is gas? | The metering unit of work. You pay gas used times a price in gwei. |
| What costs the most in the EVM? | Writing new storage: about 20,000 gas per word. This drives contract design. |
| Why does `markBatch` save money? | One transaction carries the fixed cost once for the whole class, instead of once per student. |
| Why can nobody edit a mark? | The contract has no update or delete. A change appends a new trail entry. |
| Where does the trail show authorship? | Each `Mark` stores `markedBy`, the signer address, plus the timestamp. |
| Who can correct a class? | Any teacher, and the office. The trail shows who. |
| What stops two teachers from opening the same class twice? | The contract hashes subject, date, and session into a key and refuses a second use. |
| Why roles instead of one owner? | The office and teachers share work with different powers, and the office can grant or remove each role. |
| How does a student join? | `requestRegistration` from the student wallet, then `approveRegistration` from the office. |
| What can a student read? | Their own record, every mark, and every correction with its author, through their own wallet. |
| How does the web app read the chain? | `useReadContract` view calls over JSON-RPC; reads are free. |
| How does the web app write? | `useWriteContract` sends the call; the wallet signs; `useWaitForTransactionReceipt` confirms. |
| Where does the app find the contract? | `web/src/lib/deployment.json`, written by the sync script after each deploy. |
| What happens when Anvil restarts? | The chain state clears. `make demo` redeploys and reseeds, and the app repoints at the new address. |
| Why is a local chain used for the demo? | Free gas, instant blocks, repeatable data: the review shows the app, not network fees. |
| What can a dishonest teacher do? | Submit false marks. The chain records them with attribution; it cannot check the truth. |
| What does this design deliberately drop? | Biometrics, geofences, and phone-based check-ins: they add cost and privacy debt, and they all have known bypasses in the literature. |
| What is the oracle problem? | A chain guarantees data integrity after entry, not the truth of the entry. Every attendance system shares it. |
| What is this project's one-line claim? | It hardens the record layer: append-only truth with per-entry authorship, flat per-class cost, role separation, full student visibility, and a stated trust trade-off. |

If you can answer every row of this table, you can defend the project from first
principles to the last detail.

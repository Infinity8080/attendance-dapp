import Link from "next/link";
import { RoleCards } from "@/components/role-cards";
import { StaticFrame } from "@/components/static-frame";
import { Meter, SectionLabel, Stat } from "@/components/ui";
import { formatDate, formatSlot, formatWeekday } from "@/lib/format";
import { readLedger } from "@/lib/ledger";

export const dynamic = "force-dynamic";

const steps = [
  {
    index: "01",
    title: "The admin writes the roster",
    body: "Only an admin wallet can enrol a student or appoint a teacher. The contract stores the roll number next to the wallet address.",
  },
  {
    index: "02",
    title: "A teacher signs the class",
    body: "One transaction saves the whole class. No student wallet touches the write path, so presence cannot be forged from a browser.",
  },
  {
    index: "03",
    title: "The trail keeps every edit",
    body: "A correction does not erase the old value. The contract appends a new mark with the time and the wallet that made it.",
  },
];

export default async function HomePage() {
  const ledger = await readLedger();
  const latest = ledger.sessions.slice(0, 4);

  return (
    <StaticFrame blockNumber={ledger.blockNumber} online={ledger.online}>
      <section className="ledger-lines relative animate-rise border border-ink/15 bg-paper-card/50 px-7 py-12 sm:px-10">
        <div className="absolute right-8 top-8 hidden rotate-[-3deg] border-2 border-stamp/60 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.24em] text-stamp/80 lg:block">
          Verified on chain
        </div>

        <p className="rule-label">Register no. 07 · Academic year 2026–27</p>

        <h1 className="mt-5 max-w-[760px] font-display text-[clamp(40px,6.2vw,70px)] leading-[0.92] tracking-[-0.02em]">
          Attendance that cannot be <em className="italic">quietly</em> rewritten.
        </h1>

        <p className="mt-5 max-w-[540px] text-[15px] leading-relaxed text-ink-soft">
          A Solidity register on a local Foundry chain. Every session, every student, every
          correction, with a permanent trail of who changed what and when.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link href="/teacher" className="btn">
            Open a register
          </Link>
          <Link href="/student" className="btn btn-ghost">
            Check my record
          </Link>
        </div>
      </section>

      {!ledger.online ? (
        <div className="mt-4 border border-stamp/40 bg-stamp/5 px-4 py-3 font-mono text-[11px] leading-relaxed text-stamp">
          The local chain did not answer on 127.0.0.1:8545. Start it with <code>make chain</code>,
          then <code>make demo</code>. The page still works, but every figure reads zero.
        </div>
      ) : null}

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Students enrolled" value={ledger.students} hint="admin controlled roster" />
        <Stat label="Sessions recorded" value={ledger.sessions.length} hint="subject · date · slot" />
        <Stat
          label="Attendance marks"
          value={ledger.totals.marks}
          hint={`${ledger.totals.present} present · ${ledger.totals.absent} absent`}
        />
        <Stat
          label="Overall presence"
          value={ledger.totals.presence}
          unit="%"
          tone="ledger"
          hint={<Meter value={ledger.totals.presence} tone="ledger" />}
        />
      </div>

      {latest.length > 0 ? (
        <section className="mt-10">
          <SectionLabel aside={`block ${ledger.blockNumber.toLocaleString("en-US")}`}>
            Latest sessions
          </SectionLabel>

          <div className="grid gap-px overflow-hidden border border-ink/15 bg-ink/15 sm:grid-cols-2 lg:grid-cols-4">
            {latest.map((session) => (
              <article key={session.id} className="bg-paper-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-[19px] leading-tight">{session.subject}</h3>
                  <span
                    className={`stamp shrink-0 ${
                      session.open ? "border-ledger/40 text-ledger" : "border-ink/20 text-ink-faint"
                    }`}
                  >
                    {session.open ? "open" : "locked"}
                  </span>
                </div>
                <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
                  {formatWeekday(session.date)} {formatDate(session.date)} · {formatSlot(session.slot)}
                </p>
                <div className="mt-3 flex items-center justify-between font-mono text-[10px] tabular-nums text-ink-soft">
                  <span>{session.present} present</span>
                  <span>{session.absent} absent</span>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-10">
        <SectionLabel aside="each page checks the role after you connect">Where do you sit?</SectionLabel>
        <RoleCards />
      </section>

      <section className="mt-10">
        <SectionLabel aside="three writes, one proof">How the record is kept</SectionLabel>

        <div className="grid gap-px overflow-hidden border border-ink/15 bg-ink/15 md:grid-cols-3">
          {steps.map((step) => (
            <article key={step.index} className="bg-paper-card p-6">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-[32px] leading-none text-stamp">{step.index}</span>
                <span className="h-px flex-1 bg-ink/15" />
              </div>
              <h3 className="mt-4 font-display text-[22px] leading-tight">{step.title}</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">{step.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-10 border border-ink/15 bg-paper-card p-5">
        <div className="grid gap-4 font-mono text-[11px] sm:grid-cols-3">
          <div>
            <div className="rule-label">Rendered by</div>
            <div className="mt-1 text-ink-soft">Next.js server component</div>
          </div>
          <div>
            <div className="rule-label">Public feed</div>
            <div className="mt-1 text-ink-soft">GET /api/ledger</div>
          </div>
          <div>
            <div className="rule-label">Access control</div>
            <div className="mt-1 text-ink-soft">OpenZeppelin AccessControl</div>
          </div>
        </div>
      </section>
    </StaticFrame>
  );
}

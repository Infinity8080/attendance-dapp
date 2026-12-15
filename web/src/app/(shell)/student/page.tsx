"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useReadContract, useReadContracts } from "wagmi";
import { ArrowRight, Check } from "lucide-react";

import { ConnectGate } from "@/components/role-gate";
import { Button } from "@/components/ui/button";
import { Empty, Field, Meter, PageHeader, Pill, SectionTitle, Stat } from "@/components/kit";
import { REQUEST_STATUS, registry, type MarkRecord } from "@/lib/contract";
import {
  describeError,
  formatClock,
  formatDate,
  formatSlot,
  formatWeekday,
  percentOf,
  shortAddress,
} from "@/lib/format";
import { useIdentity, type Identity } from "@/lib/role";
import { useSessions, type SessionWithId } from "@/lib/use-sessions";
import { useTx } from "@/lib/use-tx";

type CurrentMark = { marked: boolean; present: boolean };

export default function StudentPage() {
  const identity = useIdentity();

  if (!identity.isConnected) {
    return (
      <ConnectGate
        title="Connect to see your record"
        body="Your wallet is your student identity. Connect the account that the office approved, or sign up with a new one."
      />
    );
  }

  if (identity.isLoading) {
    return <CardSkeleton />;
  }

  if (!identity.isStudent) {
    return <SignUp identity={identity} />;
  }

  return <StudentRecord identity={identity} />;
}

function CardSkeleton() {
  return (
    <div className="mx-auto max-w-[640px]">
      <div className="h-8 w-52 animate-pulse rounded-full bg-secondary" />
      <div className="mt-4 h-4 w-full animate-pulse rounded-full bg-secondary" />
      <div className="mt-2 h-4 w-2/3 animate-pulse rounded-full bg-secondary" />
      <div className="soft-card mt-8 h-64 animate-pulse" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sign up                                                             */
/* ------------------------------------------------------------------ */

function SignUp({ identity }: { identity: Identity }) {
  const status = identity.request?.status ?? REQUEST_STATUS.none;

  if (status === REQUEST_STATUS.pending) {
    return (
      <div className="mx-auto max-w-[640px]">
        <PageHeader eyebrow="Student" title="Your request is with the office" />
        <div className="soft-card p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber/60">
              <span className="h-2 w-2 rounded-full bg-foreground" />
            </span>
            <div>
              <p className="text-[14px] font-medium">
                {identity.request?.name} · {identity.request?.rollNo}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Sent on {formatDate(identity.request?.requestedAt ?? 0n)}{" "}
                {formatClock(identity.request?.requestedAt ?? 0n)} UTC
              </p>
            </div>
          </div>

          <p className="mt-5 text-[13px] leading-relaxed text-muted-foreground">
            The office checks the name and the roll number, then approves this wallet. Reload this
            page after they do.
          </p>

          <ol className="mt-5 grid gap-2">
            {[
              "You sent your name and roll number.",
              "The office compares them with the class list.",
              "The wallet joins the register and your record opens here.",
            ].map((step, index) => (
              <li key={step} className="flex items-start gap-3 text-[12px]">
                <span
                  className={
                    index === 0
                      ? "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-lime"
                      : "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-border text-[10px] text-muted-foreground"
                  }
                >
                  {index === 0 ? <Check className="h-2.5 w-2.5" /> : index + 1}
                </span>
                <span className={index === 0 ? "text-foreground" : "text-muted-foreground"}>
                  {step}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[640px]">
      <PageHeader
        eyebrow="Student"
        title={status === REQUEST_STATUS.rejected ? "The office declined this wallet" : "Join the register"}
        lede={
          status === REQUEST_STATUS.rejected
            ? "Check the name and the roll number, then send the request again."
            : "Send your name and roll number. The office approves the request, and then your record opens here."
        }
      />

      <RequestForm rejected={status === REQUEST_STATUS.rejected} />
    </div>
  );
}

function RequestForm({ rejected }: { rejected: boolean }) {
  const [name, setName] = useState("");
  const [roll, setRoll] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const tx = useTx();

  function submit(event: FormEvent) {
    event.preventDefault();
    setProblem(null);

    if (name.trim().length < 2) return setProblem("Write your full name.");
    if (roll.trim().length === 0) return setProblem("Write your roll number.");

    tx.writeContract({
      ...registry,
      functionName: "requestRegistration",
      args: [name.trim(), roll.trim()],
    });
  }

  return (
    <div className="soft-card p-6">
      {rejected ? (
        <p className="mb-5 rounded-lg bg-[hsl(3_100%_71%_/_0.18)] px-3 py-2 text-[12px] text-[hsl(3_66%_42%)]">
          The last request for this wallet was declined. You can send it again.
        </p>
      ) : null}

      <form className="grid gap-4" onSubmit={submit}>
        <Field label="Full name">
          <input
            className={inputClass}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Aarav Mehta"
            autoComplete="name"
          />
        </Field>

        <Field label="Roll number" hint="Use the number printed on your college card.">
          <input
            className={inputClass}
            value={roll}
            onChange={(event) => setRoll(event.target.value)}
            placeholder="BCS21-008"
          />
        </Field>

        {problem ? <Notice>{problem}</Notice> : null}
        {tx.error ? <Notice>{describeError(tx.error)}</Notice> : null}

        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] text-muted-foreground">
            {tx.pending ? "Confirm in your wallet" : tx.confirming ? "Sending…" : "One transaction"}
          </span>
          <Button type="submit" className="rounded-full" disabled={tx.busy}>
            {tx.busy ? "Sending…" : "Send request"}
            <ArrowRight className="ml-1 h-3.5 w-3.5" />
          </Button>
        </div>
      </form>

      <div className="mt-6 border-t border-border pt-4">
        <p className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">What happens next</p>
        <ol className="mt-2 grid gap-1.5 text-[12px] text-muted-foreground">
          <li>1. This wallet becomes a pending request on the class list.</li>
          <li>2. The office approves it or declines it.</li>
          <li>3. Your record opens here after the approval.</li>
        </ol>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Record                                                              */
/* ------------------------------------------------------------------ */

function StudentRecord({ identity }: { identity: Identity }) {
  const { sessions } = useSessions();
  const address = identity.address;
  const [trailFor, setTrailFor] = useState<bigint | null>(null);

  const marksQuery = useReadContracts({
    contracts: sessions.map((session) => ({
      ...registry,
      functionName: "getMark" as const,
      args: [session.id, address ?? "0x0000000000000000000000000000000000000000"] as const,
    })),
    query: { enabled: Boolean(address) && sessions.length > 0 },
  });

  const marks = useMemo(() => {
    const map = new Map<string, CurrentMark>();

    sessions.forEach((session, index) => {
      const entry = marksQuery.data?.[index];
      if (entry?.status !== "success") return;
      const [marked, present] = entry.result as readonly [boolean, boolean];
      map.set(String(session.id), { marked, present });
    });

    return map;
  }, [sessions, marksQuery.data]);

  const present = identity.student?.presentCount ?? 0;
  const marked = identity.student?.markedCount ?? 0;
  const overall = percentOf(present, marked);

  const bySubject = useMemo(() => {
    const groups = new Map<string, { present: number; marked: number }>();

    for (const session of sessions) {
      const mark = marks.get(String(session.id));
      if (!mark?.marked) continue;

      const entry = groups.get(session.subject) ?? { present: 0, marked: 0 };
      entry.marked += 1;
      if (mark.present) entry.present += 1;
      groups.set(session.subject, entry);
    }

    return [...groups.entries()].sort((left, right) => left[0].localeCompare(right[0]));
  }, [sessions, marks]);

  const tone = overall >= 75 ? "lime" : overall >= 50 ? "amber" : "coral";

  return (
    <div>
      <PageHeader
        eyebrow="Student"
        title={identity.student?.name ?? "Your record"}
        lede="This page only reads. No student wallet can change a mark, so the number here is the same number the office sees."
        aside={
          <div className="flex flex-col items-end gap-2">
            <Pill tone={identity.student?.active ? "lime" : "neutral"}>
              {identity.student?.active ? "On the list" : "Paused"}
            </Pill>
            <span className="text-[12px] text-muted-foreground">
              Roll {identity.student?.rollNo ?? "—"}
            </span>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Classes attended" value={present} hint="since you joined" />
        <Stat label="Classes marked" value={marked} hint="every mark counts once" />
        <Stat
          label="Attendance"
          value={overall}
          unit="%"
          tone={tone}
          hint={<Meter value={overall} tone={tone} />}
        />
        <Stat
          label="Classes recorded"
          value={sessions.length}
          hint={`${bySubject.length} ${bySubject.length === 1 ? "subject" : "subjects"}`}
        />
      </div>

      <div className="mt-9 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <SectionTitle aside="present ÷ marked">By subject</SectionTitle>

          <div className="soft-card overflow-hidden">
            {bySubject.length === 0 ? (
              <Empty>No marks yet.</Empty>
            ) : (
              <ul>
                {bySubject.map(([subject, entry]) => {
                  const value = percentOf(entry.present, entry.marked);
                  const subjectTone = value >= 75 ? "lime" : value >= 50 ? "amber" : "coral";

                  return (
                    <li key={subject} className="border-b border-border px-5 py-3.5 last:border-b-0">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-[13px] font-medium">{subject}</span>
                        <span className="text-[11px] tabular-nums text-muted-foreground">
                          {entry.present}/{entry.marked} · {value}%
                        </span>
                      </div>
                      <div className="mt-2">
                        <Meter value={value} tone={subjectTone} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        <div>
          <SectionTitle aside="checked by the office">Your wallet</SectionTitle>

          <div className="soft-card p-5">
            <dl className="grid gap-3 text-[12px]">
              <Row label="Address" value={shortAddress(address, 6)} title={address} />
              <Row label="Roll number" value={identity.student?.rollNo ?? "—"} />
              <Row label="Status" value={identity.student?.active ? "On the list" : "Paused"} />
            </dl>
          </div>
        </div>
      </div>

      <section className="mt-9">
        <SectionTitle aside="tap a row to see its history">Class by class</SectionTitle>

        <div className="soft-card overflow-hidden">
          {sessions.length === 0 ? (
            <Empty>No classes recorded yet.</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border">
                    <Th>Date</Th>
                    <Th>Subject</Th>
                    <Th>Slot</Th>
                    <Th>Mark</Th>
                    <Th className="text-right">History</Th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((session) => {
                    const mark = marks.get(String(session.id));
                    const expanded = trailFor === session.id;

                    return (
                      <SessionRow
                        key={String(session.id)}
                        session={session}
                        mark={mark}
                        expanded={expanded}
                        onToggle={() => setTrailFor(expanded ? null : session.id)}
                      />
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function SessionRow({
  session,
  mark,
  expanded,
  onToggle,
}: {
  session: SessionWithId;
  mark?: CurrentMark;
  expanded: boolean;
  onToggle: () => void;
}) {
  const status = !mark?.marked ? "not marked" : mark.present ? "Present" : "Absent";

  return (
    <>
      <tr
        onClick={onToggle}
        className="cursor-pointer border-b border-border transition-colors hover:bg-secondary/40"
      >
        <td className="whitespace-nowrap px-5 py-3 text-[12px] text-muted-foreground">
          {formatWeekday(session.date)} {formatDate(session.date)}
        </td>
        <td className="px-5 py-3">{session.subject}</td>
        <td className="px-5 py-3 text-[12px] text-muted-foreground">{formatSlot(session.slot)}</td>
        <td className="px-5 py-3">
          <Pill
            tone={
              !mark?.marked ? "neutral" : mark.present ? "lime" : "coral"
            }
          >
            {status}
          </Pill>
        </td>
        <td className="px-5 py-3 text-right text-[11px] text-muted-foreground">
          {expanded ? "Hide" : "Show"}
        </td>
      </tr>

      {expanded && (
        <tr className="border-b border-border">
          <td colSpan={5} className="bg-secondary/30 px-5 py-4">
            <Trail sessionId={session.id} />
          </td>
        </tr>
      )}
    </>
  );
}

function Trail({ sessionId }: { sessionId: bigint }) {
  const identity = useIdentity();

  const { data, isLoading } = useReadContract({
    ...registry,
    functionName: "getTrail",
    args: identity.address ? [sessionId, identity.address] : undefined,
    query: { enabled: Boolean(identity.address) },
  });

  const entries = (data ?? []) as readonly MarkRecord[];

  if (isLoading) {
    return <span className="text-[11px] text-muted-foreground">Reading the history…</span>;
  }

  if (entries.length === 0) {
    return (
      <span className="text-[11px] text-muted-foreground">
        The teacher has not marked this class for you.
      </span>
    );
  }

  return (
    <ol className="grid gap-2">
      {entries.map((entry, index) => (
        <li key={index} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
          <span className="text-muted-foreground">Entry {index + 1}</span>
          <span className={entry.present ? "font-medium text-[hsl(74_52%_24%)]" : "font-medium text-[hsl(3_66%_42%)]"}>
            {entry.present ? "Present" : "Absent"}
          </span>
          <span className="text-muted-foreground">by {shortAddress(entry.markedBy)}</span>
          <span className="text-muted-foreground">
            {formatDate(entry.timestamp)} {formatClock(entry.timestamp)} UTC
          </span>
          {index > 0 ? <Pill tone="amber">Changed</Pill> : null}
        </li>
      ))}
    </ol>
  );
}

function Row({ label, value, title }: { label: string; value: string; title?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border pb-2.5 last:border-b-0 last:pb-0">
      <dt className="text-[11px] uppercase tracking-[0.1em] text-muted-foreground">{label}</dt>
      <dd className="font-mono text-[11px]" title={title}>
        {value}
      </dd>
    </div>
  );
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th
      className={`px-5 py-2.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground ${
        className ?? ""
      }`}
    >
      {children}
    </th>
  );
}

const inputClass =
  "h-10 w-full rounded-lg border border-input bg-card px-3 text-[13px] outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-foreground/40";

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-lg bg-[hsl(3_100%_71%_/_0.18)] px-3 py-2 text-[12px] leading-snug text-[hsl(3_66%_42%)]">
      {children}
    </p>
  );
}

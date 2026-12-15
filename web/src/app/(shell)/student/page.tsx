"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useReadContract, useReadContracts } from "wagmi";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";

import { ConnectGate } from "@/components/role-gate";
import { ExpandableStat } from "@/components/expandable-stat";
import { Button } from "@/components/ui/button";
import { Empty, Field, Meter, Notice, PageHeader, Pill, SectionTitle } from "@/components/kit";
import { REQUEST_STATUS, registry, type MarkRecord } from "@/lib/contract";
import {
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

  // When the office approves a waiting request, greet the student.
  const wasStudent = useRef(identity.isStudent);
  useEffect(() => {
    if (!wasStudent.current && identity.isStudent) {
      toast.success("The office approved you. Here is your record.");
    }
    wasStudent.current = identity.isStudent;
  }, [identity.isStudent]);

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
        <WaitingCard identity={identity} />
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

/** Shown while the request sits with the office. Checks the list on its own. */
function WaitingCard({ identity }: { identity: Identity }) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const timer = window.setInterval(() => void queryClient.invalidateQueries(), 4_000);
    return () => window.clearInterval(timer);
  }, [queryClient]);

  return (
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
        The office compares your name and roll number with the class list, then approves this
        wallet. This page checks the list by itself every few seconds, so your record opens here
        on its own. Leave the tab open.
      </p>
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

      <p className="mt-5 border-t border-border pt-4 text-[12px] text-muted-foreground">
        The office checks this request, and your record opens here after they approve it.
      </p>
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
  const [openCard, setOpenCard] = useState<"attended" | "marked" | "attendance" | "recorded" | null>(null);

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
        <ExpandableStat
          id="attended"
          label="Classes attended"
          value={present}
          open={openCard === "attended"}
          onOpen={() => setOpenCard("attended")}
          onClose={() => setOpenCard(null)}
        >
          <MiniSessions
            empty="Nothing is on the record yet."
            sessions={sessions}
            resolve={(session) => {
              const mark = marks.get(String(session.id));
              if (!mark?.marked) return { label: "Not marked", tone: "neutral" };
              return mark.present
                ? { label: "Present", tone: "lime" }
                : { label: "Absent", tone: "coral" };
            }}
            filter={(session) => Boolean(marks.get(String(session.id))?.present)}
          />
        </ExpandableStat>

        <ExpandableStat
          id="marked"
          label="Classes marked"
          value={marked}
          open={openCard === "marked"}
          onOpen={() => setOpenCard("marked")}
          onClose={() => setOpenCard(null)}
        >
          <MiniSessions
            empty="No marks yet."
            sessions={sessions}
            resolve={(session) => {
              const mark = marks.get(String(session.id));
              return mark?.present
                ? { label: "Present", tone: "lime" }
                : { label: "Absent", tone: "coral" };
            }}
            filter={(session) => Boolean(marks.get(String(session.id))?.marked)}
          />
        </ExpandableStat>

        <ExpandableStat
          id="attendance"
          label="Attendance"
          value={overall}
          unit="%"
          tone={tone}
          meter={overall}
          open={openCard === "attendance"}
          onOpen={() => setOpenCard("attendance")}
          onClose={() => setOpenCard(null)}
        >
          {bySubject.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-muted-foreground">No marks yet.</p>
          ) : (
            <ul className="mt-5 max-h-[46vh] overflow-y-auto">
              {bySubject.map(([subject, entry]) => {
                const value = percentOf(entry.present, entry.marked);
                const subjectTone = value >= 75 ? "lime" : value >= 50 ? "amber" : "coral";

                return (
                  <li key={subject} className="border-b border-border py-2.5 last:border-b-0">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-[13px]">{subject}</span>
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
        </ExpandableStat>

        <ExpandableStat
          id="recorded"
          label="Classes recorded"
          value={sessions.length}
          open={openCard === "recorded"}
          onOpen={() => setOpenCard("recorded")}
          onClose={() => setOpenCard(null)}
        >
          <MiniSessions
            empty="No classes recorded yet."
            sessions={sessions}
            resolve={(session) => {
              const mark = marks.get(String(session.id));
              if (!mark?.marked) return { label: "Not marked", tone: "neutral" };
              return mark.present
                ? { label: "Present", tone: "lime" }
                : { label: "Absent", tone: "coral" };
            }}
          />
        </ExpandableStat>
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
                    <Th>Session</Th>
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

/** A compact session list for inside an expanded card. */
function MiniSessions({
  sessions,
  resolve,
  filter,
  empty,
}: {
  sessions: SessionWithId[];
  resolve: (session: SessionWithId) => { label: string; tone: "lime" | "coral" | "neutral" };
  filter?: (session: SessionWithId) => boolean;
  empty: string;
}) {
  const visible = filter ? sessions.filter(filter) : sessions;

  return (
    <ul className="mt-5 max-h-[46vh] overflow-y-auto">
      {visible.length === 0 ? (
        <li className="py-6 text-center text-[13px] text-muted-foreground">{empty}</li>
      ) : (
        visible.map((session) => {
          const { label, tone } = resolve(session);

          return (
            <li
              key={String(session.id)}
              className="flex items-center justify-between gap-3 border-b border-border py-2.5 last:border-b-0"
            >
              <div className="min-w-0">
                <p className="truncate text-[13px]">{session.subject}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {formatWeekday(session.date)} {formatDate(session.date)} ·{" "}
                  {formatSlot(session.slot)}
                </p>
              </div>
              <Pill tone={tone}>{label}</Pill>
            </li>
          );
        })
      )}
    </ul>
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


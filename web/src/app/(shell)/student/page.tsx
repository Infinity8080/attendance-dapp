"use client";

import { useMemo, useState } from "react";
import { useReadContract, useReadContracts } from "wagmi";
import { registry } from "@/lib/contract";
import { formatClock, formatDate, formatSlot, formatWeekday, percentOf, shortAddress } from "@/lib/format";
import { useIdentity } from "@/lib/role";
import { useSessions, type SessionWithId } from "@/lib/use-sessions";
import { RoleGate } from "@/components/role-gate";
import { Empty, Meter, PageHeader, Panel, PanelHead, SectionLabel, Stat } from "@/components/ui";

type CurrentMark = { marked: boolean; present: boolean };

export default function StudentPage() {
  return (
    <RoleGate need="student">
      <StudentRecord />
    </RoleGate>
  );
}

function StudentRecord() {
  const identity = useIdentity();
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

  const tone = overall >= 75 ? "ledger" : overall >= 50 ? "ochre" : "stamp";

  return (
    <div>
      <PageHeader
        kicker="Section 03 · Student record"
        title={identity.student?.name ?? "Your record"}
        lede="This page reads the contract only. Nothing here can be edited by a student wallet, so the number you see is the number the college sees."
        aside={
          <div className="flex flex-col items-end gap-1.5">
            <span className={`stamp ${identity.student?.active ? "border-ledger/40 text-ledger" : "border-stamp/40 text-stamp"}`}>
              {identity.student?.active ? "Active" : "Inactive"}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-faint">
              Roll {identity.student?.rollNo ?? "—"}
            </span>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Classes present" value={present} hint="lifetime counter" />
        <Stat label="Classes marked" value={marked} hint="every mark counts" />
        <Stat label="Attendance" value={overall} unit="%" tone={tone} hint={<Meter value={overall} tone={tone} />} />
        <Stat
          label="Sessions on chain"
          value={sessions.length}
          hint={`${bySubject.length} subjects`}
        />
      </div>

      <div className="mt-9 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <SectionLabel aside="present ÷ marked">By subject</SectionLabel>

          <Panel>
            {bySubject.length === 0 ? (
              <Empty>No marks recorded yet</Empty>
            ) : (
              <ul>
                {bySubject.map(([subject, entry]) => {
                  const value = percentOf(entry.present, entry.marked);
                  const subjectTone = value >= 75 ? "ledger" : value >= 50 ? "ochre" : "stamp";

                  return (
                    <li key={subject} className="border-b border-ink/10 px-5 py-3.5 last:border-b-0">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-[14px]">{subject}</span>
                        <span className="font-mono text-[11px] tabular-nums text-ink-soft">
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
          </Panel>
        </div>

        <div>
          <SectionLabel aside="on chain">Identity</SectionLabel>

          <Panel>
            <PanelHead title="Wallet" description="The address is the only identity the contract knows." />

            <dl className="grid gap-3 p-5 font-mono text-[11px]">
              <Row label="Address" value={shortAddress(address, 6)} title={address} />
              <Row label="Roll number" value={identity.student?.rollNo ?? "—"} />
              <Row label="Status" value={identity.student?.active ? "Active" : "Inactive"} />
              <Row label="Role" value={identity.role} />
            </dl>
          </Panel>
        </div>
      </div>

      <section className="mt-9">
        <SectionLabel aside="select a row for the trail">Session history</SectionLabel>

        <Panel>
          {sessions.length === 0 ? (
            <Empty>No sessions recorded</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-ink/15">
                    <th className="px-5 py-2.5 font-mono text-[10px] font-normal uppercase tracking-[0.18em] text-ink-faint">
                      Date
                    </th>
                    <th className="px-5 py-2.5 font-mono text-[10px] font-normal uppercase tracking-[0.18em] text-ink-faint">
                      Subject
                    </th>
                    <th className="px-5 py-2.5 font-mono text-[10px] font-normal uppercase tracking-[0.18em] text-ink-faint">
                      Slot
                    </th>
                    <th className="px-5 py-2.5 font-mono text-[10px] font-normal uppercase tracking-[0.18em] text-ink-faint">
                      Mark
                    </th>
                    <th className="px-5 py-2.5 font-mono text-[10px] font-normal uppercase tracking-[0.18em] text-ink-faint">
                      Trail
                    </th>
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
        </Panel>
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
  const status = !mark?.marked ? "unset" : mark.present ? "present" : "absent";
  const statusClass =
    status === "present"
      ? "border-ledger/40 text-ledger"
      : status === "absent"
        ? "border-stamp/40 text-stamp"
        : "border-ink/20 text-ink-faint";

  return (
    <>
      <tr
        onClick={onToggle}
        className={`cursor-pointer border-b border-ink/10 transition-colors hover:bg-paper-deep/50 ${
          expanded ? "bg-paper-deep/60" : ""
        }`}
      >
        <td className="whitespace-nowrap px-5 py-3 font-mono text-[11px] text-ink-soft">
          {formatWeekday(session.date)} {formatDate(session.date)}
        </td>
        <td className="px-5 py-3 text-[14px]">{session.subject}</td>
        <td className="px-5 py-3 font-mono text-[11px] text-ink-faint">{formatSlot(session.slot)}</td>
        <td className="px-5 py-3">
          <span className={`stamp ${statusClass}`}>{status}</span>
        </td>
        <td className="px-5 py-3 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
          {expanded ? "hide −" : "show +"}
        </td>
      </tr>

      {expanded && (
        <tr className="border-b border-ink/10">
          <td colSpan={5} className="bg-paper-deep/30 px-5 py-4">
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

  const entries = (data ?? []) as readonly { present: boolean; timestamp: bigint; markedBy: `0x${string}` }[];

  if (isLoading) {
    return (
      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">Reading trail…</span>
    );
  }

  if (entries.length === 0) {
    return (
      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
        No mark was written for this session
      </span>
    );
  }

  return (
    <ol className="grid gap-1.5">
      {entries.map((entry, index) => (
        <li key={index} className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px]">
          <span className="text-ink-faint">rev {index + 1}</span>
          <span className={entry.present ? "text-ledger" : "text-stamp"}>
            {entry.present ? "present" : "absent"}
          </span>
          <span className="text-ink-faint">by {shortAddress(entry.markedBy)}</span>
          <span className="text-ink-faint">
            at {formatDate(entry.timestamp)} {formatClock(entry.timestamp)} UTC
          </span>
          {index > 0 ? (
            <span className="border border-ochre/40 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.14em] text-ochre">
              corrected
            </span>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

function Row({ label, value, title }: { label: string; value: string; title?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-ink/10 pb-2 last:border-b-0 last:pb-0">
      <dt className="text-[10px] uppercase tracking-[0.14em] text-ink-faint">{label}</dt>
      <dd className="text-ink-soft" title={title}>
        {value}
      </dd>
    </div>
  );
}

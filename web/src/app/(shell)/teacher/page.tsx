"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useReadContract } from "wagmi";
import { registry, type StudentRecord } from "@/lib/contract";
import {
  describeError,
  formatDate,
  formatSlot,
  formatWeekday,
  inputValueToUnix,
  shortAddress,
  todayInputValue,
} from "@/lib/format";
import { useSessionMarks, type MarkState } from "@/lib/use-session-marks";
import { useSessions, type SessionWithId } from "@/lib/use-sessions";
import { useTx } from "@/lib/use-tx";
import { RoleGate } from "@/components/role-gate";
import { Empty, Field, Notice, PageHeader, Panel, PanelHead, SectionLabel } from "@/components/ui";

export default function TeacherPage() {
  return (
    <RoleGate need="teacher">
      <TeacherDesk />
    </RoleGate>
  );
}

function TeacherDesk() {
  const { sessions, total } = useSessions();
  const [selectedId, setSelectedId] = useState<bigint | null>(null);

  const roster = useReadContract({
    ...registry,
    functionName: "getStudents",
    args: [0n, 200n],
    query: { refetchInterval: 5_000 },
  });

  const addresses = useMemo(() => (roster.data?.[0] ?? []) as `0x${string}`[], [roster.data]);
  const records = (roster.data?.[1] ?? []) as StudentRecord[];

  useEffect(() => {
    if (selectedId !== null || sessions.length === 0) return;
    setSelectedId(sessions[0].id);
  }, [sessions, selectedId]);

  const selected = sessions.find((session) => session.id === selectedId) ?? null;
  const subjects = useMemo(() => [...new Set(sessions.map((session) => session.subject))], [sessions]);

  return (
    <div>
      <PageHeader
        kicker="Section 02 · Class register"
        title="Sign the class"
        lede="One transaction saves the whole class. A correction does not erase the old value: the contract appends a new mark with the time and the wallet that made it."
        aside={
          <div className="flex flex-col items-end gap-1.5">
            <span className="stamp border-ledger/40 text-ledger">Teacher key</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-faint">
              {total} sessions on chain
            </span>
          </div>
        }
      />

      <OpenSessionForm subjects={subjects} />

      <div className="mt-8 grid gap-4 lg:grid-cols-[330px_1fr]">
        <div>
          <SectionLabel aside={`${sessions.length} shown`}>Sessions</SectionLabel>

          <Panel className="max-h-[560px] overflow-y-auto">
            {sessions.length === 0 ? (
              <Empty>No sessions yet</Empty>
            ) : (
              <ul>
                {sessions.map((session) => (
                  <li key={String(session.id)}>
                    <SessionTicket
                      session={session}
                      active={session.id === selectedId}
                      onSelect={() => setSelectedId(session.id)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div>
          <SectionLabel aside={selected ? `session #${selected.id.toString()}` : "pick a session"}>
            Mark sheet
          </SectionLabel>

          {selected ? (
            <MarkingSheet
              key={String(selected.id)}
              session={selected}
              addresses={addresses}
              records={records}
            />
          ) : (
            <Panel>
              <Empty>Select a session to open its sheet</Empty>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}

function OpenSessionForm({ subjects }: { subjects: string[] }) {
  const [subject, setSubject] = useState("");
  const [date, setDate] = useState(todayInputValue);
  const [slot, setSlot] = useState("1");
  const [problem, setProblem] = useState<string | null>(null);
  const tx = useTx();

  useEffect(() => {
    if (tx.confirmed) setSubject("");
  }, [tx.confirmed]);

  function submit(event: FormEvent) {
    event.preventDefault();
    setProblem(null);

    if (subject.trim().length === 0) return setProblem("A subject name is required.");

    const unix = inputValueToUnix(date);
    if (unix === 0n) return setProblem("Pick a valid class date.");

    tx.writeContract({
      ...registry,
      functionName: "openSession",
      args: [subject.trim(), unix, Number(slot)],
    });
  }

  return (
    <Panel>
      <PanelHead
        title="Open a session"
        description="A session is unique per subject, date and slot. The same slot on the same day cannot be opened twice."
        aside={<span className="stamp border-ink/20 text-ink-faint">TEACHER_ROLE</span>}
      />

      <form className="p-5" onSubmit={submit}>
        <div className="grid gap-4 md:grid-cols-[1.6fr_1fr_0.8fr_auto] md:items-end">
          <Field label="Subject" hint="Reuse a subject name to keep the ratio readable.">
            <input
              className="field"
              list="subject-options"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              placeholder="Data Structures"
            />
            <datalist id="subject-options">
              {subjects.map((option) => (
                <option key={option} value={option} />
              ))}
            </datalist>
          </Field>

          <Field label="Class date" hint="Stored as UTC midnight.">
            <input
              className="field"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </Field>

          <Field label="Slot">
            <select className="field" value={slot} onChange={(event) => setSlot(event.target.value)}>
              {Array.from({ length: 8 }, (_, index) => index + 1).map((value) => (
                <option key={value} value={value}>
                  {formatSlot(value)}
                </option>
              ))}
            </select>
          </Field>

          <button type="submit" className="btn md:mb-[22px]" disabled={tx.busy}>
            {tx.busy ? "Writing…" : "Open session"}
          </button>
        </div>

        <div className="mt-3 grid gap-2">
          {problem ? <Notice kind="error">{problem}</Notice> : null}
          {tx.error ? <Notice kind="error">{describeError(tx.error) ?? "The transaction did not go through."}</Notice> : null}
          {tx.confirmed ? <Notice kind="ok">Session opened. It is now the newest entry in the list.</Notice> : null}
        </div>
      </form>
    </Panel>
  );
}

function SessionTicket({
  session,
  active,
  onSelect,
}: {
  session: SessionWithId;
  active: boolean;
  onSelect: () => void;
}) {
  const marked = session.presentCount + session.absentCount;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      className={`w-full border-b border-ink/10 px-4 py-3 text-left transition-colors last:border-b-0 ${
        active ? "bg-ink text-paper" : "hover:bg-paper-deep/60"
      }`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="truncate font-display text-[17px] leading-tight">{session.subject}</span>
        <span
          className={`stamp shrink-0 ${
            active
              ? "border-paper/40 text-paper/80"
              : session.open
                ? "border-ledger/40 text-ledger"
                : "border-ink/20 text-ink-faint"
          }`}
        >
          {session.open ? "open" : "locked"}
        </span>
      </div>

      <div
        className={`mt-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] ${
          active ? "text-paper/60" : "text-ink-faint"
        }`}
      >
        <span>
          {formatWeekday(session.date)} {formatDate(session.date)}
        </span>
        <span>{formatSlot(session.slot)}</span>
      </div>

      <div
        className={`mt-1 flex items-center gap-2 font-mono text-[10px] ${
          active ? "text-paper/60" : "text-ink-faint"
        }`}
      >
        <span className="tabular-nums">
          {session.presentCount}/{marked} present
        </span>
        <span className={active ? "text-paper/30" : "text-ink/20"}>·</span>
        <span className="tabular-nums">{session.absentCount} absent</span>
      </div>
    </button>
  );
}

function MarkingSheet({
  session,
  addresses,
  records,
}: {
  session: SessionWithId;
  addresses: `0x${string}`[];
  records: StudentRecord[];
}) {
  const { marks, refetch } = useSessionMarks(session.id, addresses);
  const [draft, setDraft] = useState<Record<string, MarkState>>({});
  const initialized = useRef(false);
  const tx = useTx();
  const lock = useTx();

  useEffect(() => {
    if (initialized.current || marks.size === 0) return;
    setDraft(Object.fromEntries(marks));
    initialized.current = true;
  }, [marks]);

  useEffect(() => {
    if (!tx.confirmed) return;
    initialized.current = false;
    void refetch();
  }, [tx.confirmed, refetch]);

  const changed = addresses.filter(
    (address) => (draft[address] ?? "none") !== (marks.get(address) ?? "none"),
  ).length;

  const presentCount = addresses.filter((address) => draft[address] === "present").length;
  const absentCount = addresses.filter((address) => draft[address] === "absent").length;

  function setState(address: string, next: MarkState) {
    setDraft((previous) => ({
      ...previous,
      [address]: previous[address] === next ? "none" : next,
    }));
  }

  function fill(next: MarkState) {
    setDraft(Object.fromEntries(addresses.map((address) => [address, next])));
  }

  function save() {
    const present = addresses.filter((address) => draft[address] === "present");
    const absent = addresses.filter((address) => draft[address] === "absent");

    tx.writeContract({
      ...registry,
      functionName: "markBatch",
      args: [session.id, present, absent],
    });
  }

  return (
    <Panel>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ink/15 px-5 py-4">
        <div>
          <h2 className="font-display text-[26px] leading-none">{session.subject}</h2>
          <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
            {formatWeekday(session.date)} {formatDate(session.date)} · {formatSlot(session.slot)} ·
            opened by {shortAddress(session.teacher)}
          </p>
        </div>

        <button
          type="button"
          className="btn btn-ghost"
          disabled={lock.busy}
          onClick={() =>
            lock.writeContract({
              ...registry,
              functionName: "setSessionOpen",
              args: [session.id, !session.open],
            })
          }
        >
          {lock.busy ? "Writing…" : session.open ? "Lock session" : "Unlock session"}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 bg-paper-deep/40 px-5 py-2.5">
        <div className="flex items-center gap-2">
          <button type="button" className="btn btn-ghost !px-2.5 !py-1.5" onClick={() => fill("present")}>
            All present
          </button>
          <button type="button" className="btn btn-ghost !px-2.5 !py-1.5" onClick={() => fill("absent")}>
            All absent
          </button>
          <button type="button" className="btn btn-ghost !px-2.5 !py-1.5" onClick={() => fill("none")}>
            Clear
          </button>
        </div>

        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
          {presentCount} present · {absentCount} absent · {addresses.length - presentCount - absentCount} unset
        </span>
      </div>

      {addresses.length === 0 ? (
        <Empty>No students enrolled. Add them from the admin page.</Empty>
      ) : (
        <div className="max-h-[420px] overflow-y-auto">
          {addresses.map((address, index) => {
            const record = records[index];
            const state = draft[address] ?? "none";

            return (
              <div
                key={address}
                className="flex items-center justify-between gap-3 border-b border-ink/10 px-5 py-2.5 transition-colors last:border-b-0 hover:bg-paper-deep/50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="w-[82px] shrink-0 font-mono text-[11px] text-ink-faint">
                    {record?.rollNo ?? "—"}
                  </span>
                  <span className="truncate text-[14px]">{record?.name ?? address}</span>
                  {record && !record.active && (
                    <span className="stamp border-stamp/40 text-stamp">inactive</span>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <Toggle label="P" title="Present" active={state === "present"} tone="ledger" onClick={() => setState(address, "present")} />
                  <Toggle label="A" title="Absent" active={state === "absent"} tone="stamp" onClick={() => setState(address, "absent")} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/15 px-5 py-3.5">
        <div className="grid gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
            {changed === 0 ? "No unsaved change" : `${changed} record${changed === 1 ? "" : "s"} to write`}
          </span>
          {tx.error ? <Notice kind="error">{describeError(tx.error) ?? "The transaction did not go through."}</Notice> : null}
          {lock.error ? <Notice kind="error">{describeError(lock.error) ?? "The transaction did not go through."}</Notice> : null}
          {tx.confirmed ? <Notice kind="ok">Register saved. The trail now holds the new value.</Notice> : null}
        </div>

        <button type="button" className="btn" onClick={save} disabled={changed === 0 || tx.busy || !session.open}>
          {tx.pending ? "Confirm in wallet" : tx.confirming ? "Mining…" : "Save register"}
        </button>
      </div>
    </Panel>
  );
}

function Toggle({
  label,
  title,
  active,
  tone,
  onClick,
}: {
  label: string;
  title: string;
  active: boolean;
  tone: "ledger" | "stamp";
  onClick: () => void;
}) {
  const activeClass = tone === "ledger" ? "border-ledger bg-ledger text-paper" : "border-stamp bg-stamp text-paper";

  return (
    <button
      type="button"
      title={title}
      aria-pressed={active}
      onClick={onClick}
      className={`h-7 w-7 border font-mono text-[11px] uppercase transition-colors ${
        active ? activeClass : "border-ink/20 text-ink-faint hover:border-ink/60 hover:text-ink"
      }`}
    >
      {label}
    </button>
  );
}

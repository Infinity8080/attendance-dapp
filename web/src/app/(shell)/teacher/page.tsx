"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useReadContract } from "wagmi";

import { RoleGate } from "@/components/role-gate";
import { Button } from "@/components/ui/button";
import { Empty, Field, PageHeader, Pill, SectionTitle } from "@/components/kit";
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
import { cn } from "@/lib/utils";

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

  const roster = useReadContract({ ...registry, functionName: "getStudents", args: [0n, 200n] });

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
        eyebrow="Teacher"
        title="Mark the class"
        lede="Pick a subject and a date, then mark the whole room on one sheet. A correction does not erase the old mark: it adds a line with the time and the account that made it."
        aside={
          <div className="flex flex-col items-end gap-2">
            <Pill tone="ink">Teacher account</Pill>
            <span className="text-[12px] text-muted-foreground">{total} classes recorded</span>
          </div>
        }
      />

      <OpenSessionForm subjects={subjects} />

      <div className="mt-8 grid gap-4 lg:grid-cols-[320px_1fr]">
        <div>
          <SectionTitle aside={`${sessions.length} shown`}>Classes</SectionTitle>

          <div className="soft-card max-h-[560px] overflow-y-auto p-1.5">
            {sessions.length === 0 ? (
              <Empty>No classes yet.</Empty>
            ) : (
              <ul className="grid gap-1">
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
          </div>
        </div>

        <div>
          <SectionTitle
            aside={selected ? `class ${selected.id.toString()}` : "pick one on the left"}
          >
            Mark sheet
          </SectionTitle>

          {selected ? (
            <MarkingSheet
              key={String(selected.id)}
              session={selected}
              addresses={addresses}
              records={records}
            />
          ) : (
            <div className="soft-card">
              <Empty>Pick a class to open its sheet.</Empty>
            </div>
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

    if (subject.trim().length === 0) return setProblem("Add the subject name.");

    const unix = inputValueToUnix(date);
    if (unix === 0n) return setProblem("Pick the class date.");

    tx.writeContract({
      ...registry,
      functionName: "openSession",
      args: [subject.trim(), unix, Number(slot)],
    });
  }

  return (
    <div className="soft-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="display text-[21px]">Open a class</h2>
          <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
            One subject, one date, one slot. The same slot on the same day cannot be opened twice.
          </p>
        </div>
      </div>

      <form className="mt-4" onSubmit={submit}>
        <div className="grid gap-3 md:grid-cols-[1.6fr_1fr_0.9fr_auto] md:items-start">
          <Field label="Subject" hint="Reuse a name to group the numbers.">
            <input
              className={inputClass}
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

          <Field label="Date">
            <input
              className={inputClass}
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </Field>

          <Field label="Slot">
            <select
              className={inputClass}
              value={slot}
              onChange={(event) => setSlot(event.target.value)}
            >
              {Array.from({ length: 8 }, (_, index) => index + 1).map((value) => (
                <option key={value} value={value}>
                  {formatSlot(value)}
                </option>
              ))}
            </select>
          </Field>

          <Button type="submit" className="rounded-full md:mt-[26px]" disabled={tx.busy}>
            {tx.busy ? "Saving…" : "Open class"}
          </Button>
        </div>

        {problem || tx.error || tx.confirmed ? (
          <div className="mt-3 grid gap-2">
            {problem ? <Notice>{problem}</Notice> : null}
            {tx.error ? <Notice>{describeError(tx.error)}</Notice> : null}
            {tx.confirmed ? <Notice tone="ok">Class opened. It is the first entry in the list.</Notice> : null}
          </div>
        ) : null}
      </form>
    </div>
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
      className={cn(
        "w-full rounded-xl px-3.5 py-3 text-left transition-colors",
        active ? "bg-secondary" : "hover:bg-secondary/60",
      )}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="truncate text-[14px] font-medium">{session.subject}</span>
        <Pill tone={session.open ? "lime" : "neutral"}>
          {session.open ? "Open" : "Locked"}
        </Pill>
      </div>

      <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
        <span>
          {formatWeekday(session.date)} {formatDate(session.date)}
        </span>
        <span>{formatSlot(session.slot)}</span>
      </div>

      <div className="mt-1 text-[11px] tabular-nums text-muted-foreground">
        {session.presentCount} present · {session.absentCount} absent
        {marked === 0 ? " · not marked" : ""}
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

    tx.writeContract({ ...registry, functionName: "markBatch", args: [session.id, present, absent] });
  }

  return (
    <div className="soft-card overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="display text-[24px] leading-none">{session.subject}</h2>
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            {formatWeekday(session.date)} {formatDate(session.date)} · {formatSlot(session.slot)} ·
            opened by {shortAddress(session.teacher)}
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="rounded-full"
          disabled={lock.busy}
          onClick={() =>
            lock.writeContract({
              ...registry,
              functionName: "setSessionOpen",
              args: [session.id, !session.open],
            })
          }
        >
          {lock.busy ? "Saving…" : session.open ? "Lock class" : "Unlock class"}
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-secondary/40 px-5 py-2.5">
        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="sm" className="rounded-full text-[12px]" onClick={() => fill("present")}>
            All present
          </Button>
          <Button variant="ghost" size="sm" className="rounded-full text-[12px]" onClick={() => fill("absent")}>
            All absent
          </Button>
          <Button variant="ghost" size="sm" className="rounded-full text-[12px]" onClick={() => fill("none")}>
            Clear
          </Button>
        </div>

        <span className="text-[11px] text-muted-foreground">
          {presentCount} present · {absentCount} absent ·{" "}
          {addresses.length - presentCount - absentCount} not marked
        </span>
      </div>

      {addresses.length === 0 ? (
        <Empty>No students on the list. The office adds them from the office page.</Empty>
      ) : (
        <div className="max-h-[420px] overflow-y-auto">
          {addresses.map((address, index) => {
            const record = records[index];
            const state = draft[address] ?? "none";

            return (
              <div
                key={address}
                className="flex items-center justify-between gap-3 border-b border-border px-5 py-2.5 transition-colors last:border-b-0 hover:bg-secondary/40"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="w-[84px] shrink-0 font-mono text-[11px] text-muted-foreground">
                    {record?.rollNo ?? "—"}
                  </span>
                  <span className="truncate text-[13px]">{record?.name ?? address}</span>
                  {record && !record.active ? <Pill tone="neutral">Paused</Pill> : null}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <Toggle
                    label="P"
                    title="Present"
                    active={state === "present"}
                    tone="lime"
                    onClick={() => setState(address, "present")}
                  />
                  <Toggle
                    label="A"
                    title="Absent"
                    active={state === "absent"}
                    tone="coral"
                    onClick={() => setState(address, "absent")}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3.5">
        <div className="grid gap-1.5">
          <span className="text-[11px] text-muted-foreground">
            {changed === 0
              ? "Nothing to save yet"
              : `${changed} ${changed === 1 ? "student" : "students"} changed`}
          </span>
          {tx.error || lock.error ? <Notice>{describeError(tx.error ?? lock.error)}</Notice> : null}
          {tx.confirmed ? <Notice tone="ok">Saved. The new mark is on the record.</Notice> : null}
        </div>

        <Button
          className="rounded-full"
          onClick={save}
          disabled={changed === 0 || tx.busy || !session.open}
        >
          {tx.pending ? "Confirm in your wallet" : tx.confirming ? "Saving…" : "Save the class"}
        </Button>
      </div>
    </div>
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
  tone: "lime" | "coral";
  onClick: () => void;
}) {
  const activeClass = tone === "lime" ? "border-lime bg-lime text-foreground" : "border-coral bg-coral text-foreground";

  return (
    <button
      type="button"
      title={title}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "h-8 w-8 rounded-lg border text-[12px] font-medium transition-colors",
        active ? activeClass : "border-input text-muted-foreground hover:border-foreground/40 hover:text-foreground",
      )}
    >
      {label}
    </button>
  );
}

const inputClass =
  "h-9 w-full rounded-lg border border-input bg-card px-3 text-[13px] outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-foreground/40";

function Notice({ children, tone = "error" }: { children: React.ReactNode; tone?: "error" | "ok" }) {
  return (
    <p
      className={
        tone === "ok"
          ? "rounded-lg bg-[hsl(68_71%_57%_/_0.25)] px-3 py-2 text-[12px] leading-snug text-[hsl(74_52%_24%)]"
          : "rounded-lg bg-[hsl(3_100%_71%_/_0.18)] px-3 py-2 text-[12px] leading-snug text-[hsl(3_66%_42%)]"
      }
    >
      {children}
    </p>
  );
}

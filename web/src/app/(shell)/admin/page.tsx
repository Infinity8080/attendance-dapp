"use client";

import { useEffect, useState, type FormEvent } from "react";
import { isAddress } from "viem";
import { useReadContract } from "wagmi";

import { RoleGate } from "@/components/role-gate";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Empty, Field, Meter, PageHeader, Pill, SectionTitle } from "@/components/kit";
import {
  registry,
  type RegistrationRequestRecord,
  type StudentRecord,
} from "@/lib/contract";
import { describeError, formatClock, formatDate, percentOf, shortAddress } from "@/lib/format";
import { useTx } from "@/lib/use-tx";

export default function AdminPage() {
  return (
    <RoleGate need="admin">
      <AdminConsole />
    </RoleGate>
  );
}

function AdminConsole() {
  const roster = useReadContract({ ...registry, functionName: "getStudents", args: [0n, 200n] });
  const staff = useReadContract({ ...registry, functionName: "getTeachers" });
  const pending = useReadContract({ ...registry, functionName: "getPendingRequests" });

  const addresses = (roster.data?.[0] ?? []) as `0x${string}`[];
  const records = (roster.data?.[1] ?? []) as StudentRecord[];
  const teachers = (staff.data ?? []) as `0x${string}`[];
  const waitingWallets = (pending.data?.[0] ?? []) as `0x${string}`[];
  const waitingRequests = (pending.data?.[1] ?? []) as RegistrationRequestRecord[];

  const activeCount = records.filter((record) => record.active).length;

  return (
    <div>
      <PageHeader
        eyebrow="Office"
        title="The class list"
        lede="Students ask to join from their own wallet. You check the name and the roll number, then approve. You can also add a student by hand or appoint a teacher."
        aside={
          <div className="flex flex-col items-end gap-2">
            <Pill tone="ink">Office account</Pill>
            <span className="text-[12px] text-muted-foreground">
              {activeCount} active · {records.length} enrolled
            </span>
          </div>
        }
      />

      <section className="mb-10">
        <SectionTitle aside={waitingWallets.length === 0 ? "nothing waiting" : "needs your answer"}>
          Sign-up requests
        </SectionTitle>

        <div className="soft-card overflow-hidden">
          {waitingWallets.length === 0 ? (
            <Empty>No one is waiting. A student can send a request from the student page.</Empty>
          ) : (
            <ul>
              {waitingWallets.map((wallet, index) => (
                <RequestRow
                  key={wallet}
                  wallet={wallet}
                  request={waitingRequests[index]}
                />
              ))}
            </ul>
          )}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <EnrolStudentForm />
        <AppointTeacherForm />
      </div>

      <section className="mt-10">
        <SectionTitle aside={`${records.length} on the list`}>Students</SectionTitle>

        <div className="soft-card overflow-hidden">
          {records.length === 0 ? (
            <Empty>No students yet.</Empty>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Roll</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Wallet</TableHead>
                    <TableHead>Attendance</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Change</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {addresses.map((address, index) => (
                    <StudentRow key={address} address={address} record={records[index]} />
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </section>

      <section className="mt-10">
        <SectionTitle aside={`${teachers.length} appointed`}>Teachers</SectionTitle>

        <div className="soft-card overflow-hidden">
          {teachers.length === 0 ? (
            <Empty>No teachers appointed.</Empty>
          ) : (
            <ul>
              {teachers.map((teacher) => (
                <li
                  key={teacher}
                  className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3 last:border-b-0"
                >
                  <span className="font-mono text-[12px] text-muted-foreground">{teacher}</span>
                  <DismissTeacher address={teacher} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

function RequestRow({
  wallet,
  request,
}: {
  wallet: `0x${string}`;
  request: RegistrationRequestRecord;
}) {
  const approve = useTx();
  const reject = useTx();
  const busy = approve.busy || reject.busy;

  return (
    <li className="border-b border-border px-5 py-4 last:border-b-0">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[14px] font-medium">{request?.name ?? "Unnamed"}</span>
            <span className="font-mono text-[11px] text-muted-foreground">
              {request?.rollNo ?? "—"}
            </span>
            <Pill tone="amber">Waiting</Pill>
          </div>
          <p className="mt-1 font-mono text-[11px] text-muted-foreground">
            {shortAddress(wallet, 6)} · asked on {formatDate(request?.requestedAt ?? 0n)}{" "}
            {formatClock(request?.requestedAt ?? 0n)} UTC
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="rounded-full"
            disabled={busy}
            onClick={() =>
              reject.writeContract({
                ...registry,
                functionName: "rejectRegistration",
                args: [wallet],
              })
            }
          >
            {reject.busy ? "Sending…" : "Decline"}
          </Button>
          <Button
            size="sm"
            className="rounded-full"
            disabled={busy}
            onClick={() =>
              approve.writeContract({
                ...registry,
                functionName: "approveRegistration",
                args: [wallet],
              })
            }
          >
            {approve.busy ? "Sending…" : "Approve"}
          </Button>
        </div>
      </div>

      {approve.error || reject.error ? (
        <p className="mt-2 text-[12px] text-[hsl(3_66%_42%)]">
          {describeError(approve.error ?? reject.error)}
        </p>
      ) : null}
    </li>
  );
}

function EnrolStudentForm() {
  const [wallet, setWallet] = useState("");
  const [name, setName] = useState("");
  const [roll, setRoll] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const tx = useTx();

  useEffect(() => {
    if (!tx.confirmed) return;
    setWallet("");
    setName("");
    setRoll("");
  }, [tx.confirmed]);

  function submit(event: FormEvent) {
    event.preventDefault();
    setProblem(null);

    if (!isAddress(wallet)) return setProblem("That is not a wallet address.");
    if (name.trim().length === 0) return setProblem("Add the full name.");
    if (roll.trim().length === 0) return setProblem("Add the roll number.");

    tx.writeContract({
      ...registry,
      functionName: "registerStudent",
      args: [wallet, name.trim(), roll.trim()],
    });
  }

  return (
    <div className="soft-card p-5">
      <h2 className="display text-[21px]">Add a student by hand</h2>
      <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
        Use this when the student cannot connect. The wallet becomes their identity.
      </p>

      <form className="mt-4 grid gap-3" onSubmit={submit}>
        <Field label="Wallet address">
          <input
            className={inputClass}
            value={wallet}
            onChange={(event) => setWallet(event.target.value)}
            placeholder="0x90F7…b906"
            spellCheck={false}
            autoComplete="off"
          />
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Full name">
            <input
              className={inputClass}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Aarav Mehta"
            />
          </Field>
          <Field label="Roll number">
            <input
              className={inputClass}
              value={roll}
              onChange={(event) => setRoll(event.target.value)}
              placeholder="BCS21-008"
            />
          </Field>
        </div>

        {problem ? <Notice>{problem}</Notice> : null}
        {tx.error ? <Notice>{describeError(tx.error)}</Notice> : null}
        {tx.confirmed ? <Notice tone="ok">Student added to the list.</Notice> : null}

        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="text-[11px] text-muted-foreground">
            {tx.pending ? "Confirm in your wallet" : tx.confirming ? "Saving…" : "One transaction"}
          </span>
          <Button type="submit" className="rounded-full" disabled={tx.busy}>
            {tx.busy ? "Saving…" : "Add student"}
          </Button>
        </div>
      </form>
    </div>
  );
}

function AppointTeacherForm() {
  const [wallet, setWallet] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const tx = useTx();

  useEffect(() => {
    if (tx.confirmed) setWallet("");
  }, [tx.confirmed]);

  function submit(event: FormEvent) {
    event.preventDefault();
    setProblem(null);
    if (!isAddress(wallet)) return setProblem("That is not a wallet address.");

    tx.writeContract({ ...registry, functionName: "addTeacher", args: [wallet] });
  }

  return (
    <div className="soft-card p-5">
      <h2 className="display text-[21px]">Appoint a teacher</h2>
      <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
        A teacher can open a class and mark the room. Nothing else.
      </p>

      <form className="mt-4 grid gap-3" onSubmit={submit}>
        <Field label="Wallet address" hint="The teacher connects with this account.">
          <input
            className={inputClass}
            value={wallet}
            onChange={(event) => setWallet(event.target.value)}
            placeholder="0x7099…79C8"
            spellCheck={false}
            autoComplete="off"
          />
        </Field>

        <div className="grid gap-1.5 rounded-xl bg-secondary/70 p-3 text-[11px] text-muted-foreground">
          <div className="flex items-center justify-between">
            <span>Teacher account one</span>
            <span className="font-mono">0x7099…79C8</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Teacher account two</span>
            <span className="font-mono">0x3C44…93BC</span>
          </div>
        </div>

        {problem ? <Notice>{problem}</Notice> : null}
        {tx.error ? <Notice>{describeError(tx.error)}</Notice> : null}
        {tx.confirmed ? <Notice tone="ok">Teacher appointed.</Notice> : null}

        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="text-[11px] text-muted-foreground">
            {tx.pending ? "Confirm in your wallet" : tx.confirming ? "Saving…" : "One transaction"}
          </span>
          <Button type="submit" className="rounded-full" disabled={tx.busy}>
            {tx.busy ? "Saving…" : "Appoint"}
          </Button>
        </div>
      </form>
    </div>
  );
}

function StudentRow({ address, record }: { address: `0x${string}`; record: StudentRecord }) {
  const presence = percentOf(record.presentCount, record.markedCount);
  const tone = presence >= 75 ? "lime" : presence >= 50 ? "amber" : "coral";
  const tx = useTx();

  return (
    <TableRow>
      <TableCell className="font-mono text-[12px] text-muted-foreground">{record.rollNo}</TableCell>
      <TableCell className="font-medium">{record.name}</TableCell>
      <TableCell className="font-mono text-[11px] text-muted-foreground" title={address}>
        {shortAddress(address, 5)}
      </TableCell>
      <TableCell>
        <div className="flex w-[140px] items-center gap-2">
          <Meter value={presence} tone={tone} />
          <span className="w-9 text-right font-mono text-[11px] tabular-nums">{presence}%</span>
        </div>
      </TableCell>
      <TableCell>
        <Pill tone={record.active ? "lime" : "neutral"}>
          {record.active ? "Active" : "Paused"}
        </Pill>
      </TableCell>
      <TableCell className="text-right">
        <button
          type="button"
          disabled={tx.busy}
          onClick={() =>
            tx.writeContract({
              ...registry,
              functionName: "setStudentActive",
              args: [address, !record.active],
            })
          }
          className="text-[12px] text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground disabled:opacity-40"
        >
          {tx.busy ? "…" : record.active ? "Pause" : "Resume"}
        </button>
      </TableCell>
    </TableRow>
  );
}

function DismissTeacher({ address }: { address: `0x${string}` }) {
  const tx = useTx();

  return (
    <Button
      variant="ghost"
      size="sm"
      className="rounded-full text-[12px] text-muted-foreground"
      disabled={tx.busy}
      onClick={() =>
        tx.writeContract({ ...registry, functionName: "removeTeacher", args: [address] })
      }
    >
      {tx.busy ? "…" : "Remove"}
    </Button>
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

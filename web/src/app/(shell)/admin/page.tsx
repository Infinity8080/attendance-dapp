"use client";

import { useEffect, useState, type FormEvent } from "react";
import { isAddress } from "viem";
import { useReadContract } from "wagmi";
import { registry, type StudentRecord } from "@/lib/contract";
import { describeError, percentOf, shortAddress } from "@/lib/format";
import { useTx } from "@/lib/use-tx";
import { RoleGate } from "@/components/role-gate";
import {
  Empty,
  Field,
  Meter,
  Notice,
  PageHeader,
  Panel,
  PanelHead,
  SectionLabel,
} from "@/components/ui";

const POLL = { refetchInterval: 3_000 } as const;

export default function AdminPage() {
  return (
    <RoleGate need="admin">
      <AdminConsole />
    </RoleGate>
  );
}

function AdminConsole() {
  const roster = useReadContract({
    ...registry,
    functionName: "getStudents",
    args: [0n, 200n],
    query: POLL,
  });

  const staff = useReadContract({
    ...registry,
    functionName: "getTeachers",
    query: POLL,
  });

  const addresses = (roster.data?.[0] ?? []) as `0x${string}`[];
  const records = (roster.data?.[1] ?? []) as StudentRecord[];
  const teachers = (staff.data ?? []) as `0x${string}`[];

  const activeCount = records.filter((record) => record.active).length;

  return (
    <div>
      <PageHeader
        kicker="Section 01 · Administration"
        title="Keep the roster honest"
        lede="Only this wallet can write to the roster. Enrol a student, appoint a teacher, or retire a wallet from the register. Every change is a transaction."
        aside={
          <div className="flex flex-col items-end gap-1.5">
            <span className="stamp border-ledger/40 text-ledger">Admin key</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-faint">
              {activeCount} active · {records.length} enrolled
            </span>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <EnrolStudentForm />
        <AppointTeacherForm />
      </div>

      <section className="mt-10">
        <SectionLabel aside={`${records.length} on chain`}>The roster</SectionLabel>

        <Panel>
          <PanelHead
            title="Students"
            description="Presence is the lifetime counter kept by the contract, not a value the frontend invents."
            aside={<span className="stamp border-ink/20 text-ink-faint">read + write</span>}
          />

          {records.length === 0 ? (
            <Empty>No students enrolled yet</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-ink/15">
                    <Th>Roll</Th>
                    <Th>Name</Th>
                    <Th>Wallet</Th>
                    <Th>Presence</Th>
                    <Th>Status</Th>
                    <Th> </Th>
                  </tr>
                </thead>
                <tbody>
                  {addresses.map((address, index) => (
                    <StudentRow key={address} address={address} record={records[index]} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </section>

      <section className="mt-10">
        <SectionLabel aside={`${teachers.length} appointed`}>Teaching staff</SectionLabel>

        <Panel>
          <PanelHead title="Teachers" description="These wallets may open a session and sign a register." />

          {teachers.length === 0 ? (
            <Empty>No teachers appointed</Empty>
          ) : (
            <ul>
              {teachers.map((teacher) => (
                <li
                  key={teacher}
                  className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 px-5 py-3 last:border-b-0"
                >
                  <span className="font-mono text-[12px] text-ink-soft">{teacher}</span>
                  <DismissTeacher address={teacher} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </section>
    </div>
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

    if (!isAddress(wallet)) return setProblem("The wallet must be a 0x address with 40 hex characters.");
    if (name.trim().length === 0) return setProblem("A name is required.");
    if (roll.trim().length === 0) return setProblem("A roll number is required.");

    tx.writeContract({
      ...registry,
      functionName: "registerStudent",
      args: [wallet, name.trim(), roll.trim()],
    });
  }

  return (
    <Panel>
      <PanelHead title="Enrol a student" description="The wallet becomes the student identity." />

      <form className="grid gap-4 p-5" onSubmit={submit}>
        <Field label="Wallet address" hint="Use one of the Anvil accounts for the demo.">
          <input
            className="field"
            value={wallet}
            onChange={(event) => setWallet(event.target.value)}
            placeholder="0x90F7…b906"
            spellCheck={false}
            autoComplete="off"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name">
            <input
              className="field"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Aarav Mehta"
            />
          </Field>
          <Field label="Roll number">
            <input
              className="field"
              value={roll}
              onChange={(event) => setRoll(event.target.value)}
              placeholder="BCS21-008"
            />
          </Field>
        </div>

        {problem ? <Notice kind="error">{problem}</Notice> : null}
        {tx.error ? <Notice kind="error">{describeError(tx.error) ?? "The transaction did not go through."}</Notice> : null}
        {tx.confirmed ? <Notice kind="ok">Student written to the roster.</Notice> : null}

        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
            {tx.pending ? "Confirm in wallet" : tx.confirming ? "Mining…" : "One transaction"}
          </span>
          <button type="submit" className="btn" disabled={tx.busy}>
            {tx.busy ? "Writing…" : "Register student"}
          </button>
        </div>
      </form>
    </Panel>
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
    if (!isAddress(wallet)) return setProblem("The wallet must be a 0x address with 40 hex characters.");

    tx.writeContract({
      ...registry,
      functionName: "addTeacher",
      args: [wallet],
    });
  }

  return (
    <Panel>
      <PanelHead title="Appoint a teacher" description="Grants the TEACHER role on the contract." />

      <form className="grid gap-4 p-5" onSubmit={submit}>
        <Field label="Wallet address" hint="An admin cannot sign a register until appointed.">
          <input
            className="field"
            value={wallet}
            onChange={(event) => setWallet(event.target.value)}
            placeholder="0x7099…79C8"
            spellCheck={false}
            autoComplete="off"
          />
        </Field>

        <div className="grid gap-3 border border-ink/10 bg-paper-deep/40 p-3 font-mono text-[11px] text-ink-soft">
          <div className="flex items-center justify-between">
            <span>Seeded teacher 01</span>
            <span>0x7099…79C8</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Seeded teacher 02</span>
            <span>0x3C44…93BC</span>
          </div>
        </div>

        {problem ? <Notice kind="error">{problem}</Notice> : null}
        {tx.error ? <Notice kind="error">{describeError(tx.error) ?? "The transaction did not go through."}</Notice> : null}
        {tx.confirmed ? <Notice kind="ok">Teacher appointed.</Notice> : null}

        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
            {tx.pending ? "Confirm in wallet" : tx.confirming ? "Mining…" : "Grants TEACHER_ROLE"}
          </span>
          <button type="submit" className="btn" disabled={tx.busy}>
            {tx.busy ? "Writing…" : "Appoint teacher"}
          </button>
        </div>
      </form>
    </Panel>
  );
}

function StudentRow({ address, record }: { address: `0x${string}`; record: StudentRecord }) {
  const presence = percentOf(record.presentCount, record.markedCount);
  const tx = useTx();

  return (
    <tr className="border-b border-ink/10 transition-colors last:border-b-0 hover:bg-paper-deep/50">
      <Td>
        <span className="font-mono text-[12px]">{record.rollNo}</span>
      </Td>
      <Td>
        <span className="font-medium">{record.name}</span>
      </Td>
      <Td>
        <span className="font-mono text-[11px] text-ink-faint" title={address}>
          {shortAddress(address, 5)}
        </span>
      </Td>
      <Td>
        <div className="flex w-[130px] items-center gap-2">
          <Meter value={presence} tone={presence >= 75 ? "ledger" : presence >= 50 ? "ochre" : "stamp"} />
          <span className="font-mono text-[11px] tabular-nums text-ink-soft">{presence}%</span>
        </div>
      </Td>
      <Td>
        <span className={`stamp ${record.active ? "border-ledger/40 text-ledger" : "border-stamp/40 text-stamp"}`}>
          {record.active ? "Active" : "Inactive"}
        </span>
      </Td>
      <Td>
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
          className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint underline decoration-ink/25 underline-offset-4 transition-colors hover:text-stamp disabled:opacity-40"
        >
          {tx.busy ? "…" : record.active ? "Deactivate" : "Reactivate"}
        </button>
      </Td>
    </tr>
  );
}

function DismissTeacher({ address }: { address: `0x${string}` }) {
  const tx = useTx();

  return (
    <button
      type="button"
      disabled={tx.busy}
      onClick={() => tx.writeContract({ ...registry, functionName: "removeTeacher", args: [address] })}
      className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint underline decoration-ink/25 underline-offset-4 transition-colors hover:text-stamp disabled:opacity-40"
    >
      {tx.busy ? "…" : "Remove"}
    </button>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="px-5 py-2.5 font-mono text-[10px] font-normal uppercase tracking-[0.18em] text-ink-faint">
      {children}
    </th>
  );
}

function Td({ children }: { children: React.ReactNode }) {
  return <td className="px-5 py-3 align-middle">{children}</td>;
}

import { createPublicClient, http } from "viem";
import { foundry } from "viem/chains";
import { registry, registryChainId, type SessionRecord } from "./contract";

const RPC_URL = process.env.LEDGER_RPC_URL ?? "http://127.0.0.1:8545";

export type LedgerSession = {
  id: number;
  subject: string;
  date: number;
  slot: number;
  present: number;
  absent: number;
  open: boolean;
  teacher: `0x${string}`;
};

export type LedgerSnapshot = {
  online: boolean;
  error?: string;
  chainId: number;
  blockNumber: number;
  students: number;
  sessions: LedgerSession[];
  totals: { present: number; absent: number; marks: number; presence: number };
};

const emptySnapshot = (error: string): LedgerSnapshot => ({
  online: false,
  error,
  chainId: registryChainId,
  blockNumber: 0,
  students: 0,
  sessions: [],
  totals: { present: 0, absent: 0, marks: 0, presence: 0 },
});

/**
 * Reads the whole public ledger on the server.
 * Used by the landing page and by GET /api/ledger, so a visitor needs no wallet.
 */
export async function readLedger(): Promise<LedgerSnapshot> {
  const client = createPublicClient({
    chain: foundry,
    transport: http(RPC_URL, { timeout: 4_000, retryCount: 0 }),
  });

  try {
    const [students, sessionCount, blockNumber] = await Promise.all([
      client.readContract({ ...registry, functionName: "studentCount" }),
      client.readContract({ ...registry, functionName: "sessionCount" }),
      client.getBlockNumber(),
    ]);

    const total = Number(sessionCount);
    const raw =
      total === 0
        ? []
        : ((await client.readContract({
            ...registry,
            functionName: "getSessions",
            args: [0n, BigInt(Math.min(total, 200))],
          })) as unknown as SessionRecord[]);

    const sessions: LedgerSession[] = raw
      .map((session, index) => ({
        id: index,
        subject: session.subject,
        date: Number(session.date),
        slot: Number(session.slot),
        present: Number(session.presentCount),
        absent: Number(session.absentCount),
        open: session.open,
        teacher: session.teacher,
      }))
      .reverse();

    const present = sessions.reduce((sum, session) => sum + session.present, 0);
    const absent = sessions.reduce((sum, session) => sum + session.absent, 0);
    const marks = present + absent;

    return {
      online: true,
      chainId: registryChainId,
      blockNumber: Number(blockNumber),
      students: Number(students),
      sessions,
      totals: {
        present,
        absent,
        marks,
        presence: marks === 0 ? 0 : Math.round((present / marks) * 100),
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message.split("\n")[0] : "Unknown RPC error";
    return emptySnapshot(message);
  }
}

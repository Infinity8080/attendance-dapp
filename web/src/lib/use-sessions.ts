"use client";

import { useMemo } from "react";
import { useReadContract } from "wagmi";
import { registry, type SessionRecord } from "./contract";

export type SessionWithId = SessionRecord & { id: bigint };

const PAGE = 200;

/** Reads every session once and returns them newest first. */
export function useSessions() {
  const countQuery = useReadContract({
    ...registry,
    functionName: "sessionCount",
    query: { refetchInterval: 4_000 },
  });

  const total = Number(countQuery.data ?? 0n);
  const limit = Math.min(total, PAGE);

  const listQuery = useReadContract({
    ...registry,
    functionName: "getSessions",
    args: [0n, BigInt(limit)],
    query: { enabled: total > 0, refetchInterval: 4_000 },
  });

  const sessions = useMemo<SessionWithId[]>(() => {
    const raw = (listQuery.data ?? []) as SessionRecord[];
    return raw
      .map((session, index) => ({ ...session, id: BigInt(index) }))
      .reverse();
  }, [listQuery.data]);

  return {
    sessions,
    total,
    isLoading: countQuery.isLoading || (total > 0 && listQuery.isLoading),
    refetch: async () => {
      await Promise.all([countQuery.refetch(), listQuery.refetch()]);
    },
  };
}

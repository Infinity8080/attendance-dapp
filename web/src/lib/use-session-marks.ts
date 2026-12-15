"use client";

import { useMemo } from "react";
import { useReadContracts } from "wagmi";
import { registry } from "./contract";

export type MarkState = "none" | "present" | "absent";

/** Reads the current mark for every student in one session. */
export function useSessionMarks(sessionId: bigint | null, addresses: `0x${string}`[]) {
  const contracts = useMemo(
    () =>
      addresses.map((address) => ({
        ...registry,
        functionName: "getMark" as const,
        args: [sessionId ?? 0n, address] as const,
      })),
    [addresses, sessionId],
  );

  const query = useReadContracts({
    contracts,
    query: { enabled: sessionId !== null && addresses.length > 0 },
  });

  const marks = useMemo(() => {
    const map = new Map<string, MarkState>();

    addresses.forEach((address, index) => {
      const entry = query.data?.[index];
      const result = entry?.status === "success" ? (entry.result as readonly [boolean, boolean]) : undefined;

      if (!result) {
        map.set(address, "none");
        return;
      }

      const [marked, present] = result;
      map.set(address, marked ? (present ? "present" : "absent") : "none");
    });

    return map;
  }, [addresses, query.data]);

  return {
    marks,
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}

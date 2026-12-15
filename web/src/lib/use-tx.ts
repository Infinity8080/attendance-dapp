"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useWaitForTransactionReceipt, useWriteContract } from "wagmi";

/** One write path with a shared pending and confirmation state. */
export function useTx() {
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract();
  const receipt = useWaitForTransactionReceipt({ hash });
  const queryClient = useQueryClient();

  // A confirmed write changes what every other card should show.
  // Invalidating here keeps the pages live without a polling timer.
  useEffect(() => {
    if (receipt.isSuccess) void queryClient.invalidateQueries();
  }, [receipt.isSuccess, queryClient]);

  return {
    writeContract,
    hash,
    error,
    reset,
    pending: isPending,
    confirming: receipt.isLoading,
    busy: isPending || receipt.isLoading,
    confirmed: receipt.isSuccess,
    receipt: receipt.data,
  };
}

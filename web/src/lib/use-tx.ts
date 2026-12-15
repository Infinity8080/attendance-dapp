"use client";

import { useWaitForTransactionReceipt, useWriteContract } from "wagmi";

/** One write path with a shared pending and confirmation state. */
export function useTx() {
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract();
  const receipt = useWaitForTransactionReceipt({ hash });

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

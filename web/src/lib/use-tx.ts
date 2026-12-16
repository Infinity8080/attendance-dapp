"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useWaitForTransactionReceipt, useWriteContract } from "wagmi";

import { describeError } from "./format";

/** One friendly line per action, shown when the write lands. */
const MESSAGES: Record<string, string> = {
  requestRegistration: "Request sent. The office will look at it soon.",
  approveRegistration: "Approved. The student is on the list.",
  rejectRegistration: "Declined. The student can send a new one.",
  registerStudent: "Student added to the list.",
  addTeacher: "Teacher appointed.",
  removeTeacher: "Teacher removed.",
  setStudentActive: "Roster updated.",
  openSession: "Class opened. Everyone starts present — tap A for the absentees.",
  markBatch: "Saved. The new marks are on the record.",
};

function successMessage(functionName?: string, args?: readonly unknown[]): string {
  if (functionName === "setSessionOpen") {
    return args?.[1] ? "Class unlocked." : "Class locked. No new marks can land.";
  }
  return (functionName && MESSAGES[functionName]) ?? "Saved to the ledger.";
}

/** One write path with shared pending state and friendly toasts. */
export function useTx() {
  const { writeContract, variables, data: hash, isPending, error, reset } = useWriteContract();
  const receipt = useWaitForTransactionReceipt({ hash });
  const queryClient = useQueryClient();

  // A confirmed write changes what every other card should show. Invalidating
  // here keeps the pages live without a polling timer.
  useEffect(() => {
    if (!receipt.isSuccess) return;
    void queryClient.invalidateQueries();
    toast.success(successMessage(variables?.functionName, variables?.args));
  }, [receipt.isSuccess, queryClient, variables]);

  // A failed write explains itself in a toast, next to the wallet.
  useEffect(() => {
    if (error) toast.error(describeError(error) ?? "The transaction did not go through.");
  }, [error]);

  // A write that never lands is usually a wallet problem (a stale nonce after
  // a chain restart). Say so after a pause, instead of waiting in silence.
  useEffect(() => {
    if (!receipt.isLoading || !hash) return;
    const timer = window.setTimeout(() => {
      toast(
        "Still waiting for the block. If MetaMask keeps showing 'submitted', clear its activity data: Settings > Advanced > Clear activity and nonce data, then try again.",
      );
    }, 12_000);
    return () => window.clearTimeout(timer);
  }, [receipt.isLoading, hash]);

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

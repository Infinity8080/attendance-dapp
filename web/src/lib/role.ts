"use client";

import { useAccount, useReadContract } from "wagmi";
import { registry, type StudentRecord } from "./contract";

export type Role = "admin" | "teacher" | "student" | "guest";

export type Identity = {
  address?: `0x${string}`;
  isConnected: boolean;
  isAdmin: boolean;
  isTeacher: boolean;
  isStudent: boolean;
  student?: StudentRecord;
  role: Role;
};

/** Reads the three role checks for the connected wallet. */
export function useIdentity(): Identity {
  const { address, isConnected } = useAccount();
  const enabled = Boolean(address);
  const args = address ? ([address] as const) : undefined;

  const adminQuery = useReadContract({
    ...registry,
    functionName: "isAdmin",
    args,
    query: { enabled },
  });

  const teacherQuery = useReadContract({
    ...registry,
    functionName: "isTeacher",
    args,
    query: { enabled },
  });

  const studentQuery = useReadContract({
    ...registry,
    functionName: "getStudent",
    args,
    query: { enabled },
  });

  const isAdmin = Boolean(adminQuery.data);
  const isTeacher = Boolean(teacherQuery.data);
  const student = studentQuery.data as StudentRecord | undefined;
  const isStudent = Boolean(student?.registered);

  const role: Role = isAdmin ? "admin" : isTeacher ? "teacher" : isStudent ? "student" : "guest";

  return { address, isConnected, isAdmin, isTeacher, isStudent, student, role };
}

import { attendanceAbi } from "./abi";
import deployment from "./deployment.json";

export const registryAddress = deployment.address as `0x${string}`;
export const registryChainId = deployment.chainId;

/** Shared contract target. Spread this into every wagmi hook. */
export const registry = {
  address: registryAddress,
  abi: attendanceAbi,
} as const;

export type StudentRecord = {
  name: string;
  rollNo: string;
  registered: boolean;
  active: boolean;
  presentCount: number;
  markedCount: number;
};

export type SessionRecord = {
  subject: string;
  date: bigint;
  slot: number;
  teacher: `0x${string}`;
  createdAt: bigint;
  open: boolean;
  presentCount: number;
  absentCount: number;
};

export type MarkRecord = {
  present: boolean;
  timestamp: bigint;
  markedBy: `0x${string}`;
};

/** 0 none, 1 pending, 2 approved, 3 rejected. */
export type RegistrationRequestRecord = {
  name: string;
  rollNo: string;
  requestedAt: bigint;
  status: number;
};

export const REQUEST_STATUS = {
  none: 0,
  pending: 1,
  approved: 2,
  rejected: 3,
} as const;

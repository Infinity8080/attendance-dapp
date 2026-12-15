import { NextResponse } from "next/server";
import { readLedger } from "@/lib/ledger";

export const dynamic = "force-dynamic";

/**
 * Public, wallet-free view of the register.
 *   curl http://localhost:3000/api/ledger
 */
export async function GET() {
  const snapshot = await readLedger();

  return NextResponse.json(snapshot, {
    status: snapshot.online ? 200 : 503,
    headers: { "cache-control": "no-store" },
  });
}

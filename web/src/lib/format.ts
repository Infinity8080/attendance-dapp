export function shortAddress(address?: string, size = 4): string {
  if (!address) return "";
  if (address.length <= size * 2 + 2) return address;
  return `${address.slice(0, size + 2)}…${address.slice(-size)}`;
}

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const weekdayFormatter = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });

/** Session dates are stored as UTC midnight, so every formatter pins UTC. */
export function formatDate(unix: number | bigint): string {
  return dateFormatter.format(new Date(Number(unix) * 1000));
}

export function formatWeekday(unix: number | bigint): string {
  return weekdayFormatter.format(new Date(Number(unix) * 1000)).toUpperCase();
}

export function formatClock(unix: number | bigint): string {
  const date = new Date(Number(unix) * 1000);
  return `${String(date.getUTCHours()).padStart(2, "0")}:${String(date.getUTCMinutes()).padStart(2, "0")}`;
}

/** Named sessions replace raw slot numbers in the interface. */
const SESSION_NAMES: Record<number, string> = {
  1: "Morning session",
  2: "Midday session",
  3: "Afternoon session",
  4: "Evening session",
};

/** Turns the contract's slot number into the name the pages show. */
export function formatSlot(slot: number): string {
  return SESSION_NAMES[slot] ?? `Session ${slot}`;
}

export function percentOf(present: number, marked: number): number {
  if (marked <= 0) return 0;
  return Math.round((present / marked) * 100);
}

/** Today in UTC as yyyy-mm-dd, for the date input. */
export function todayInputValue(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Converts a date input value into the UTC midnight timestamp the contract expects. */
export function inputValueToUnix(value: string): bigint {
  const ms = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(ms)) return 0n;
  return BigInt(Math.floor(ms / 1000));
}

export function toDateInputValue(unix: number | bigint): string {
  return new Date(Number(unix) * 1000).toISOString().slice(0, 10);
}

/** Extracts a short human message from a viem or wallet error of unknown shape. */
export function describeError(error: unknown): string | null {
  if (!error) return null;

  const shaped = error as { shortMessage?: string; message?: string };
  const text = shaped.shortMessage ?? shaped.message;
  if (!text) return "The transaction did not go through.";

  const line = text.split("\n")[0];
  if (/user rejected|user denied/i.test(line)) return "You cancelled the request in your wallet.";
  if (/chain mismatch|does not match/i.test(line)) {
    return "Your wallet is on the wrong network. Switch it to the local chain (31337).";
  }
  if (/DuplicateSession/i.test(line)) {
    return "That session is already open for that day. Pick a different session.";
  }
  if (/does not exist|not a valid address|no contract/i.test(line)) {
    return "The contract is not on the chain. Run make demo again, then reload this page.";
  }
  return line.slice(0, 240);
}

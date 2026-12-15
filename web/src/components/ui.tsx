import type { ReactNode } from "react";

export function SectionLabel({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center gap-3">
      <span className="rule-label whitespace-nowrap">{children}</span>
      <span className="h-px flex-1 bg-ink/15" />
      {aside ? <span className="rule-label whitespace-nowrap">{aside}</span> : null}
    </div>
  );
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`sheet ${className}`}>{children}</section>;
}

export function PanelHead({
  title,
  aside,
  description,
}: {
  title: ReactNode;
  aside?: ReactNode;
  description?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-ink/15 px-5 py-4">
      <div>
        <h2 className="font-display text-[26px] leading-none">{title}</h2>
        {description ? <p className="mt-1.5 text-[13px] text-ink-soft">{description}</p> : null}
      </div>
      {aside}
    </div>
  );
}

export function Stat({
  label,
  value,
  unit,
  hint,
  tone = "ink",
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  hint?: ReactNode;
  tone?: "ink" | "stamp" | "ledger" | "ochre";
}) {
  const toneClass =
    tone === "stamp"
      ? "text-stamp"
      : tone === "ledger"
        ? "text-ledger"
        : tone === "ochre"
          ? "text-ochre"
          : "text-ink";

  return (
    <div className="border border-ink/15 bg-paper-card px-5 py-4">
      <div className="rule-label">{label}</div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className={`font-display text-[40px] leading-none tabular ${toneClass}`}>{value}</span>
        {unit ? <span className="rule-label">{unit}</span> : null}
      </div>
      {hint ? (
        <div className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">{hint}</div>
      ) : null}
    </div>
  );
}

const barTone = {
  ledger: "bg-ledger",
  stamp: "bg-stamp",
  ochre: "bg-ochre",
} as const;

export function Meter({ value, tone = "ledger" }: { value: number; tone?: keyof typeof barTone }) {
  const safe = Math.min(100, Math.max(0, value));
  return (
    <div
      className="h-2 w-full border border-ink/25 bg-paper-deep"
      role="img"
      aria-label={`${safe} percent`}
    >
      <div className={`h-full ${barTone[tone]}`} style={{ width: `${safe}%` }} />
    </div>
  );
}

export function Notice({ kind, children }: { kind: "error" | "ok" | "info"; children: ReactNode }) {
  const styles = {
    error: "border-stamp/40 bg-stamp/5 text-stamp",
    ok: "border-ledger/40 bg-ledger/5 text-ledger",
    info: "border-ink/20 bg-ink/[0.03] text-ink-soft",
  }[kind];

  return (
    <div className={`border px-3 py-2 font-mono text-[11px] leading-relaxed ${styles}`} role="status">
      {children}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="px-5 py-10 text-center font-mono text-[11px] uppercase tracking-[0.16em] text-ink-faint">
      {children}
    </div>
  );
}

export function PageHeader({
  kicker,
  title,
  lede,
  aside,
}: {
  kicker: ReactNode;
  title: ReactNode;
  lede?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="mb-9 flex flex-wrap items-end justify-between gap-6 border-b border-ink/15 pb-7">
      <div className="max-w-[680px]">
        <div className="rule-label mb-2.5">{kicker}</div>
        <h1 className="font-display text-[42px] leading-[0.95] tracking-[-0.01em]">{title}</h1>
        {lede ? <p className="mt-3.5 max-w-[560px] text-[14px] leading-relaxed text-ink-soft">{lede}</p> : null}
      </div>
      {aside}
    </div>
  );
}

export function Field({  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="rule-label">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint ? <span className="mt-1 block font-mono text-[10px] text-ink-faint">{hint}</span> : null}
    </label>
  );
}

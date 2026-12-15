import type { ReactNode } from "react";

import Counter from "@/components/reactbits/counter";
import { cn } from "@/lib/utils";

/** Big page title with an optional line of context and a right-hand slot. */
export function PageHeader({
  eyebrow,
  title,
  lede,
  aside,
}: {
  eyebrow?: string;
  title: string;
  lede?: string;
  aside?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-6 pb-8">
      <div className="max-w-[620px]">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1 className="display mt-2 text-[clamp(30px,4.2vw,44px)] leading-[1.04]">{title}</h1>
        {lede ? <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">{lede}</p> : null}
      </div>
      {aside ? <div className="shrink-0">{aside}</div> : null}
    </header>
  );
}

/** Small caps label over a block of content. */
export function SectionTitle({
  children,
  aside,
  className,
}: {
  children: ReactNode;
  aside?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-3 flex items-center gap-3", className)}>
      <span className="eyebrow whitespace-nowrap">{children}</span>
      <span className="h-px flex-1 bg-border" />
      {aside ? (
        <span className="whitespace-nowrap text-[11px] text-muted-foreground">{aside}</span>
      ) : null}
    </div>
  );
}

const toneText = {
  ink: "text-foreground",
  lime: "text-[hsl(74_46%_32%)]",
  coral: "text-[hsl(3_72%_48%)]",
  amber: "text-[hsl(35_84%_38%)]",
} as const;

const toneFill = {
  ink: "bg-foreground",
  lime: "bg-lime",
  coral: "bg-coral",
  amber: "bg-amber",
} as const;

export type Tone = keyof typeof toneText;

/** One number with a small caption. A numeric value rolls into place. */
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
  tone?: Tone;
}) {
  return (
    <div className="soft-card p-5">
      <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        {label}
      </p>
      <p className={cn("display mt-3 text-[34px] leading-none tabular-nums", toneText[tone])}>
        {typeof value === "number" ? (
          <Counter value={value} fontSize="inherit" duration={0.9} motionBlur={false} />
        ) : (
          value
        )}
        {unit ? <span className="ml-0.5 text-[18px]">{unit}</span> : null}
      </p>
      {hint ? <div className="mt-3 text-[12px] leading-snug text-muted-foreground">{hint}</div> : null}
    </div>
  );
}

/** Thin horizontal bar for a 0–100 value. */
export function Meter({ value, tone = "ink" }: { value: number; tone?: Tone }) {
  const clamped = Math.max(0, Math.min(100, value));

  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
      <div
        className={cn("h-full rounded-full transition-[width] duration-500", toneFill[tone])}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

/** Quiet placeholder for an empty list. */
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="px-5 py-10 text-center text-[13px] text-muted-foreground">{children}</div>
  );
}

/** Label, control, and an optional hint under the control. */
export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-[12px] font-medium text-foreground">{label}</span>
      {children}
      {hint ? <span className="mt-1.5 block text-[11px] leading-snug text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

const pillTone = {
  lime: "bg-[hsl(68_71%_57%_/_0.28)] text-[hsl(74_52%_24%)]",
  coral: "bg-[hsl(3_100%_71%_/_0.24)] text-[hsl(3_66%_42%)]",
  amber: "bg-[hsl(41_99%_59%_/_0.28)] text-[hsl(35_84%_30%)]",
  neutral: "bg-secondary text-muted-foreground",
  ink: "bg-foreground text-background",
} as const;

/** Small status pill. */
export function Pill({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: keyof typeof pillTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium",
        pillTone[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const noticeTone = {
  error: "border-[hsl(3_100%_71%_/_0.4)] bg-[hsl(3_100%_71%_/_0.14)] text-[hsl(3_66%_42%)]",
  ok: "border-[hsl(68_71%_57%_/_0.55)] bg-[hsl(68_71%_57%_/_0.22)] text-[hsl(74_52%_24%)]",
  info: "border-border bg-white/55 text-muted-foreground",
} as const;

/** A short message with a frosted finish. */
export function Notice({
  children,
  tone = "error",
}: {
  children: ReactNode;
  tone?: keyof typeof noticeTone;
}) {
  return (
    <p
      className={cn(
        "rounded-xl border px-3 py-2 text-[12px] leading-snug backdrop-blur-sm",
        noticeTone[tone],
      )}
    >
      {children}
    </p>
  );
}

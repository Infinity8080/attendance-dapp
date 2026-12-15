"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

const SESSIONS = [
  { value: 1, label: "Morning session" },
  { value: 2, label: "Midday session" },
  { value: 3, label: "Afternoon session" },
  { value: 4, label: "Evening session" },
];

/** The session picker, in the style of the Untitled UI dropdowns. */
export function SessionSelect({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const current = SESSIONS.find((session) => session.value === value) ?? SESSIONS[0];

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((previous) => !previous)}
        className={cn(
          "flex h-9 w-full items-center justify-between gap-2 rounded-lg border px-3 text-[13px] transition-colors",
          open ? "border-foreground/40 bg-white" : "border-input bg-card hover:bg-white",
        )}
      >
        {current.label}
        <ChevronDown
          className={cn("h-4 w-4 text-muted-foreground transition-transform", open && "rotate-180")}
        />
      </button>

      {open ? (
        <div
          role="listbox"
          className="absolute left-0 top-[calc(100%+6px)] z-50 w-[210px] rounded-xl border border-border bg-white p-1 shadow-[inset_0_1px_0_hsl(0_0%_100%/0.6),0_16px_40px_-16px_hsl(0_0%_12%/0.3)]"
        >
          {SESSIONS.map((session) => (
            <button
              key={session.value}
              type="button"
              role="option"
              aria-selected={session.value === value}
              onClick={() => {
                onChange(session.value);
                setOpen(false);
              }}
              className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[13px] text-foreground transition-colors hover:bg-secondary/70"
            >
              {session.label}
              {session.value === value ? (
                <Check className="h-3.5 w-3.5 text-[hsl(74_52%_24%)]" />
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

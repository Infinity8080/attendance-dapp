"use client";

import { useEffect, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Plus, X } from "lucide-react";

import Counter from "@/components/reactbits/counter";
import { Meter } from "@/components/kit";
import { cn } from "@/lib/utils";

/**
 * A stat card that expands into an overlay with the details behind the number.
 * Opens with a quick rise, closes the moment you click away or press Escape.
 */
export function ExpandableStat({
  id,
  label,
  value,
  unit,
  tone,
  meter,
  open,
  onOpen,
  onClose,
  children,
}: {
  id: string;
  label: string;
  value: number;
  unit?: string;
  tone?: "lime" | "coral" | "amber";
  meter?: number;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <MotionConfig reducedMotion="user">
      <motion.button
        type="button"
        onClick={onOpen}
        whileHover={{ y: -2 }}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="soft-card group relative p-5 text-left"
      >
        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          {label}
        </p>
        <p
          className={cn(
            "display mt-3 text-[34px] leading-none tabular-nums",
            tone === "lime" && "text-[hsl(74_46%_32%)]",
            tone === "coral" && "text-[hsl(3_72%_48%)]",
            tone === "amber" && "text-[hsl(35_84%_38%)]",
          )}
        >
          <Counter value={value} fontSize="inherit" duration={0.9} motionBlur={false} />
          {unit ? <span className="ml-0.5 text-[18px]">{unit}</span> : null}
        </p>

        {meter !== undefined ? (
          <div className="mt-3">
            <Meter value={meter} tone={tone ?? "ink"} />
          </div>
        ) : null}

        <Plus className="absolute right-4 top-4 h-3.5 w-3.5 text-muted-foreground/60 transition-transform duration-200 group-hover:rotate-90" />
      </motion.button>

      <AnimatePresence>
        {open ? (
          <motion.div
            key="overlay"
            className="fixed inset-0 z-50 overflow-y-auto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            role="dialog"
            aria-modal="true"
          >
            <div className="absolute inset-0 bg-foreground/35 backdrop-blur-sm" />

            <div className="flex min-h-full items-start justify-center p-5">
              <motion.div
                initial={{ opacity: 0, y: 14, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                onClick={(event) => event.stopPropagation()}
                className="soft-card relative mt-[8vh] w-full max-w-[420px] p-6"
              >
                <button
                  type="button"
                  aria-label="Close"
                  onClick={onClose}
                  className="absolute right-4 top-4 rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>

                {children}
              </motion.div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </MotionConfig>
  );
}

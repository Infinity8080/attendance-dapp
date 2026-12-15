import Link from "next/link";
import type { CSSProperties } from "react";

import { ArrowUpRight } from "lucide-react";

import Aurora from "@/components/reactbits/aurora";
import ShinyText from "@/components/reactbits/shiny-text";
import Stepper, { Step } from "@/components/reactbits/stepper";
import { RoleCards } from "@/components/role-cards";
import { StaticFrame } from "@/components/static-frame";
import { Button } from "@/components/ui/button";
import { Meter, Pill, SectionTitle, Stat } from "@/components/kit";
import { formatDate, formatSlot, formatWeekday } from "@/lib/format";
import { readLedger } from "@/lib/ledger";

export const dynamic = "force-dynamic";

const steps = [
  {
    index: "01",
    label: "Sign up",
    short: "A wallet sends a request",
    title: "A student signs up",
    body: "They open the student page, connect a wallet, and send their name and roll number. Nothing joins the class list yet.",
    href: "/student",
    cta: "Open the student page",
  },
  {
    index: "02",
    label: "Approval",
    short: "The office checks the details",
    title: "The office says yes",
    body: "The office account sees the request and approves it. Only then does that wallet become a student in the register.",
    href: "/admin",
    cta: "Open the office page",
  },
  {
    index: "03",
    label: "Marking",
    short: "One save for the whole room",
    title: "A teacher marks the class",
    body: "The teacher picks the subject, the date and the slot, taps present or absent for each student, then saves once.",
    href: "/teacher",
    cta: "Open the teacher page",
  },
  {
    index: "04",
    label: "History",
    short: "Every change stays on record",
    title: "The record keeps every change",
    body: "A correction adds a new line instead of erasing the old one. The time and the account stay attached to both.",
    href: "/student",
    cta: "See a student record",
  },
];

const stepperTheme = {
  "--stepper-frame": "hsl(45 30% 97% / 0.9)",
  "--stepper-frame-edge": "hsl(40 14% 85%)",
  "--stepper-tile": "linear-gradient(180deg, hsl(0 0% 100%) 0%, hsl(45 30% 97%) 100%)",
  "--stepper-tile-edge": "hsl(40 14% 87%)",
  "--stepper-tile-highlight": "hsl(0 0% 100%)",
  "--stepper-well": "hsl(45 24% 92%)",
  "--stepper-ink": "hsl(0 0% 12%)",
  "--stepper-muted": "hsl(0 0% 42%)",
  "--stepper-faint": "hsl(40 14% 80%)",
  "--stepper-ring": "hsl(0 0% 32%)",
} as CSSProperties;

export default async function HomePage() {
  const ledger = await readLedger();
  const sheet = ledger.sheet;
  const present = sheet?.rows.filter((row) => row.present).length ?? 0;

  return (
    <StaticFrame blockNumber={ledger.blockNumber} online={ledger.online}>
      <section className="relative overflow-hidden">
        {/* Soft base colour, so the hero still has warmth if WebGL is off. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-20 h-[520px] opacity-80"
          style={{
            background:
              "radial-gradient(60% 60% at 50% 0%, hsl(68 71% 57% / 0.18) 0%, transparent 70%), radial-gradient(40% 40% at 80% 10%, hsl(41 99% 59% / 0.14) 0%, transparent 70%)",
          }}
        />

        {/* Aurora drifts across the top of the hero and leans toward the cursor. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] [mask-image:linear-gradient(to_bottom,black_30%,transparent_100%)]"
        >
          <Aurora
            colorStops={["#D1E043", "#FEBC2E", "#FF8B7F"]}
            amplitude={1.1}
            blend={0.55}
            speed={0.5}
            height={0.5}
            scale={1.15}
            glow={0.7}
            brightness={0.95}
            layers={2}
            lightMode
            opacity={0.8}
            dpr={1.5}
            className="h-full"
          />
        </div>

        <div className="page pb-14 pt-14 text-center sm:pt-20">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/55 px-3 py-1 text-[11px] text-muted-foreground shadow-[inset_0_1px_0_hsl(0_0%_100%/0.65)] backdrop-blur-xl backdrop-saturate-150">
            <span className="h-1.5 w-1.5 rounded-full bg-lime" />
            Runs on your own computer
          </span>

          <h1 className="display mx-auto mt-6 max-w-[760px] text-[clamp(38px,6.4vw,68px)] leading-[0.98]">
            Attendance that keeps{" "}
            <em className="italic">
              <ShinyText
                text="its word"
                color="#1e1e1e"
                shineColor="#c6d62b"
                trigger="view"
                speed={0.8}
                delay={300}
              />
            </em>
            .
          </h1>

          <p className="mx-auto mt-5 max-w-[540px] text-[15px] leading-relaxed text-muted-foreground">
            A student asks to join. The office approves. A teacher marks the room. Every change
            stays on the record with the time and the account that made it.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
            <Button asChild className="h-10 rounded-full px-5 text-[13px]">
              <Link href="/student">Open the app</Link>
            </Button>
            <Button asChild variant="outline" className="h-10 rounded-full px-5 text-[13px]">
              <Link href="#how">See how it works</Link>
            </Button>
          </div>
        </div>
      </section>

      {!ledger.online ? (
        <section className="page pb-10">
          <div className="mx-auto max-w-[880px] rounded-2xl border border-[hsl(3_100%_71%_/_0.5)] bg-[hsl(3_100%_71%_/_0.08)] px-5 py-4 text-[13px] leading-relaxed text-foreground">
            The local chain is not answering. Start the node, then load this page again. The
            numbers below stay at zero until it runs.
          </div>
        </section>
      ) : null}

      <section className="page pb-16">
        <div className="soft-card mx-auto max-w-[880px] overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-white/70 bg-white/55 px-4 py-2.5 backdrop-blur-md [box-shadow:inset_0_1px_0_hsl(0_0%_100%/0.55)]">
            <div className="flex items-center gap-1.5" aria-hidden>
              <span className="h-2 w-2 rounded-full bg-border" />
              <span className="h-2 w-2 rounded-full bg-border" />
              <span className="h-2 w-2 rounded-full bg-border" />
            </div>
            <span className="text-[11px] text-muted-foreground">Class register</span>
            <Pill tone="lime">{ledger.online ? "Saved" : "Offline"}</Pill>
          </div>

          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="display text-[26px] leading-none">
                  {sheet?.subject ?? "No class yet"}
                </h2>
                <p className="mt-2 text-[12px] text-muted-foreground">
                  {sheet
                    ? `${formatWeekday(sheet.date)} ${formatDate(sheet.date)} · ${formatSlot(sheet.slot)} · ${present} of ${sheet.rows.length} present`
                    : "Open a class from the teacher page to see it here."}
                </p>
              </div>
              <Pill tone={ledger.online ? "neutral" : "coral"}>
                {ledger.online ? "One save for the whole room" : "Waiting for the node"}
              </Pill>
            </div>

            <div className="mt-5 overflow-hidden rounded-xl border border-border">
              {sheet && sheet.rows.length > 0 ? (
                sheet.rows.map((row) => (
                  <div
                    key={row.rollNo}
                    className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5 last:border-b-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="w-[86px] shrink-0 font-mono text-[11px] text-muted-foreground">
                        {row.rollNo}
                      </span>
                      <span className="truncate text-[13px]">{row.name}</span>
                    </div>
                    <Pill tone={row.present ? "lime" : "coral"}>
                      {row.present ? "Present" : "Absent"}
                    </Pill>
                  </div>
                ))
              ) : (
                <div className="px-4 py-10 text-center text-[13px] text-muted-foreground">
                  The register is empty. Load the demo data to fill it.
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="page pb-16">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Students enrolled" value={ledger.students} hint="wallets the office approved" />
          <Stat label="Classes recorded" value={ledger.sessions.length} hint="subject · date · slot" />
          <Stat
            label="Marks written"
            value={ledger.totals.marks}
            hint={`${ledger.totals.present} present · ${ledger.totals.absent} absent`}
          />
          <Stat
            label="Attendance so far"
            value={ledger.totals.presence}
            unit="%"
            tone="lime"
            hint={<Meter value={ledger.totals.presence} tone="lime" />}
          />
        </div>
      </section>

      <section id="how" className="page scroll-mt-24 pb-16">
        <SectionTitle aside="pick a step">How it works</SectionTitle>

        <Stepper
          orientation="vertical"
          theme="light"
          accentColor="#D1E043"
          width="100%"
          radius={24}
          frame
          showFooter={false}
          transition="slide"
          style={stepperTheme}
        >
          {steps.map((step) => (
            <Step key={step.index} title={step.label} description={step.short}>
              <div className="pb-1">
                <p className="eyebrow">Step {step.index}</p>
                <h3 className="display mt-2 text-[clamp(24px,3vw,32px)] leading-tight">
                  {step.title}
                </h3>
                <p className="mt-3 max-w-[540px] text-[14px] leading-relaxed text-muted-foreground">
                  {step.body}
                </p>
                <Link
                  href={step.href}
                  className="mt-5 inline-flex items-center gap-1.5 text-[12px] font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
                >
                  {step.cta}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </Step>
          ))}
        </Stepper>
      </section>

      <section className="page pb-20">
        <SectionTitle aside="each page checks the account after you connect">
          Pick your side
        </SectionTitle>
        <RoleCards />
      </section>
    </StaticFrame>
  );
}

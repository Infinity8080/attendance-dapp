import Link from "next/link";

import { ArrowUpRight } from "lucide-react";

import SpotlightCard from "@/components/reactbits/spotlight-card";

const roles = [
  {
    href: "/admin",
    title: "Office",
    body: "Approve the students who ask to join, add a teacher, and keep the roster current.",
  },
  {
    href: "/teacher",
    title: "Teacher",
    body: "Open a class, tap present or absent, and save the whole room in one go.",
  },
  {
    href: "/student",
    title: "Student",
    body: "Sign up with your wallet, then read your own record with every change behind it.",
  },
];

/**
 * Server component on purpose. The public page must not load wagmi or
 * RainbowKit, so this block does no wallet work. Each page checks the
 * role after the visitor connects.
 */
export function RoleCards() {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {roles.map((role) => (
        <SpotlightCard
          key={role.href}
          theme="light"
          spotlightColor="#D1E043"
          intensity={0.6}
          spotlightSize={300}
          softness={0.7}
          borderGlow={0.5}
          proximity={90}
          smoothing={0.3}
          className="group flex h-full flex-col transition-transform duration-200 hover:-translate-y-0.5"
        >
          <Link
            href={role.href}
            className="flex flex-1 flex-col justify-between after:absolute after:inset-0 after:content-['']"
          >
            <div>
              <h3 className="display text-[26px] leading-none">{role.title}</h3>
              <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
                {role.body}
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between text-[12px] text-muted-foreground">
              <span>Open</span>
              <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </Link>
        </SpotlightCard>
      ))}
    </div>
  );
}

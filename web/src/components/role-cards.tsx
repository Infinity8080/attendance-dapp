import Link from "next/link";

import { ArrowUpRight } from "lucide-react";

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
    <div className="grid gap-3 md:grid-cols-3">
      {roles.map((role) => (
        <Link
          key={role.href}
          href={role.href}
          className="soft-card group flex flex-col justify-between p-6 transition-transform duration-200 hover:-translate-y-0.5"
        >
          <div>
            <h3 className="display text-[26px] leading-none">{role.title}</h3>
            <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">{role.body}</p>
          </div>

          <div className="mt-6 flex items-center justify-between text-[12px] text-muted-foreground">
            <span>Open</span>
            <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
        </Link>
      ))}
    </div>
  );
}

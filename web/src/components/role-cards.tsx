import Link from "next/link";

const roles = [
  {
    href: "/admin",
    index: "01",
    title: "Administrator",
    body: "Enrol students, appoint teachers, and retire a wallet from the register.",
    action: "Open console",
  },
  {
    href: "/teacher",
    index: "02",
    title: "Teacher",
    body: "Open a session, tick the class, and correct a mistake with a visible trail.",
    action: "Open register",
  },
  {
    href: "/student",
    index: "03",
    title: "Student",
    body: "Read your own record, subject by subject, with the proof behind every mark.",
    action: "Open record",
  },
];

/**
 * Server component on purpose. The landing page must not load wagmi or
 * RainbowKit, so this block does no wallet work. Each target page checks the
 * role after the visitor connects.
 */
export function RoleCards() {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {roles.map((role) => (
        <Link
          key={role.href}
          href={role.href}
          className="group flex flex-col justify-between border border-ink/15 bg-paper-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink/40 hover:shadow-[4px_4px_0_0_rgba(22,24,29,0.9)]"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-faint">
                {role.index}
              </span>
              <span className="stamp border-ink/15 text-ink-faint">Role gate</span>
            </div>

            <h3 className="mt-7 font-display text-[27px] leading-none">{role.title}</h3>
            <p className="mt-2.5 text-[13px] leading-relaxed text-ink-soft">{role.body}</p>
          </div>

          <div className="mt-7 flex items-center justify-between border-t border-ink/10 pt-3 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-faint">
            <span>{role.action}</span>
            <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
          </div>
        </Link>
      ))}
    </div>
  );
}

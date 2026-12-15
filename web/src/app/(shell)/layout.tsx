import { Providers } from "@/components/providers";
import { SiteFrame } from "@/components/site-frame";

/** Routes that need a wallet: /admin, /teacher, /student. */
export default function ShellLayout({ children }: { children: React.ReactNode }) {
  return (
    <Providers>
      <SiteFrame>{children}</SiteFrame>
    </Providers>
  );
}

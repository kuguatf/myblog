import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { getSiteSettings } from "@/lib/content/settings";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader title={getSiteSettings().title} />
      <main>{children}</main>
      <SiteFooter />
    </>
  );
}

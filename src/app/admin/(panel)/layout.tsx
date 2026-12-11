import type { ReactNode } from "react";
import AdminShell from "@/components/admin/AdminShell";
import LiquidBackdrop from "@/components/admin/LiquidBackdrop";
import { requireAdmin } from "@/lib/server/auth/session";
import { describeEnvironment } from "@/lib/server/environment";
import { enquiryCounts } from "@/lib/server/enquiries-repo";

export const dynamic = "force-dynamic";

/** Everything under here requires a valid session (checked against MongoDB). */
export default async function PanelLayout({ children }: { children: ReactNode }) {
  const [admin, environment, counts] = await Promise.all([
    requireAdmin(),
    describeEnvironment(),
    enquiryCounts().catch(() => null),
  ]);

  return (
    <>
      <LiquidBackdrop />
      <AdminShell
        admin={{ name: admin.name, email: admin.email }}
        environment={{ mode: environment.mode, database: environment.database, connected: environment.connected }}
        badges={counts ? { "/admin/enquiries": counts.new } : undefined}
      >
        {children}
      </AdminShell>
    </>
  );
}

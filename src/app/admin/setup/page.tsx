import { redirect } from "next/navigation";
import AuthScreen from "@/components/admin/AuthScreen";
import SetupWizard from "@/components/admin/SetupWizard";
import { Notice } from "@/components/admin/ui";
import { adminExists } from "@/lib/server/auth/setup";
import { getCurrentAdmin } from "@/lib/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Set up" };

export default async function SetupPage() {
  let exists: boolean | null = null;
  try {
    exists = await adminExists();
  } catch {
    exists = null;
  }
  // One admin only: once the account exists, setup is gone for good. The
  // just-created admin (signed in by the last step) may still see this page.
  const signedIn = exists ? Boolean(await getCurrentAdmin()) : false;
  if (exists && !signedIn) redirect("/admin/login");

  return (
    <AuthScreen
      eyebrow="First-time setup"
      title={["Create the", "admin account."]}
      description="Enter your email, approve with the one-time code sent to the setup inbox, then choose your username and password. There is only one admin."
    >
      {exists === null ? (
        <Notice tone="error" title="Database unreachable">
          Start MongoDB (or check the connection settings) and reload this page.
        </Notice>
      ) : (
        <SetupWizard alreadyComplete={Boolean(exists)} />
      )}
    </AuthScreen>
  );
}

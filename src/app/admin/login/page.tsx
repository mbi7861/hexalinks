import { redirect } from "next/navigation";
import AuthScreen from "@/components/admin/AuthScreen";
import LoginForm from "@/components/admin/LoginForm";
import { getCurrentAdmin } from "@/lib/server/auth/session";
import { adminExists } from "@/lib/server/auth/setup";
import { safeAdminRedirect } from "@/lib/auth/constants";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: { next?: string } }) {
  if (await getCurrentAdmin()) redirect("/admin");

  let notice: string | undefined;
  let approvedAdmin: boolean | null = null;
  try {
    approvedAdmin = await adminExists();
  } catch {
    notice = "The database is unreachable, so sign-in won't work right now.";
  }
  // No account approved by the setup inbox yet → setup is the only way in.
  if (approvedAdmin === false) redirect("/admin/setup");

  return (
    <AuthScreen
      eyebrow="Admin panel"
      title={["Welcome back."]}
      description="Sign in to manage what appears on the Hexalinks website. New devices get a code by email."
    >
      <LoginForm next={safeAdminRedirect(searchParams.next)} notice={notice} />
    </AuthScreen>
  );
}

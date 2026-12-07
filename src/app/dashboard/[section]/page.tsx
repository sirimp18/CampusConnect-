import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import Workspace from "@/components/dashboard/Workspace";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function DashboardSectionPage() {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user) redirect("/auth/login?next=/dashboard");
  return <Workspace />;
}

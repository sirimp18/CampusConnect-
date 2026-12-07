import { NextResponse } from "next/server";
import { backendMode, firebaseConfigured } from "@/lib/store";
import { DEMO_ACCOUNTS } from "@/lib/seed";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({
    mode: backendMode,
    firebaseEnabled: firebaseConfigured,
    // Administrator credentials are never advertised by the public quick-login endpoint.
    demoAccounts: backendMode === "demo" ? DEMO_ACCOUNTS.filter((account) => account.role !== "admin").map(({ role, label, email, password }) => ({ role, label, email, password })) : [],
    emailRemindersConfigured: Boolean(process.env.EMAIL_PROVIDER_API_KEY),
  });
}

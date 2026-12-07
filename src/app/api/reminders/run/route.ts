import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { runDeadlineReminders } from "@/lib/actions";
import { ensureSeeded } from "@/lib/seed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Vercel Cron / manual admin endpoint. Only creates in-app notifications, never claims email delivery. */
export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  const cronSecret = process.env.CRON_SECRET;
  const authorized = Boolean(cronSecret && request.headers.get("authorization") === `Bearer ${cronSecret}`) || user?.role === "admin";
  if (!authorized) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  await ensureSeeded();
  const count = await runDeadlineReminders();
  return NextResponse.json({ ok: true, count, delivery: "in_app", emailConfigured: Boolean(process.env.EMAIL_PROVIDER_API_KEY) });
}

export async function POST() {
  const user = await getSessionUser();
  if (user?.role !== "admin") return NextResponse.json({ error: "Administrator access required." }, { status: 401 });
  await ensureSeeded();
  const count = await runDeadlineReminders();
  return NextResponse.json({ ok: true, count, delivery: "in_app", emailConfigured: Boolean(process.env.EMAIL_PROVIDER_API_KEY) });
}

import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { performAction } from "@/lib/actions";
import { ensureSeeded } from "@/lib/seed";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    await ensureSeeded();
    const body = await request.json();
    const user = await getSessionUser();
    const result = await performAction(String(body.type ?? ""), body.payload ?? {}, user);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Action failed." }, { status: 400 });
  }
}

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { buildState } from "@/lib/state";
import { ensureSeeded } from "@/lib/seed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureSeeded();
    const user = await getSessionUser();
    return NextResponse.json(await buildState(user), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load state." }, { status: 500 });
  }
}

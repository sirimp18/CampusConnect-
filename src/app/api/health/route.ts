import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { backendMode } from "@/lib/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    if (backendMode === "demo") await db.execute(sql`select 1`);
    return NextResponse.json({ ok: true, mode: backendMode });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

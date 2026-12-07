import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getRecord, listRecords } from "@/lib/store";
import type { Conversation, Message } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const conversationId = request.nextUrl.searchParams.get("conversationId") ?? "";
  const conversation = await getRecord<Conversation>("conversations", conversationId);
  if (!conversation || !conversation.participants.includes(user.uid)) {
    return NextResponse.json({ error: "Conversation access denied." }, { status: 403 });
  }
  const messages = (await listRecords<Message>("messages"))
    .filter((message) => message.conversationId === conversationId)
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  return NextResponse.json({ messages }, { headers: { "Cache-Control": "no-store" } });
}

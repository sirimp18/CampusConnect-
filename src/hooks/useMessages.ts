"use client";

import { useCallback, useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { firebaseDb } from "@/lib/firebase";
import type { Message } from "@/lib/types";

/**
 * Uses a live Firestore listener when Firebase is configured.
 * Demo mode uses a clearly bounded polling fallback against the protected message API.
 */
export function useMessages(conversationId: string | null, firebaseMode: boolean, initial: Message[] = []) {
  const [messages, setMessages] = useState<Message[]>(initial);
  const [live, setLive] = useState(false);

  const poll = useCallback(async () => {
    if (!conversationId) { setMessages([]); return; }
    const response = await fetch(`/api/messages?conversationId=${encodeURIComponent(conversationId)}`, { cache: "no-store" });
    if (response.ok) {
      const data = await response.json();
      setMessages(data.messages ?? []);
    }
  }, [conversationId]);

  useEffect(() => {
    if (!conversationId) { setMessages([]); return; }
    if (firebaseMode && firebaseDb) {
      setLive(true);
      const q = query(collection(firebaseDb, "messages"), where("conversationId", "==", conversationId));
      return onSnapshot(q, (snapshot) => {
        const items = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Message))
          .sort((a, b) => String(a.timestamp).localeCompare(String(b.timestamp)));
        setMessages(items);
      }, () => setLive(false));
    }
    setLive(false);
    void poll();
    const timer = window.setInterval(() => void poll(), 4000);
    return () => window.clearInterval(timer);
  }, [conversationId, firebaseMode, poll]);

  return { messages, poll, live };
}

"use client";

import { useCallback, useEffect, useState } from "react";
import type { AppState } from "@/lib/types";
import { useToast } from "@/components/ui";

export const emptyState: AppState = {
  mode: "demo", firebaseAuthEnabled: false, user: null, users: [], companies: [],
  internships: [], applications: [], saved: [], reports: [], conversations: [],
  messages: [], notifications: [],
};

async function parseResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error((data as { error?: string }).error || "Something went wrong. Please try again.");
  return data as T;
}

export function useAppState() {
  const [state, setState] = useState<AppState>(emptyState);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/state", { cache: "no-store" });
      const data = await parseResponse<AppState>(response);
      setState(data);
    } catch (error) {
      toast(error instanceof Error ? error.message : "Unable to load data", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { void refresh(); }, [refresh]);

  const act = useCallback(async (type: string, payload: Record<string, unknown> = {}): Promise<boolean> => {
    setBusy(true);
    try {
      const response = await fetch("/api/action", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, payload }),
      });
      const data = await parseResponse<{ ok: boolean; message?: string }>(response);
      if (data.message) toast(data.message, "success");
      await refresh();
      return true;
    } catch (error) {
      toast(error instanceof Error ? error.message : "Action failed", "error");
      return false;
    } finally {
      setBusy(false);
    }
  }, [refresh, toast]);

  return { state, loading, busy, refresh, act };
}

export async function apiPost<T = { ok: boolean; message?: string }>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return parseResponse<T>(response);
}

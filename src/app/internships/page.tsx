"use client";

import { PublicShell } from "@/components/marketing";
import Explore from "@/components/Explore";
import { useAppState } from "@/hooks/useAppState";

export default function InternshipsPage() {
  const { state, loading, act } = useAppState();
  return (
    <PublicShell>
      <div className="min-h-[70vh] bg-grid">
        <Explore state={state} act={act} loading={loading} />
      </div>
    </PublicShell>
  );
}

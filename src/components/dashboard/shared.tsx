"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowRight, Bell, BellRing, CalendarClock, Check, Clock3, Info, LogOut,
  Mail, MessageSquare, Radio, Send, ShieldCheck, Trash2, X,
} from "lucide-react";
import { Avatar, Badge, Button, EmptyState, Field, Input, Modal, Select, StatusBadge, useToast } from "@/components/ui";
import { useMessages } from "@/hooks/useMessages";
import { apiPost } from "@/hooks/useAppState";
import type { ActFn } from "@/components/Explore";
import type { AppState, Conversation } from "@/lib/types";
import { daysUntil, formatDate, formatDateTime, isExpired } from "@/lib/utils";

export type DashboardProps = {
  state: AppState;
  act: ActFn;
  busy: boolean;
  refresh: () => Promise<void>;
  navigate: (section: string) => void;
};

export function StatCard({ icon, label, value, note, tone = "teal" }: { icon: ReactNode; label: string; value: string | number; note?: string; tone?: "teal" | "amber" | "blue" }) {
  const tones = { teal: "text-mint bg-teal/10 border-teal/20", amber: "text-amber bg-amber/10 border-amber/20", blue: "text-sky-300 bg-sky-400/10 border-sky-400/20" };
  return (
    <div className="cc-card cc-card-hover p-5">
      <div className={`grid h-10 w-10 place-items-center rounded-xl border ${tones[tone]}`}>{icon}</div>
      <p className="mt-5 text-xs font-medium text-muted">{label}</p>
      <p className="mt-1 text-3xl font-extrabold tracking-tight">{value}</p>
      {note && <p className="mt-2 text-[11px] text-muted">{note}</p>}
    </div>
  );
}

export function SectionHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div><h2 className="text-xl font-bold tracking-tight">{title}</h2>{description && <p className="mt-1 text-sm text-muted">{description}</p>}</div>
      {action}
    </div>
  );
}

export function Panel({ title, action, children, className = "" }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`cc-card ${className}`}>
      {(title || action) && <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4"><h3 className="text-sm font-bold">{title}</h3>{action}</div>}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function ConfirmDialog({ open, onClose, title, description, confirmLabel = "Confirm", danger = true, onConfirm, busy = false }: {
  open: boolean; onClose: () => void; title: string; description: string; confirmLabel?: string; danger?: boolean; onConfirm: () => void; busy?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} description={description}>
      <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant={danger ? "danger" : "primary"} onClick={() => { onConfirm(); onClose(); }} loading={busy}><Check className="h-4 w-4" /> {confirmLabel}</Button></div>
    </Modal>
  );
}

export const companyName = (state: AppState, companyId: string) => state.companies.find((c) => c.id === companyId)?.companyName ?? "Company";
export const internshipTitle = (state: AppState, internshipId: string) => state.internships.find((i) => i.id === internshipId)?.title ?? "Internship";
export const userName = (state: AppState, uid: string) => state.users.find((u) => u.uid === uid)?.name ?? "Participant";

export function MessagesSection({ state, act, busy }: DashboardProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const toast = useToast();
  const user = state.user!;
  const conversations = [...state.conversations].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  useEffect(() => { if (!selectedId && conversations[0]) setSelectedId(conversations[0].id); }, [conversations, selectedId]);
  const { messages, poll, live } = useMessages(selectedId, state.firebaseAuthEnabled);
  const selected = conversations.find((c) => c.id === selectedId);

  const otherName = (conversation: Conversation) => {
    const otherUid = conversation.participants.find((uid) => uid !== user.uid);
    return state.users.find((u) => u.uid === otherUid)?.name ?? state.companies.find((c) => c.ownerUid === otherUid)?.companyName ?? "Participant";
  };

  async function select(id: string) {
    setSelectedId(id);
    await act("conversation.read", { id });
    void poll();
  }

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedId || !draft.trim()) { toast("Type a message before sending.", "error"); return; }
    const ok = await act("message.send", { conversationId: selectedId, message: draft.trim() });
    if (ok) { setDraft(""); void poll(); }
  }

  return (
    <div>
      <SectionHeader title="Messages" description="Communicate with applicants and recruiters on relevant opportunities." action={<Badge tone={live ? "teal" : "neutral"}><Radio className="h-3 w-3" /> {live ? "Live Firestore" : "Demo polling"}</Badge>} />
      <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
        <div className="cc-card overflow-hidden">
          <div className="border-b border-white/10 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted">Conversations ({conversations.length})</div>
          <div className="max-h-[520px] overflow-y-auto">
            {conversations.length === 0 && <div className="p-6 text-center text-sm text-muted">No conversations yet.</div>}
            {conversations.map((conversation) => {
              const unread = (conversation.unreadFor ?? []).includes(user.uid);
              return (
                <button key={conversation.id} onClick={() => void select(conversation.id)} className={`flex w-full items-start gap-3 border-b border-white/[0.06] px-4 py-3 text-left transition ${selectedId === conversation.id ? "bg-teal/10" : "hover:bg-white/[0.04]"}`}>
                  <Avatar name={otherName(conversation)} size="sm" />
                  <div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><p className="truncate text-sm font-semibold">{otherName(conversation)}</p>{unread && <span className="h-2 w-2 shrink-0 rounded-full bg-mint" />}</div><p className="mt-0.5 truncate text-xs text-muted">{conversation.subject}</p><p className="mt-1 text-[10px] text-muted/70">{formatDateTime(conversation.updatedAt)}</p></div>
                </button>
              );
            })}
          </div>
        </div>
        <div className="cc-card flex min-h-[520px] flex-col overflow-hidden">
          {!selected ? (
            <div className="m-auto p-6"><EmptyState icon={<MessageSquare className="h-6 w-6" />} title="No conversation selected" description="Conversations are created when a student applies, or when a recruiter starts a conversation about an application." /></div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
                <div className="flex items-center gap-3"><Avatar name={otherName(selected)} size="sm" /><div><p className="text-sm font-bold">{otherName(selected)}</p><p className="text-xs text-muted">{selected.subject}</p></div></div>
                <Badge tone="teal"><ShieldCheck className="h-3 w-3" /> Authorized</Badge>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto bg-navy/30 p-5">
                {messages.length === 0 && <p className="py-8 text-center text-sm text-muted">No messages yet. Start the conversation.</p>}
                {messages.map((message) => {
                  const own = message.senderId === user.uid;
                  return (
                    <div key={message.id} className={`flex ${own ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[82%] rounded-2xl px-4 py-2.5 ${own ? "rounded-br-sm bg-teal text-white" : "rounded-bl-sm border border-white/10 bg-card text-ink"}`}>
                        <p className="text-sm leading-relaxed">{message.message}</p>
                        <p className={`mt-1.5 text-[10px] ${own ? "text-white/70" : "text-muted"}`}>{message.senderName} · {formatDateTime(message.timestamp)} {own && (message.readStatus ? "· Read" : "· Sent")}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
              <form onSubmit={send} className="flex gap-2 border-t border-white/10 p-3">
                <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a message..." aria-label="Message" maxLength={2000} />
                <Button type="submit" loading={busy} aria-label="Send message"><Send className="h-4 w-4" /></Button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function NotificationsSection({ state, act }: DashboardProps) {
  const notifications = state.notifications.filter((n) => !n.dismissed).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const user = state.user!;
  const deadlineItems = [...new Set([
    ...state.saved.map((s) => s.internshipId), ...state.applications.map((a) => a.internshipId),
  ])].map((id) => state.internships.find((i) => i.id === id)).filter((i): i is NonNullable<typeof i> => Boolean(i))
    .filter((i) => !isExpired(i.deadline)).sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());
  return (
    <div>
      <SectionHeader title="Notification centre" description="Deadline reminders, application updates and platform messages." />
      <div className="grid gap-5 lg:grid-cols-[1fr_330px]">
        <Panel title={`Inbox (${notifications.length})`}>
          {notifications.length === 0 ? <EmptyState icon={<Bell className="h-6 w-6" />} title="You are all caught up" description="New reminders and application updates will appear here." /> : (
            <div className="space-y-3">{notifications.map((item) => (
              <div key={item.id} className={`rounded-xl border p-4 ${item.read ? "border-white/8 bg-white/[0.02]" : "border-teal/25 bg-teal/[0.06]"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex gap-3"><div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-teal/15 text-mint">{item.type === "deadline" ? <BellRing className="h-4 w-4" /> : <Info className="h-4 w-4" />}</div><div><p className="text-sm font-semibold">{item.title}</p><p className="mt-1 text-xs leading-relaxed text-muted">{item.message}</p><p className="mt-2 text-[10px] text-muted/70">{formatDateTime(item.createdAt)}</p></div></div>
                  <div className="flex shrink-0 flex-col gap-1">
                    {!item.read && <button onClick={() => void act("notification.read", { id: item.id })} className="rounded-lg p-1.5 text-muted hover:bg-white/10 hover:text-mint" title="Mark as read" aria-label="Mark as read"><Check className="h-4 w-4" /></button>}
                    <button onClick={() => void act("notification.dismiss", { id: item.id })} className="rounded-lg p-1.5 text-muted hover:bg-white/10 hover:text-rose-300" title="Dismiss" aria-label="Dismiss notification"><X className="h-4 w-4" /></button>
                  </div>
                </div>
              </div>
            ))}</div>
          )}
        </Panel>
        <div className="space-y-5">
          <Panel title="Upcoming deadlines">
            {deadlineItems.length === 0 ? <p className="text-sm text-muted">Save or apply for an internship to see deadline reminders.</p> : <div className="space-y-3">{deadlineItems.slice(0, 5).map((item) => (
              <div key={item.id} className="rounded-xl border border-white/10 bg-navy/40 p-3"><p className="truncate text-xs font-semibold">{item.title}</p><p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted"><CalendarClock className="h-3 w-3" /> {formatDate(item.deadline)} · <span className={daysUntil(item.deadline) <= 7 ? "text-amber" : "text-mint"}>{daysUntil(item.deadline)} days left</span></p></div>
            ))}</div>}
          </Panel>
          <Panel title="Reminder preferences">
            <p className="text-xs leading-relaxed text-muted">Reminders are generated as in-app notifications for saved and applied internships. Automated email delivery is only available when an email provider is configured.</p>
            <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 bg-navy/40 p-3 text-xs"><span>Status</span><Badge tone={user.reminderEnabled === false ? "neutral" : "teal"}>{user.reminderEnabled === false ? "Disabled" : "Enabled"}</Badge></div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

export function SettingsSection({ state, act, busy, navigate }: DashboardProps) {
  const router = useRouter();
  const toast = useToast();
  const user = state.user!;
  const [enabled, setEnabled] = useState(user.reminderEnabled !== false);
  const [days, setDays] = useState(String(user.reminderDays ?? 7));
  const [confirmReset, setConfirmReset] = useState(false);

  async function save() {
    await act("profile.update", { reminderEnabled: enabled, reminderDays: Number(days) });
  }
  async function logout() {
    await apiPost("/api/auth/logout", {});
    toast("Signed out successfully.", "success");
    router.push("/");
    router.refresh();
  }
  return (
    <div>
      <SectionHeader title="Settings" description="Manage reminders, account preferences and platform configuration." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Deadline reminders">
          <label className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-navy/40 p-4"><div><p className="text-sm font-semibold">In-app reminders</p><p className="mt-1 text-xs text-muted">Notify me about saved and applied internships approaching their deadlines.</p></div><input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="h-5 w-5 accent-teal" /></label>
          <div className="mt-4"><Field label="Notify me before" htmlFor="reminder-days"><Select id="reminder-days" value={days} onChange={(e) => setDays(e.target.value)}><option value="3">3 days</option><option value="5">5 days</option><option value="7">7 days</option><option value="14">14 days</option></Select></Field></div>
          <Button className="mt-4" loading={busy} onClick={() => void save()}>Save preferences</Button>
          <p className="mt-4 text-xs leading-relaxed text-muted">Automated reminders run through a protected server-side scheduler. No email is claimed or sent unless an email provider and credentials are configured.</p>
        </Panel>
        <div className="space-y-5">
          <Panel title="Account & environment">
            <div className="space-y-3 text-sm">
              <div className="flex justify-between gap-3"><span className="text-muted">Signed in as</span><span className="font-semibold">{user.email}</span></div>
              <div className="flex justify-between gap-3"><span className="text-muted">Role</span><StatusBadge status={user.role} /></div>
              <div className="flex justify-between gap-3"><span className="text-muted">Backend</span><Badge tone={state.mode === "demo" ? "amber" : "teal"}>{state.mode === "demo" ? "Local demo / PostgreSQL" : "Firebase / Firestore"}</Badge></div>
              <div className="flex justify-between gap-3"><span className="text-muted">Resume</span><span>{user.resumeName ?? "Not uploaded"}</span></div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button variant="ghost" onClick={() => navigate(user.role === "admin" ? "overview" : "profile")}>Edit profile <ArrowRight className="h-4 w-4" /></Button>
              <Button variant="danger" onClick={() => void logout()}><LogOut className="h-4 w-4" /> Logout</Button>
            </div>
          </Panel>
          {user.role === "admin" && (
            <Panel title="Platform operations">
              <div className="flex flex-wrap gap-2">
                <Button variant="ghost" loading={busy} onClick={() => void act("reminders.run", {})}><BellRing className="h-4 w-4" /> Run reminder check</Button>
                {state.mode === "demo" && <Button variant="danger" onClick={() => setConfirmReset(true)}><Trash2 className="h-4 w-4" /> Reset demo data</Button>}
              </div>
              <p className="mt-3 text-xs text-muted">Reset restores the original labelled sample records. This is disabled in Firebase mode.</p>
            </Panel>
          )}
        </div>
      </div>
      <ConfirmDialog open={confirmReset} onClose={() => setConfirmReset(false)} title="Reset demo data?" description="All locally stored demo changes will be replaced by the original sample records." confirmLabel="Reset data" onConfirm={() => void act("demo.reset", {})} busy={busy} />
    </div>
  );
}

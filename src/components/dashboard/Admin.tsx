"use client";

import { useState } from "react";
import {
  AlertTriangle, ArrowRight, BadgeCheck, BarChart3, BriefcaseBusiness, Building2,
  CheckCircle2, ClipboardCheck, Clock3, FileText, Flag, GraduationCap, ShieldCheck,
  Trash2, TrendingUp, Users, X,
} from "lucide-react";
import {
  Avatar, Badge, Button, EmptyState, Field, Modal, Select, StatusBadge, Textarea,
} from "@/components/ui";
import { ConfirmDialog, Panel, SectionHeader, StatCard, companyName, internshipTitle, type DashboardProps } from "./shared";
import { formatDate, isExpired } from "@/lib/utils";
import type { Company, Internship, Report, User } from "@/lib/types";

function BarChart({ title, items, color = "bg-teal", note }: { title: string; items: { label: string; value: number }[]; color?: string; note?: string }) {
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <Panel title={title}>
      {items.length === 0 ? <p className="text-sm text-muted">No data available.</p> : <div className="space-y-3">{items.map((item) => (
        <div key={item.label} className="grid grid-cols-[120px_1fr_36px] items-center gap-3 text-xs"><span className="truncate text-muted" title={item.label}>{item.label}</span><div className="h-2.5 rounded-full bg-white/[0.07]"><div className={`h-2.5 rounded-full ${color}`} style={{ width: `${Math.max(item.value ? 5 : 0, (item.value / max) * 100)}%` }} /></div><span className="text-right font-semibold">{item.value}</span></div>
      ))}</div>}
      {note && <p className="mt-4 text-[11px] leading-relaxed text-muted">{note}</p>}
    </Panel>
  );
}

export function AdminOverview({ state, navigate }: DashboardProps) {
  const pendingListings = state.internships.filter((i) => i.approvalStatus === "pending");
  const pendingReports = state.reports.filter((r) => r.status !== "resolved");
  const stats = [
    { icon: <Users className="h-5 w-5" />, label: "Total users", value: state.users.length },
    { icon: <GraduationCap className="h-5 w-5" />, label: "Students", value: state.users.filter((u) => u.role === "student").length, tone: "blue" as const },
    { icon: <Building2 className="h-5 w-5" />, label: "Companies", value: state.users.filter((u) => u.role === "company").length, tone: "blue" as const },
    { icon: <BriefcaseBusiness className="h-5 w-5" />, label: "Total internships", value: state.internships.length },
    { icon: <Clock3 className="h-5 w-5" />, label: "Pending listings", value: pendingListings.length, tone: "amber" as const },
    { icon: <FileText className="h-5 w-5" />, label: "Applications", value: state.applications.length },
    { icon: <Flag className="h-5 w-5" />, label: "Pending reports", value: pendingReports.length, tone: "amber" as const },
    { icon: <ShieldCheck className="h-5 w-5" />, label: "Verified listings", value: state.internships.filter((i) => i.verificationStatus === "verified").length },
  ];
  return (
    <div>
      <div className="mb-6"><p className="text-sm font-semibold text-mint">Administrator workspace</p><h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Platform overview</h1><p className="mt-2 text-sm text-muted">Review verification, moderate listings and keep the opportunity marketplace trustworthy.</p></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map((item) => <StatCard key={item.label} icon={item.icon} label={item.label} value={item.value} tone={item.tone} />)}</div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel title="Pending approvals" action={<button onClick={() => navigate("approvals")} className="text-xs font-semibold text-mint hover:underline">Review all <ArrowRight className="inline h-3 w-3" /></button>}>
          {pendingListings.length === 0 ? <p className="text-sm text-muted">All internship listings have been reviewed.</p> : <div className="space-y-3">{pendingListings.slice(0, 4).map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-navy/35 p-3"><div><p className="text-sm font-semibold">{item.title}</p><p className="mt-1 text-xs text-muted">{companyName(state, item.companyId)} · {item.category}</p></div><Button size="sm" onClick={() => navigate("approvals")}>Review</Button></div>
          ))}</div>}
        </Panel>
        <Panel title="Reports requiring attention" action={<button onClick={() => navigate("reports")} className="text-xs font-semibold text-mint hover:underline">Investigate <ArrowRight className="inline h-3 w-3" /></button>}>
          {pendingReports.length === 0 ? <p className="text-sm text-muted">No open reports.</p> : <div className="space-y-3">{pendingReports.slice(0, 4).map((report) => (
            <div key={report.id} className="rounded-xl border border-white/10 bg-navy/35 p-3"><div className="flex items-center justify-between"><p className="text-sm font-semibold">{report.reason}</p><StatusBadge status={report.status} /></div><p className="mt-1 text-xs text-muted">{internshipTitle(state, report.internshipId)} · {formatDate(report.createdAt)}</p></div>
          ))}</div>}
        </Panel>
      </div>
    </div>
  );
}

export function AdminUsers({ state, act, busy, filter = "all" }: DashboardProps & { filter?: "all" | "student" | "company" }) {
  const [selected, setSelected] = useState<User | null>(null);
  const [deleting, setDeleting] = useState<User | null>(null);
  const users = state.users.filter((u) => filter === "all" || u.role === filter);
  return (
    <div>
      <SectionHeader title={filter === "all" ? "Users" : filter === "student" ? "Students" : "Companies"} description="Review registered accounts, manage status and assign roles securely." />
      <div className="cc-card overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase tracking-wide text-muted"><tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Joined</th><th className="px-4 py-3">Change role</th><th className="px-4 py-3 text-right">Actions</th></tr></thead><tbody>
        {users.map((user) => <tr key={user.id} className="border-b border-white/[0.06] last:border-0"><td className="px-4 py-3"><div className="flex items-center gap-2"><Avatar name={user.name} size="sm" /><div><p className="font-semibold">{user.name}</p><p className="text-[11px] text-muted">{user.email}</p></div></div></td><td className="px-4 py-3"><StatusBadge status={user.role} /></td><td className="px-4 py-3"><StatusBadge status={user.status ?? "active"} /></td><td className="px-4 py-3 text-xs text-muted">{formatDate(user.createdAt)}</td><td className="px-4 py-3"><Select value={user.role} onChange={(e) => void act("user.role", { id: user.id, role: e.target.value })} className="!py-1.5 !text-xs" aria-label={`Role for ${user.name}`}><option value="student">Student</option><option value="company">Company</option><option value="admin">Admin</option></Select></td><td className="px-4 py-3"><div className="flex justify-end gap-2"><Button size="sm" variant="ghost" onClick={() => setSelected(user)}>Details</Button><Button size="sm" variant={user.status === "suspended" ? "subtle" : "danger"} onClick={() => void act("user.status", { id: user.id, status: user.status === "suspended" ? "active" : "suspended" })}>{user.status === "suspended" ? "Activate" : "Suspend"}</Button><Button size="sm" variant="danger" onClick={() => setDeleting(user)} aria-label="Delete user"><Trash2 className="h-3.5 w-3.5" /></Button></div></td></tr>)}
      </tbody></table></div>
      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="User details" description={selected?.email}>{selected && <div className="grid grid-cols-2 gap-3 text-sm">{[["Name", selected.name], ["Role", selected.role], ["College", selected.college ?? "—"], ["Degree", selected.degree ?? "—"], ["Department", selected.department ?? "—"], ["Year", selected.year ?? "—"], ["Skills", (selected.skills ?? []).join(", ") || "—"], ["Website", selected.website ?? "—"], ["Industry", selected.industry ?? "—"], ["Joined", formatDate(selected.createdAt)]].map(([label, value]) => <div key={label} className="rounded-xl border border-white/10 bg-navy/40 p-3"><p className="text-[10px] uppercase text-muted">{label}</p><p className="mt-1 break-words text-xs">{value}</p></div>)}</div>}</Modal>
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} title="Remove user?" description="The user account will be removed. Associated historical records remain for auditability." confirmLabel="Remove user" onConfirm={() => { if (deleting) void act("user.delete", { id: deleting.id }); }} busy={busy} />
    </div>
  );
}

function ReviewModal({ internship, state, act, busy, onClose }: { internship: Internship | null; state: DashboardProps["state"]; act: DashboardProps["act"]; busy: boolean; onClose: () => void }) {
  const [note, setNote] = useState("");
  const company = state.companies.find((c) => c.id === internship?.companyId);
  return (
    <Modal open={Boolean(internship)} onClose={onClose} title="Review internship listing" description="Approve only complete, appropriate and credible opportunities." wide>
      {internship && <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-navy/40 p-4"><p className="text-xs uppercase tracking-wide text-muted">Internship</p><p className="mt-2 font-semibold">{internship.title}</p><p className="mt-1 text-xs text-muted">{internship.category} · {internship.location}</p><p className="mt-2 text-xs leading-relaxed text-muted">{internship.description}</p><p className="mt-2 text-xs text-muted">Skills: {internship.skills.join(", ")}</p><p className="mt-1 text-xs text-muted">Eligibility: {internship.eligibility}</p><p className="mt-1 text-xs text-muted">Stipend: ₹{internship.stipend.toLocaleString("en-IN")}/mo · {internship.duration}</p></div>
          <div className="rounded-xl border border-white/10 bg-navy/40 p-4"><p className="text-xs uppercase tracking-wide text-muted">Company</p><div className="mt-2 flex items-center gap-3"><Avatar name={company?.companyName ?? "Company"} src={company?.logoURL} /><div><p className="font-semibold">{company?.companyName ?? "—"}</p><p className="text-xs text-muted">{company?.email}</p></div></div><p className="mt-3 text-xs leading-relaxed text-muted">{company?.description ?? "No description provided."}</p><p className="mt-2 text-xs text-muted">Industry: {company?.industry ?? "—"}</p><div className="mt-2"><StatusBadge status={company?.verificationStatus ?? "pending"} /></div></div>
        </div>
        <Field label="Internal review note" htmlFor="review-note"><Textarea id="review-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Document the decision for internal review..." /></Field>
        <div className="flex flex-wrap justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="danger" loading={busy} onClick={() => { void act("internship.reject", { id: internship.id, reviewNote: note || "Rejected by administrator." }); onClose(); }}><X className="h-4 w-4" /> Reject</Button><Button loading={busy} onClick={() => { void act("internship.approve", { id: internship.id, reviewNote: note || "Reviewed and approved." }); onClose(); }}><BadgeCheck className="h-4 w-4" /> Approve & verify</Button></div>
      </div>}
    </Modal>
  );
}

export function AdminInternships({ state, act, busy }: DashboardProps) {
  const [review, setReview] = useState<Internship | null>(null);
  const [deleting, setDeleting] = useState<Internship | null>(null);
  return (
    <div>
      <SectionHeader title="Internship listings" description="Moderate all listings, approve verification and review expired opportunities." />
      <div className="cc-card overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase tracking-wide text-muted"><tr><th className="px-4 py-3">Listing</th><th className="px-4 py-3">Company</th><th className="px-4 py-3">Deadline</th><th className="px-4 py-3">Approval</th><th className="px-4 py-3">Verification</th><th className="px-4 py-3 text-right">Actions</th></tr></thead><tbody>
        {state.internships.map((item) => <tr key={item.id} className="border-b border-white/[0.06] last:border-0"><td className="px-4 py-3"><p className="font-semibold">{item.title}</p><p className="text-[11px] text-muted">{item.category} {isExpired(item.deadline) && <span className="text-amber">· Expired</span>} {item.demo && "· Demo"}</p></td><td className="px-4 py-3 text-xs">{companyName(state, item.companyId)}</td><td className="px-4 py-3 text-xs text-muted">{formatDate(item.deadline)}</td><td className="px-4 py-3"><StatusBadge status={item.approvalStatus} /></td><td className="px-4 py-3"><StatusBadge status={item.verificationStatus} /></td><td className="px-4 py-3"><div className="flex justify-end gap-2"><Button size="sm" variant="ghost" onClick={() => setReview(item)}>Review</Button><Button size="sm" variant="danger" onClick={() => setDeleting(item)} aria-label="Remove listing"><Trash2 className="h-3.5 w-3.5" /></Button></div></td></tr>)}
      </tbody></table></div>
      <ReviewModal internship={review} state={state} act={act} busy={busy} onClose={() => setReview(null)} />
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} title="Remove this listing?" description="This removes an inappropriate or outdated listing from the platform." confirmLabel="Remove listing" onConfirm={() => { if (deleting) void act("internship.delete", { id: deleting.id }); }} busy={busy} />
    </div>
  );
}

export function AdminApprovals({ state, act, busy }: DashboardProps) {
  const [review, setReview] = useState<Internship | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [note, setNote] = useState("");
  const pending = state.internships.filter((i) => i.approvalStatus === "pending");
  const companies = state.companies.filter((c) => c.verificationStatus !== "verified");
  return (
    <div>
      <SectionHeader title="Pending approvals" description="Review company information and internship submissions before publication." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title={`Listings awaiting review (${pending.length})`}>
          {pending.length === 0 ? <EmptyState icon={<ClipboardCheck className="h-6 w-6" />} title="Review queue is clear" description="All submitted internship listings have been reviewed." /> : <div className="space-y-3">{pending.map((item) => <div key={item.id} className="rounded-xl border border-white/10 bg-navy/35 p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-semibold">{item.title}</p><p className="mt-1 text-xs text-muted">{companyName(state, item.companyId)} · {item.category} · {item.workMode}</p><p className="mt-2 text-xs leading-relaxed text-muted">{item.description}</p></div><Badge tone="amber">Pending</Badge></div><Button size="sm" className="mt-3" onClick={() => setReview(item)}>Review details</Button></div>)}</div>}
        </Panel>
        <Panel title={`Organization verification (${companies.length})`}>
          {companies.length === 0 ? <p className="text-sm text-muted">All organizations are verified.</p> : <div className="space-y-3">{companies.map((item) => <div key={item.id} className="rounded-xl border border-white/10 bg-navy/35 p-4"><div className="flex items-center gap-3"><Avatar name={item.companyName} src={item.logoURL} /><div><p className="text-sm font-semibold">{item.companyName}</p><p className="text-xs text-muted">{item.email}</p></div></div><p className="mt-3 text-xs leading-relaxed text-muted">{item.description || "No company description provided."}</p><div className="mt-3 flex flex-wrap gap-2"><StatusBadge status={item.verificationStatus} /><Button size="sm" variant="ghost" onClick={() => { setCompany(item); setNote(""); }}>Review organization</Button></div></div>)}</div>}
        </Panel>
      </div>
      <ReviewModal internship={review} state={state} act={act} busy={busy} onClose={() => setReview(null)} />
      <Modal open={Boolean(company)} onClose={() => setCompany(null)} title="Verify organization" description={company?.companyName}>
        {company && <div className="space-y-4"><div className="rounded-xl border border-white/10 bg-navy/40 p-4 text-xs leading-relaxed text-muted"><p><strong className="text-ink">Email:</strong> {company.email}</p><p className="mt-2"><strong className="text-ink">Website:</strong> {company.website || "—"}</p><p className="mt-2"><strong className="text-ink">Industry:</strong> {company.industry || "—"}</p><p className="mt-2"><strong className="text-ink">Description:</strong> {company.description || "—"}</p></div><Field label="Internal review note" htmlFor="company-review-note"><Textarea id="company-review-note" value={note} onChange={(e) => setNote(e.target.value)} /></Field><div className="flex justify-end gap-2"><Button variant="danger" onClick={() => { void act("company.verify", { id: company.id, status: "rejected", reviewNote: note }); setCompany(null); }}>Reject</Button><Button onClick={() => { void act("company.verify", { id: company.id, status: "verified", reviewNote: note }); setCompany(null); }}><ShieldCheck className="h-4 w-4" /> Verify organization</Button></div></div>}
      </Modal>
    </div>
  );
}

export function AdminApplications({ state, act }: DashboardProps) {
  const statuses = ["submitted", "under_review", "shortlisted", "accepted", "rejected"];
  return (
    <div>
      <SectionHeader title="All applications" description="Platform-wide application oversight and status management." />
      <div className="cc-card overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm"><thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase tracking-wide text-muted"><tr><th className="px-4 py-3">Student</th><th className="px-4 py-3">Internship</th><th className="px-4 py-3">Company</th><th className="px-4 py-3">Applied</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Admin update</th></tr></thead><tbody>
        {state.applications.map((application) => <tr key={application.id} className="border-b border-white/[0.06] last:border-0"><td className="px-4 py-3 font-semibold">{state.users.find((u) => u.uid === application.studentId)?.name ?? application.fullName}</td><td className="px-4 py-3 text-xs">{internshipTitle(state, application.internshipId)}</td><td className="px-4 py-3 text-xs text-muted">{companyName(state, application.companyId)}</td><td className="px-4 py-3 text-xs text-muted">{formatDate(application.appliedAt)}</td><td className="px-4 py-3"><StatusBadge status={application.status} /></td><td className="px-4 py-3"><Select value={application.status} onChange={(e) => void act("application.status", { id: application.id, status: e.target.value })} className="!py-1.5 !text-xs">{statuses.map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}</Select></td></tr>)}
      </tbody></table></div>
    </div>
  );
}

export function AdminReports({ state, act }: DashboardProps) {
  const [selected, setSelected] = useState<Report | null>(null);
  const [status, setStatus] = useState("investigating");
  const [note, setNote] = useState("");
  return (
    <div>
      <SectionHeader title="Report management" description="Investigate suspicious listings and document resolutions." />
      {state.reports.length === 0 ? <EmptyState icon={<Flag className="h-6 w-6" />} title="No reports submitted" description="Student reports about suspicious or misleading listings will appear here." /> : <div className="cc-card overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase tracking-wide text-muted"><tr><th className="px-4 py-3">Listing</th><th className="px-4 py-3">Reported by</th><th className="px-4 py-3">Reason</th><th className="px-4 py-3">Submitted</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr></thead><tbody>
        {state.reports.map((report) => <tr key={report.id} className="border-b border-white/[0.06] last:border-0"><td className="px-4 py-3 font-semibold">{internshipTitle(state, report.internshipId)}</td><td className="px-4 py-3 text-xs">{state.users.find((u) => u.uid === report.studentId)?.name ?? "Student"}</td><td className="px-4 py-3 text-xs">{report.reason}</td><td className="px-4 py-3 text-xs text-muted">{formatDate(report.createdAt)}</td><td className="px-4 py-3"><StatusBadge status={report.status} /></td><td className="px-4 py-3 text-right"><Button size="sm" variant="ghost" onClick={() => { setSelected(report); setStatus(report.status === "resolved" ? "resolved" : "investigating"); setNote(report.resolutionNote ?? ""); }}>Investigate</Button></td></tr>)}
      </tbody></table></div>}
      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Investigate report" description={selected ? `${selected.reason} · ${internshipTitle(state, selected.internshipId)}` : ""}>
        {selected && <div className="space-y-4"><div className="rounded-xl border border-white/10 bg-navy/40 p-4"><p className="cc-label">Student description</p><p className="text-sm leading-relaxed text-muted">{selected.description}</p></div><Field label="Investigation status" htmlFor="report-status"><Select id="report-status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="open">Open</option><option value="investigating">Investigating</option><option value="resolved">Resolved</option></Select></Field><Field label="Resolution note" htmlFor="report-note"><Textarea id="report-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Document the findings and action taken..." /></Field><div className="flex justify-end"><Button onClick={() => { void act("report.status", { id: selected.id, status, resolutionNote: note }); setSelected(null); }}><CheckCircle2 className="h-4 w-4" /> Save investigation</Button></div></div>}
      </Modal>
    </div>
  );
}

export function AdminCompanies({ state, act, busy }: DashboardProps) {
  const [selected, setSelected] = useState<Company | null>(null);
  const [note, setNote] = useState("");
  return (
    <div>
      <SectionHeader title="Companies & verification" description="Review organization information and approve or reject verification status." />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {state.companies.map((company) => (
          <div key={company.id} className="cc-card p-5">
            <div className="flex items-start justify-between gap-3"><div className="flex items-center gap-3"><Avatar name={company.companyName} src={company.logoURL} /><div><p className="text-sm font-bold">{company.companyName}</p><p className="text-xs text-muted">{company.industry || "Industry not set"}</p></div></div><StatusBadge status={company.verificationStatus} /></div>
            <p className="mt-4 line-clamp-3 min-h-[3.5rem] text-xs leading-relaxed text-muted">{company.description || "No company description provided."}</p>
            <p className="mt-3 truncate text-xs text-muted">{company.email} · {company.website || "No website"}</p>
            <p className="mt-2 text-[11px] text-muted">{state.internships.filter((i) => i.companyId === company.id).length} listings</p>
            <Button size="sm" variant="ghost" className="mt-4 w-full" loading={busy} onClick={() => { setSelected(company); setNote(""); }}>Review organization</Button>
          </div>
        ))}
      </div>
      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Organization verification" description={selected?.companyName}>
        {selected && <div className="space-y-4"><div className="rounded-xl border border-white/10 bg-navy/40 p-4 text-xs leading-relaxed text-muted"><p><strong className="text-ink">Email:</strong> {selected.email}</p><p className="mt-2"><strong className="text-ink">Website:</strong> {selected.website || "—"}</p><p className="mt-2"><strong className="text-ink">Industry:</strong> {selected.industry || "—"}</p><p className="mt-2"><strong className="text-ink">Description:</strong> {selected.description || "—"}</p></div><Field label="Internal review note" htmlFor="admin-company-note"><Textarea id="admin-company-note" value={note} onChange={(e) => setNote(e.target.value)} /></Field><div className="flex flex-wrap justify-end gap-2"><Button variant="danger" onClick={() => { void act("company.verify", { id: selected.id, status: "rejected", reviewNote: note }); setSelected(null); }}>Reject verification</Button><Button onClick={() => { void act("company.verify", { id: selected.id, status: "verified", reviewNote: note }); setSelected(null); }}><ShieldCheck className="h-4 w-4" /> Verify organization</Button></div></div>}
      </Modal>
    </div>
  );
}

export function AdminAnalytics({ state }: DashboardProps) {
  const hasDemo = state.internships.some((i) => i.demo) || state.users.some((u) => u.demo);
  const categories = [...new Set(state.internships.map((i) => i.category))].map((category) => ({ label: category, value: state.internships.filter((i) => i.category === category).length }));
  const trend = Array.from({ length: 7 }).map((_, index) => {
    const date = new Date(); date.setDate(date.getDate() - (6 - index));
    const key = date.toISOString().slice(0, 10);
    return { label: date.toLocaleDateString("en-IN", { weekday: "short" }), value: state.applications.filter((a) => String(a.appliedAt).slice(0, 10) === key).length };
  });
  const registrations = Array.from({ length: 6 }).map((_, index) => {
    const date = new Date(); date.setMonth(date.getMonth() - (5 - index));
    const label = date.toLocaleDateString("en-IN", { month: "short" });
    return { label, value: state.users.filter((u) => u.createdAt && new Date(u.createdAt).getMonth() === date.getMonth() && new Date(u.createdAt).getFullYear() === date.getFullYear()).length };
  });
  const listingActivity = ["pending", "approved", "rejected"].map((status) => ({ label: status.replaceAll("_", " "), value: state.internships.filter((i) => i.approvalStatus === status).length }));
  const statusDistribution = ["submitted", "under_review", "shortlisted", "accepted", "rejected"].map((status) => ({ label: status.replaceAll("_", " "), value: state.applications.filter((a) => a.status === status).length }));
  return (
    <div>
      <SectionHeader title="Analytics" description="Charts are computed from records in the active backend." action={<Badge tone={hasDemo ? "amber" : "teal"}><BarChart3 className="h-3 w-3" /> {hasDemo ? "Demo records included" : "Live data"}</Badge>} />
      {hasDemo && <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber/25 bg-amber/[0.07] p-4 text-xs leading-relaxed text-amber"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> These analytics include clearly labelled seeded demo records. In Firebase mode with no seeded data, charts reflect real database activity only.</div>}
      <div className="grid gap-5 lg:grid-cols-2">
        <BarChart title="Internship categories" items={categories} />
        <BarChart title="Applications · last 7 days" items={trend} color="bg-amber" note="Grouped by the submitted application date." />
        <BarChart title="User registrations · last 6 months" items={registrations} color="bg-sky-400" />
        <BarChart title="Listing activity by review state" items={listingActivity} color="bg-mint" />
        <BarChart title="Application status distribution" items={statusDistribution} color="bg-indigo-400" />
        <Panel title="Data summary"><div className="grid grid-cols-2 gap-3">{[
          ["Users", state.users.length], ["Students", state.users.filter((u) => u.role === "student").length],
          ["Companies", state.companies.length], ["Internships", state.internships.length],
          ["Applications", state.applications.length], ["Reports", state.reports.length],
        ].map(([label, value]) => <div key={String(label)} className="rounded-xl border border-white/10 bg-navy/40 p-4"><p className="text-xs text-muted">{label}</p><p className="mt-1 text-2xl font-bold">{value}</p></div>)}</div><p className="mt-4 text-xs leading-relaxed text-muted"><TrendingUp className="mr-1 inline h-3 w-3 text-mint" /> Analytics update whenever records change; refresh the dashboard to pull the latest state.</p></Panel>
      </div>
    </div>
  );
}

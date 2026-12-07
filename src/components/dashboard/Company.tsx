"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight, BadgeCheck, BriefcaseBusiness, Building2, CheckCircle2, Clock3,
  FileText, MessageSquare, Pencil, Plus, Send, Trash2, TrendingUp, Users, Wallet,
} from "lucide-react";
import {
  Avatar, Badge, Button, EmptyState, Field, Input, Modal, Select, StatusBadge, Textarea, useToast,
} from "@/components/ui";
import { ConfirmDialog, Panel, SectionHeader, StatCard, companyName, internshipTitle, type DashboardProps } from "./shared";
import { CATEGORIES, formatDate, isExpired, parseSkills, stipendLabel } from "@/lib/utils";
import type { Application, Internship } from "@/lib/types";

const emptyForm = {
  title: "", category: CATEGORIES[0], description: "", responsibilities: "", skills: "",
  eligibility: "", degree: "B.E. / B.Tech", year: "2nd–4th Year", location: "Bangalore, Karnataka",
  workMode: "Hybrid", stipend: "15000", duration: "3 months",
  deadline: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10), openings: "2", logoURL: "",
};
type FormState = typeof emptyForm;

function InternshipForm({ initial, onSubmit, busy, submitLabel }: { initial?: FormState; onSubmit: (form: FormState) => void; busy: boolean; submitLabel: string }) {
  const [form, setForm] = useState<FormState>(initial ?? emptyForm);
  const update = (key: keyof FormState) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm({ ...form, [key]: event.target.value });
  return (
    <form onSubmit={(event) => { event.preventDefault(); onSubmit(form); }} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><Field label="Internship title *" htmlFor="int-title"><Input id="int-title" value={form.title} onChange={update("title")} placeholder="Frontend Engineering Intern" required /></Field></div>
      <Field label="Domain / category *" htmlFor="int-category"><Select id="int-category" value={form.category} onChange={update("category")}>{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</Select></Field>
      <Field label="Location *" htmlFor="int-location"><Input id="int-location" value={form.location} onChange={update("location")} required /></Field>
      <div className="sm:col-span-2"><Field label="Description *" htmlFor="int-description"><Textarea id="int-description" value={form.description} onChange={update("description")} placeholder="Describe the role, team and learning outcomes..." required /></Field></div>
      <div className="sm:col-span-2"><Field label="Responsibilities *" htmlFor="int-responsibilities" hint="Separate each responsibility with a comma"><Textarea id="int-responsibilities" value={form.responsibilities} onChange={update("responsibilities")} placeholder="Build reusable components, Write tests, Participate in code reviews" required /></Field></div>
      <div className="sm:col-span-2"><Field label="Required skills *" htmlFor="int-skills" hint="Comma-separated"><Input id="int-skills" value={form.skills} onChange={update("skills")} placeholder="React, TypeScript, Git" required /></Field></div>
      <div className="sm:col-span-2"><Field label="Eligibility *" htmlFor="int-eligibility"><Textarea id="int-eligibility" value={form.eligibility} onChange={update("eligibility")} placeholder="Who can apply?" required /></Field></div>
      <Field label="Degree requirement" htmlFor="int-degree"><Input id="int-degree" value={form.degree} onChange={update("degree")} /></Field>
      <Field label="Year of study" htmlFor="int-year"><Input id="int-year" value={form.year} onChange={update("year")} /></Field>
      <Field label="Work mode *" htmlFor="int-mode"><Select id="int-mode" value={form.workMode} onChange={update("workMode")}><option>Remote</option><option>Hybrid</option><option>On-site</option></Select></Field>
      <Field label="Monthly stipend (₹) *" htmlFor="int-stipend"><Input id="int-stipend" type="number" min="0" value={form.stipend} onChange={update("stipend")} required /></Field>
      <Field label="Duration *" htmlFor="int-duration"><Input id="int-duration" value={form.duration} onChange={update("duration")} placeholder="3 months" required /></Field>
      <Field label="Application deadline *" htmlFor="int-deadline"><Input id="int-deadline" type="date" value={form.deadline} onChange={update("deadline")} required /></Field>
      <Field label="Number of openings *" htmlFor="int-openings"><Input id="int-openings" type="number" min="1" value={form.openings} onChange={update("openings")} required /></Field>
      <Field label="Company logo URL" htmlFor="int-logo"><Input id="int-logo" value={form.logoURL} onChange={update("logoURL")} placeholder="https://.../logo.png" /></Field>
      <div className="sm:col-span-2 flex justify-end"><Button type="submit" loading={busy}>{submitLabel} <ArrowRight className="h-4 w-4" /></Button></div>
    </form>
  );
}

const toForm = (item: Internship): FormState => ({
  title: item.title, category: item.category, description: item.description,
  responsibilities: item.responsibilities.join(", "), skills: item.skills.join(", "),
  eligibility: item.eligibility, degree: item.degree ?? "", year: item.year ?? "", location: item.location,
  workMode: item.workMode, stipend: String(item.stipend), duration: item.duration,
  deadline: new Date(item.deadline).toISOString().slice(0, 10), openings: String(item.openings), logoURL: "",
});

const formPayload = (form: FormState) => ({
  title: form.title, category: form.category, description: form.description,
  responsibilities: parseSkills(form.responsibilities), skills: parseSkills(form.skills),
  eligibility: form.eligibility, degree: form.degree, year: form.year, location: form.location,
  workMode: form.workMode, stipend: Number(form.stipend), duration: form.duration,
  deadline: form.deadline, openings: Number(form.openings),
});

export function CompanyOverview({ state, navigate }: DashboardProps) {
  const company = state.companies[0];
  const active = state.internships.filter((i) => i.approvalStatus === "approved" && !isExpired(i.deadline)).length;
  const pending = state.internships.filter((i) => i.approvalStatus === "pending").length;
  const shortlisted = state.applications.filter((a) => ["shortlisted", "accepted"].includes(a.status)).length;
  const recent = [...state.applications].sort((a, b) => String(b.appliedAt).localeCompare(String(a.appliedAt))).slice(0, 5);
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold text-mint">Company workspace</p><h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{company?.companyName ?? "Your company"}</h1><p className="mt-2 text-sm text-muted">Manage verified listings, applicants and recruiter conversations.</p></div>
        <Button onClick={() => navigate("post")}><Plus className="h-4 w-4" /> Post internship</Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<BriefcaseBusiness className="h-5 w-5" />} label="Active listings" value={active} note="Approved and open" />
        <StatCard icon={<Clock3 className="h-5 w-5" />} label="Pending approvals" value={pending} note="Awaiting admin review" tone="amber" />
        <StatCard icon={<Users className="h-5 w-5" />} label="Applications received" value={state.applications.length} note="Across your listings" tone="blue" />
        <StatCard icon={<TrendingUp className="h-5 w-5" />} label="Shortlisted candidates" value={shortlisted} note="Moving forward" />
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_320px]">
        <Panel title="Recent applications" action={<button onClick={() => navigate("applications")} className="text-xs font-semibold text-mint hover:underline">Review all <ArrowRight className="inline h-3 w-3" /></button>}>
          {recent.length === 0 ? <EmptyState icon={<Users className="h-6 w-6" />} title="No applicants yet" description="Publish an approved internship to start receiving applications." action={<Button variant="ghost" onClick={() => navigate("post")}>Post an internship</Button>} /> : <div className="space-y-3">{recent.map((application) => (
            <div key={application.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-navy/35 p-3"><div><p className="text-sm font-semibold">{state.users.find((u) => u.uid === application.studentId)?.name ?? application.fullName}</p><p className="mt-1 text-xs text-muted">{internshipTitle(state, application.internshipId)} · {formatDate(application.appliedAt)}</p></div><StatusBadge status={application.status} /></div>
          ))}</div>}
        </Panel>
        <div className="space-y-5">
          <Panel title="Verification">
            <div className="flex items-center gap-3"><Avatar name={company?.companyName ?? "Company"} src={company?.logoURL} size="lg" /><div><p className="font-semibold">{company?.companyName ?? "Company"}</p><p className="mt-1 text-xs text-muted">{company?.industry || "Add your industry"}</p></div></div>
            <div className="mt-4"><StatusBadge status={company?.verificationStatus ?? "pending"} /></div>
            <p className="mt-3 text-xs leading-relaxed text-muted">Administrators review organization details before your verified status is applied. New listings always enter Pending Review.</p>
            <Button variant="ghost" className="mt-4 w-full" onClick={() => navigate("profile")}>Company profile</Button>
          </Panel>
          <Panel title="Quick actions">
            <div className="space-y-2"><Button variant="ghost" className="w-full justify-start" onClick={() => navigate("listings")}><BriefcaseBusiness className="h-4 w-4" /> Manage listings</Button><Button variant="ghost" className="w-full justify-start" onClick={() => navigate("messages")}><MessageSquare className="h-4 w-4" /> Open messages</Button></div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

export function CompanyProfile({ state, act, busy }: DashboardProps) {
  const user = state.user!;
  const company = state.companies[0];
  const [form, setForm] = useState({ name: user.name, website: user.website ?? "", industry: user.industry ?? "", description: user.description ?? "", logoURL: company?.logoURL ?? "" });
  const update = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [key]: event.target.value });
  return (
    <div>
      <SectionHeader title="Company profile" description="Keep your organization information accurate for administrator verification and candidate trust." />
      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <Panel title="Organization details">
          <form onSubmit={(event) => { event.preventDefault(); void act("profile.update", form); }} className="space-y-4">
            <Field label="Company name *" htmlFor="company-name"><Input id="company-name" value={form.name} onChange={update("name")} required /></Field>
            <div className="grid gap-4 sm:grid-cols-2"><Field label="Website" htmlFor="company-website"><Input id="company-website" value={form.website} onChange={update("website")} /></Field><Field label="Industry" htmlFor="company-industry"><Input id="company-industry" value={form.industry} onChange={update("industry")} /></Field></div>
            <Field label="Company description" htmlFor="company-description"><Textarea id="company-description" value={form.description} onChange={update("description")} /></Field>
            <Field label="Company logo URL" htmlFor="company-logo"><Input id="company-logo" value={form.logoURL} onChange={update("logoURL")} placeholder="https://.../logo.png" /></Field>
            <div className="flex justify-end"><Button type="submit" loading={busy}>Save profile <CheckCircle2 className="h-4 w-4" /></Button></div>
          </form>
        </Panel>
        <Panel title="Verification status"><StatusBadge status={company?.verificationStatus ?? "pending"} /><p className="mt-4 text-xs leading-relaxed text-muted">An administrator reviews your company details and sets this status. Only approved internships become publicly discoverable.</p><div className="mt-5 space-y-2 text-xs"><div className="flex justify-between"><span className="text-muted">Official email</span><span>{company?.email}</span></div><div className="flex justify-between"><span className="text-muted">Listings</span><span>{state.internships.length}</span></div></div></Panel>
      </div>
    </div>
  );
}

export function PostInternship({ state, act, busy, navigate }: DashboardProps) {
  const toast = useToast();
  async function submit(form: FormState) {
    if (form.logoURL) await act("profile.update", { logoURL: form.logoURL });
    const ok = await act("internship.create", formPayload(form));
    if (ok) { toast("Listing submitted for admin review.", "success"); navigate("listings"); }
  }
  return <div><SectionHeader title="Post an internship" description="Submit a complete opportunity for administrator verification." /><Panel><InternshipForm onSubmit={(form) => void submit(form)} busy={busy} submitLabel="Submit for review" /><p className="mt-5 border-t border-white/10 pt-4 text-xs leading-relaxed text-muted">The listing is saved with status <strong className="text-amber">Pending Review</strong>. It becomes publicly discoverable only after an administrator approves and verifies it.</p></Panel></div>;
}

export function CompanyListings({ state, act, busy, navigate }: DashboardProps) {
  const [editing, setEditing] = useState<Internship | null>(null);
  const [deleting, setDeleting] = useState<Internship | null>(null);
  return (
    <div>
      <SectionHeader title="Manage listings" description="Edit your own internships, monitor approval status and remove outdated opportunities." action={<Button onClick={() => navigate("post")}><Plus className="h-4 w-4" /> New listing</Button>} />
      {state.internships.length === 0 ? <EmptyState icon={<BriefcaseBusiness className="h-6 w-6" />} title="No listings yet" description="Create your first internship listing and submit it for administrator review." action={<Button onClick={() => navigate("post")}>Post internship</Button>} /> : (
        <div className="space-y-3">{state.internships.map((item) => (
          <div key={item.id} className="cc-card flex flex-col gap-4 p-4 lg:flex-row lg:items-center">
            <Avatar name={companyName(state, item.companyId)} src={state.companies.find((c) => c.id === item.companyId)?.logoURL} />
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{item.title}</p><StatusBadge status={item.approvalStatus} />{item.verificationStatus === "verified" && <Badge tone="teal"><BadgeCheck className="h-3 w-3" /> Verified</Badge>}</div><p className="mt-1 text-xs text-muted">{item.category} · {item.location} · {stipendLabel(item.stipend)} · {item.duration}</p><p className="mt-1 text-xs text-muted">Deadline {formatDate(item.deadline)} · {item.openings} opening{item.openings === 1 ? "" : "s"}</p>{item.reviewNote && <p className="mt-2 text-xs text-amber">Review note: {item.reviewNote}</p>}</div>
            <div className="flex flex-wrap gap-2"><Link href={`/internships/${item.id}`} className="cc-btn-ghost !py-2 !text-xs">View</Link><Button size="sm" variant="ghost" onClick={() => setEditing(item)}><Pencil className="h-3.5 w-3.5" /> Edit</Button><Button size="sm" variant="danger" onClick={() => setDeleting(item)} aria-label="Delete listing"><Trash2 className="h-3.5 w-3.5" /></Button></div>
          </div>
        ))}</div>
      )}
      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit internship" description="Company edits return the listing to Pending Review." wide>{editing && <InternshipForm initial={toForm(editing)} busy={busy} submitLabel="Save changes" onSubmit={(form) => { void act("internship.update", { id: editing.id, ...formPayload(form) }); setEditing(null); }} />}</Modal>
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} title="Remove this listing?" description="The internship and its public details will be removed. This cannot be undone." confirmLabel="Remove listing" onConfirm={() => { if (deleting) void act("internship.delete", { id: deleting.id }); }} busy={busy} />
    </div>
  );
}

export function CompanyApplications({ state, act, busy, navigate }: DashboardProps) {
  const [selected, setSelected] = useState<Application | null>(null);
  const statuses = ["submitted", "under_review", "shortlisted", "accepted", "rejected"];
  return (
    <div>
      <SectionHeader title="Applications" description="Review candidates for your listings and update their progress." />
      {state.applications.length === 0 ? <EmptyState icon={<Users className="h-6 w-6" />} title="No applications received" description="Applications will appear here once students apply to your approved listings." /> : (
        <div className="cc-card overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase tracking-wide text-muted"><tr><th className="px-4 py-3">Candidate</th><th className="px-4 py-3">Internship</th><th className="px-4 py-3">Applied</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Update status</th><th className="px-4 py-3 text-right">Actions</th></tr></thead><tbody>
          {state.applications.map((application) => {
            const candidate = state.users.find((u) => u.uid === application.studentId);
            return (
              <tr key={application.id} className="border-b border-white/[0.06] last:border-0 hover:bg-white/[0.025]">
                <td className="px-4 py-3"><div className="flex items-center gap-2"><Avatar name={candidate?.name ?? application.fullName} size="sm" /><div><p className="font-semibold">{candidate?.name ?? application.fullName}</p><p className="text-[11px] text-muted">{candidate?.email ?? application.email}</p></div></div></td>
                <td className="px-4 py-3 text-xs">{internshipTitle(state, application.internshipId)}</td>
                <td className="px-4 py-3 text-xs text-muted">{formatDate(application.appliedAt)}</td>
                <td className="px-4 py-3"><StatusBadge status={application.status} /></td>
                <td className="px-4 py-3"><Select value={application.status} onChange={(e) => void act("application.status", { id: application.id, status: e.target.value })} aria-label={`Update status for ${application.fullName}`} className="!py-1.5 !text-xs">{statuses.map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}</Select></td>
                <td className="px-4 py-3"><div className="flex justify-end gap-2"><Button size="sm" variant="ghost" onClick={() => setSelected(application)}>View</Button><Button size="sm" variant="subtle" onClick={() => void act("conversation.create", { applicationId: application.id, subject: internshipTitle(state, application.internshipId) }).then((ok) => { if (ok) navigate("messages"); })} aria-label="Message candidate"><Send className="h-3.5 w-3.5" /></Button></div></td>
              </tr>
            );
          })}
        </tbody></table></div>
      )}
      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Candidate application" description={selected ? internshipTitle(state, selected.internshipId) : ""}>
        {selected && <div className="space-y-4">
          {(() => { const candidate = state.users.find((u) => u.uid === selected.studentId); return <div className="rounded-xl border border-white/10 bg-navy/40 p-4"><div className="flex items-center gap-3"><Avatar name={candidate?.name ?? selected.fullName} /><div><p className="font-semibold">{candidate?.name ?? selected.fullName}</p><p className="text-xs text-muted">{candidate?.email ?? selected.email}</p></div></div><div className="mt-4 grid grid-cols-2 gap-2 text-xs text-muted"><span>Degree: {candidate?.degree ?? "—"}</span><span>Year: {candidate?.year ?? "—"}</span><span>College: {candidate?.college ?? "—"}</span><span>Skills: {(candidate?.skills ?? []).join(", ") || "—"}</span></div></div>; })()}
          <div><p className="cc-label">Application message</p><p className="rounded-xl border border-white/10 bg-navy/40 p-3 text-sm leading-relaxed text-muted">{selected.coverLetter}</p></div>
          {selected.resumeURL && <a href={selected.resumeURL} target="_blank" rel="noreferrer" className="cc-btn-ghost w-full"><FileText className="h-4 w-4" /> View authorized resume</a>}
          <div className="flex items-center justify-between"><span className="text-sm text-muted">Status</span><StatusBadge status={selected.status} /></div>
        </div>}
      </Modal>
    </div>
  );
}

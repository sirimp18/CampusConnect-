"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight, BadgeCheck, Bookmark, BriefcaseBusiness, CalendarClock, CheckCircle2,
  FileText, GraduationCap, MapPin, Plus, Sparkles, Target, Trash2, TrendingUp, Wallet,
} from "lucide-react";
import {
  Avatar, Badge, Button, EmptyState, Field, Input, Modal, Select, StatusBadge, Textarea, useToast,
} from "@/components/ui";
import { ConfirmDialog, Panel, SectionHeader, StatCard, companyName, internshipTitle, type DashboardProps } from "./shared";
import { CATEGORIES, daysUntil, formatDate, isExpired, matchScore, profileCompletion, stipendLabel } from "@/lib/utils";
import type { Application, Internship } from "@/lib/types";

function OpportunityRow({ internship, state, showMatch }: { internship: Internship; state: DashboardProps["state"]; showMatch?: number }) {
  const company = state.companies.find((c) => c.id === internship.companyId);
  const days = daysUntil(internship.deadline);
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-navy/35 p-4 sm:flex-row sm:items-center">
      <Avatar name={company?.companyName ?? "Company"} src={company?.logoURL} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{internship.title}</p>
        <p className="mt-0.5 text-xs text-muted">{company?.companyName ?? "Company"} · {internship.location}</p>
        <div className="mt-2 flex flex-wrap gap-2 text-[10px] text-muted"><span className="cc-chip !py-0.5">{stipendLabel(internship.stipend)}</span><span className="cc-chip !py-0.5">{internship.duration}</span><span className="cc-chip !py-0.5">{internship.workMode}</span>{showMatch !== undefined && <span className="cc-chip !py-0.5 !text-mint">{showMatch}% match</span>}</div>
      </div>
      <div className="flex items-center gap-3 sm:flex-col sm:items-end">
        <span className={`text-xs ${days <= 7 ? "text-amber" : "text-muted"}`}>{isExpired(internship.deadline) ? "Closed" : `${days} days left`}</span>
        <Link href={`/internships/${internship.id}`} className="text-xs font-semibold text-mint hover:underline">View details <ArrowRight className="inline h-3 w-3" /></Link>
      </div>
    </div>
  );
}

export function StudentOverview({ state, navigate }: DashboardProps) {
  const user = state.user!;
  const completion = profileCompletion(user);
  const shortlisted = state.applications.filter((a) => ["shortlisted", "accepted"].includes(a.status)).length;
  const live = state.internships.filter((i) => i.approvalStatus === "approved" && !isExpired(i.deadline));
  const recommended = [...live].map((item) => ({ item, score: matchScore(item, user) })).filter((row) => row.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);
  const deadlineIds = [...new Set([...state.saved.map((s) => s.internshipId), ...state.applications.map((a) => a.internshipId)])];
  const upcoming = deadlineIds.map((id) => live.find((i) => i.id === id)).filter((i): i is Internship => Boolean(i)).sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime()).slice(0, 4);
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold text-mint">Student workspace</p><h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Good to see you, {user.name.split(" ")[0]}.</h1><p className="mt-2 text-sm text-muted">Here is your internship activity and what needs attention next.</p></div>
        <Button onClick={() => navigate("explore")}>Explore internships <ArrowRight className="h-4 w-4" /></Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<BriefcaseBusiness className="h-5 w-5" />} label="Total applications" value={state.applications.length} note="Across all opportunities" />
        <StatCard icon={<TrendingUp className="h-5 w-5" />} label="Shortlisted / accepted" value={shortlisted} note="Positive progress" tone="amber" />
        <StatCard icon={<Bookmark className="h-5 w-5" />} label="Saved internships" value={state.saved.length} note="Ready to revisit" tone="blue" />
        <StatCard icon={<Sparkles className="h-5 w-5" />} label="Available opportunities" value={live.length} note="Verified and open" />
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <Panel title="Recommended for you" action={<Badge tone="teal"><Target className="h-3 w-3" /> Rule-based matching</Badge>}>
            {recommended.length === 0 ? <EmptyState icon={<Sparkles className="h-6 w-6" />} title="Add skills to unlock recommendations" description="Complete your profile with relevant skills, degree and department to get transparent skill-overlap matches." action={<Button variant="ghost" onClick={() => navigate("profile")}>Complete profile</Button>} /> : <div className="space-y-3">{recommended.map(({ item, score }) => <OpportunityRow key={item.id} internship={item} state={state} showMatch={Math.min(99, score)} />)}</div>}
            <p className="mt-4 text-[11px] leading-relaxed text-muted">Recommendations use overlapping profile skills, academic alignment, verification and deadline proximity. Matching is modular and can be replaced with an advanced model later.</p>
          </Panel>
          <Panel title="Recent opportunities" action={<button onClick={() => navigate("explore")} className="text-xs font-semibold text-mint hover:underline">Explore all <ArrowRight className="inline h-3 w-3" /></button>}>
            <div className="space-y-3">{live.slice(0, 3).map((item) => <OpportunityRow key={item.id} internship={item} state={state} />)}</div>
          </Panel>
        </div>
        <div className="space-y-5">
          <Panel title="Profile completion">
            <div className="flex items-center justify-between"><span className="text-3xl font-extrabold text-mint">{completion}%</span><GraduationCap className="h-7 w-7 text-muted" /></div>
            <div className="mt-3 h-2 rounded-full bg-white/10"><div className="h-2 rounded-full bg-teal transition-all" style={{ width: `${completion}%` }} /></div>
            <p className="mt-3 text-xs leading-relaxed text-muted">A complete profile makes applications faster and improves transparent skill-based recommendations.</p>
            <Button variant="ghost" className="mt-4 w-full" onClick={() => navigate("profile")}>Update profile</Button>
          </Panel>
          <Panel title="Upcoming deadlines" action={<CalendarClock className="h-4 w-4 text-amber" />}>
            {upcoming.length === 0 ? <p className="text-sm text-muted">Save or apply for an internship to see deadline reminders here.</p> : <div className="space-y-3">{upcoming.map((item) => (
              <div key={item.id} className="rounded-xl border border-white/10 bg-navy/40 p-3"><div className="flex items-start justify-between gap-2"><p className="text-xs font-semibold">{item.title}</p>{daysUntil(item.deadline) <= 7 && <Badge tone="amber">Soon</Badge>}</div><p className="mt-2 text-[11px] text-muted">{formatDate(item.deadline)} · {daysUntil(item.deadline)} days remaining</p></div>
            ))}</div>}
            <button onClick={() => navigate("notifications")} className="mt-4 w-full text-xs font-semibold text-mint hover:underline">Open notification centre</button>
          </Panel>
        </div>
      </div>
    </div>
  );
}

export function StudentApplications({ state, act, busy, navigate }: DashboardProps) {
  const [selected, setSelected] = useState<Application | null>(null);
  const [withdraw, setWithdraw] = useState<Application | null>(null);
  const applications = [...state.applications].sort((a, b) => String(b.appliedAt).localeCompare(String(a.appliedAt)));
  return (
    <div>
      <SectionHeader title="My applications" description="Track every application from submission to decision." action={<Button variant="ghost" onClick={() => navigate("explore")}><Plus className="h-4 w-4" /> Find opportunities</Button>} />
      {applications.length === 0 ? <EmptyState icon={<FileText className="h-6 w-6" />} title="No applications yet" description="Find a verified internship that matches your skills and submit your first application." action={<Button onClick={() => navigate("explore")}>Explore internships</Button>} /> : (
        <div className="cc-card overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase tracking-wide text-muted"><tr><th className="px-5 py-3">Company / Role</th><th className="px-5 py-3">Applied</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Last updated</th><th className="px-5 py-3 text-right">Actions</th></tr></thead>
            <tbody>{applications.map((application) => (
              <tr key={application.id} className="border-b border-white/[0.06] last:border-0 hover:bg-white/[0.025]">
                <td className="px-5 py-4"><p className="font-semibold">{internshipTitle(state, application.internshipId)}</p><p className="mt-1 text-xs text-muted">{companyName(state, application.companyId)}</p></td>
                <td className="px-5 py-4 text-xs text-muted">{formatDate(application.appliedAt)}</td>
                <td className="px-5 py-4"><StatusBadge status={application.status} /></td>
                <td className="px-5 py-4 text-xs text-muted">{formatDate(application.updatedAt)}</td>
                <td className="px-5 py-4"><div className="flex justify-end gap-2"><Button size="sm" variant="ghost" onClick={() => setSelected(application)}>View details</Button>{["submitted", "under_review"].includes(application.status) && <Button size="sm" variant="danger" onClick={() => setWithdraw(application)} aria-label="Withdraw application"><Trash2 className="h-3.5 w-3.5" /></Button>}</div></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Application details" description={selected ? `${internshipTitle(state, selected.internshipId)} · ${companyName(state, selected.companyId)}` : ""}>
        {selected && <div className="space-y-4">
          <div className="flex items-center justify-between"><span className="text-sm text-muted">Current status</span><StatusBadge status={selected.status} /></div>
          <div className="grid grid-cols-2 gap-3 text-xs"><div className="rounded-xl bg-white/[0.04] p-3"><p className="text-muted">Applied</p><p className="mt-1 font-semibold">{formatDate(selected.appliedAt)}</p></div><div className="rounded-xl bg-white/[0.04] p-3"><p className="text-muted">Last updated</p><p className="mt-1 font-semibold">{formatDate(selected.updatedAt)}</p></div></div>
          <div><p className="cc-label">Application message</p><p className="rounded-xl border border-white/10 bg-navy/40 p-3 text-sm leading-relaxed text-muted">{selected.coverLetter}</p></div>
          <div><p className="cc-label">Resume</p>{selected.resumeURL ? <a href={selected.resumeURL} target="_blank" rel="noreferrer" className="cc-btn-ghost w-full"><FileText className="h-4 w-4" /> {selected.resumeName || "View resume"}</a> : <p className="text-sm text-muted">No resume attached.</p>}</div>
          <Link href={`/internships/${selected.internshipId}`} className="cc-btn-ghost w-full">View internship <ArrowRight className="h-4 w-4" /></Link>
        </div>}
      </Modal>
      <ConfirmDialog open={Boolean(withdraw)} onClose={() => setWithdraw(null)} title="Withdraw application?" description="This removes the submitted application. You can apply again while the listing remains open." confirmLabel="Withdraw" onConfirm={() => { if (withdraw) void act("application.withdraw", { id: withdraw.id }); }} busy={busy} />
    </div>
  );
}

export function StudentSaved({ state, act, navigate }: DashboardProps) {
  const toast = useToast();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const savedInternships = state.saved.map((item) => state.internships.find((i) => i.id === item.internshipId)).filter((i): i is Internship => Boolean(i));
  const comparison = selectedIds.map((id) => savedInternships.find((i) => i.id === id)).filter((i): i is Internship => Boolean(i));
  const toggleCompare = (id: string) => {
    if (selectedIds.includes(id)) setSelectedIds(selectedIds.filter((v) => v !== id));
    else if (selectedIds.length >= 3) toast("You can compare up to three internships at a time.", "error");
    else setSelectedIds([...selectedIds, id]);
  };
  return (
    <div>
      <SectionHeader title="Saved internships" description="Revisit bookmarked opportunities and compare the details that matter." action={<Button variant="ghost" onClick={() => navigate("explore")}>Explore more <ArrowRight className="h-4 w-4" /></Button>} />
      {savedInternships.length === 0 ? <EmptyState icon={<Bookmark className="h-6 w-6" />} title="No saved internships yet" description="Use the bookmark icon on any listing to keep it here for later comparison." action={<Button onClick={() => navigate("explore")}>Browse internships</Button>} /> : (
        <div className="space-y-3">{savedInternships.map((item) => {
          const company = state.companies.find((c) => c.id === item.companyId);
          const days = daysUntil(item.deadline);
          return (
            <div key={item.id} className="cc-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
              <label className="flex items-center gap-2"><input type="checkbox" checked={selectedIds.includes(item.id)} onChange={() => toggleCompare(item.id)} className="h-4 w-4 accent-teal" /><span className="sr-only">Select for comparison</span></label>
              <Avatar name={company?.companyName ?? "Company"} src={company?.logoURL} />
              <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{item.title}</p>{item.verificationStatus === "verified" && <Badge tone="teal"><BadgeCheck className="h-3 w-3" /> Verified</Badge>}{days >= 0 && days <= 7 && <Badge tone="amber">Closing soon</Badge>}</div><p className="mt-1 text-xs text-muted">{company?.companyName ?? "Company"} · {item.location} · {stipendLabel(item.stipend)}</p><p className="mt-1 text-xs text-muted">Deadline: {formatDate(item.deadline)} {isExpired(item.deadline) ? "(closed)" : `· ${days} days left`}</p></div>
              <div className="flex flex-wrap gap-2"><Link href={`/internships/${item.id}`} className="cc-btn-ghost !py-2 !text-xs">View / Apply</Link><Button size="sm" variant="danger" onClick={() => void act("saved.toggle", { internshipId: item.id })}><Bookmark className="h-3.5 w-3.5" /> Unsave</Button></div>
            </div>
          );
        })}</div>
      )}
      {comparison.length > 0 && (
        <Panel title={`Compare opportunities (${comparison.length})`} className="mt-6">
          <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-xs"><thead className="border-b border-white/10 text-muted"><tr><th className="px-3 py-3">Detail</th>{comparison.map((item) => <th key={item.id} className="px-3 py-3">{item.title}</th>)}</tr></thead><tbody>
            {[
              { label: "Company", value: (i: Internship) => companyName(state, i.companyId) },
              { label: "Stipend", value: (i: Internship) => stipendLabel(i.stipend) },
              { label: "Location / mode", value: (i: Internship) => `${i.location} · ${i.workMode}` },
              { label: "Duration", value: (i: Internship) => i.duration },
              { label: "Skills", value: (i: Internship) => i.skills.join(", ") },
              { label: "Eligibility", value: (i: Internship) => i.eligibility },
              { label: "Deadline", value: (i: Internship) => formatDate(i.deadline) },
            ].map((row) => <tr key={row.label} className="border-b border-white/[0.06]"><td className="px-3 py-3 font-semibold text-muted">{row.label}</td>{comparison.map((item) => <td key={item.id} className="px-3 py-3">{row.value(item)}</td>)}</tr>)}
          </tbody></table></div>
          <Button variant="ghost" className="mt-4" onClick={() => setSelectedIds([])}>Clear comparison</Button>
        </Panel>
      )}
    </div>
  );
}

export function StudentProfile({ state, act, busy }: DashboardProps) {
  const user = state.user!;
  const [form, setForm] = useState({
    name: user.name, college: user.college ?? "", degree: user.degree ?? "", department: user.department ?? "",
    year: user.year ?? "3rd Year", skills: (user.skills ?? []).join(", "), resumeName: user.resumeName ?? "",
  });
  const update = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm({ ...form, [key]: event.target.value });
  const completion = profileCompletion(user);
  return (
    <div>
      <SectionHeader title="My profile" description="Keep your academic details and skills current for faster applications and better matches." />
      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <Panel title="Profile information">
          <form onSubmit={(event) => { event.preventDefault(); void act("profile.update", { ...form, skills: form.skills.split(",").map((s) => s.trim()).filter(Boolean) }); }} className="space-y-4">
            <Field label="Full name *" htmlFor="profile-name"><Input id="profile-name" value={form.name} onChange={update("name")} required /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="College name" htmlFor="profile-college"><Input id="profile-college" value={form.college} onChange={update("college")} /></Field>
              <Field label="Degree" htmlFor="profile-degree"><Input id="profile-degree" value={form.degree} onChange={update("degree")} /></Field>
              <Field label="Department" htmlFor="profile-department"><Input id="profile-department" value={form.department} onChange={update("department")} /></Field>
              <Field label="Current year" htmlFor="profile-year"><Select id="profile-year" value={form.year} onChange={update("year")}><option>1st Year</option><option>2nd Year</option><option>3rd Year</option><option>4th Year</option><option>Postgraduate</option></Select></Field>
            </div>
            <Field label="Skills" htmlFor="profile-skills" hint="Comma-separated. These power transparent rule-based recommendations."><Input id="profile-skills" value={form.skills} onChange={update("skills")} placeholder="React, TypeScript, Python" /></Field>
            <Field label="Profile resume label" htmlFor="profile-resume"><Input id="profile-resume" value={form.resumeName} onChange={update("resumeName")} placeholder="Aarav_Resume.pdf" /></Field>
            <div className="flex items-center justify-between gap-3"><p className="text-xs text-muted">Resume files are uploaded when you apply.</p><Button type="submit" loading={busy}>Save profile <CheckCircle2 className="h-4 w-4" /></Button></div>
          </form>
        </Panel>
        <div className="space-y-5">
          <Panel title="Completion"><p className="text-4xl font-extrabold text-mint">{completion}%</p><div className="mt-3 h-2 rounded-full bg-white/10"><div className="h-2 rounded-full bg-teal" style={{ width: `${completion}%` }} /></div><p className="mt-4 text-xs leading-relaxed text-muted">Include your college, degree, department, year, skills and resume label to reach 100%.</p></Panel>
          <Panel title="Matching profile"><div className="space-y-2 text-xs"><div className="flex justify-between"><span className="text-muted">Skills</span><span>{(user.skills ?? []).length}</span></div><div className="flex justify-between"><span className="text-muted">Degree</span><span>{user.degree || "—"}</span></div><div className="flex justify-between"><span className="text-muted">Year</span><span>{user.year || "—"}</span></div></div><div className="mt-4 flex flex-wrap gap-1.5">{(user.skills ?? []).slice(0, 8).map((skill) => <span key={skill} className="cc-chip !px-2 !py-0.5 !text-[10px]">{skill}</span>)}</div></Panel>
        </div>
      </div>
    </div>
  );
}

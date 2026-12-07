"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft, ArrowRight, BadgeCheck, Bookmark, Building2, CalendarClock, CheckCircle2,
  Clock3, FileText, Flag, GraduationCap, Layers3, MapPin, ShieldAlert, UploadCloud,
  Users, Wallet,
} from "lucide-react";
import { Avatar, Badge, Button, EmptyState, Field, Input, Modal, Select, Skeleton, StatusBadge, Textarea, useToast } from "@/components/ui";
import { PublicShell } from "@/components/marketing";
import { useAppState } from "@/hooks/useAppState";
import { REPORT_REASONS, daysUntil, formatDate, isExpired, stipendLabel } from "@/lib/utils";

export default function InternshipDetail({ internshipId }: { internshipId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const { state, loading, act } = useAppState();
  const internship = state.internships.find((item) => item.id === internshipId);
  const company = state.companies.find((item) => item.id === internship?.companyId);
  const user = state.user;
  const saved = state.saved.some((item) => item.internshipId === internshipId);
  const applied = state.applications.some((item) => item.internshipId === internshipId);
  const [applyOpen, setApplyOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [useProfile, setUseProfile] = useState(false);
  const [application, setApplication] = useState({ fullName: "", email: "", coverLetter: "" });
  const [report, setReport] = useState({ reason: REPORT_REASONS[0], description: "" });

  useEffect(() => {
    if (user) setApplication((current) => ({ ...current, fullName: current.fullName || user.name, email: current.email || user.email }));
  }, [user]);

  const loginFirst = (action: string) => {
    toast(`Sign in as a student to ${action}.`, "info");
    router.push(`/auth/login?next=${encodeURIComponent(pathname)}`);
  };

  async function toggleSave() {
    if (!user) return loginFirst("save internships");
    if (user.role !== "student") return toast("Only student accounts can save internships.", "error");
    await act("saved.toggle", { internshipId });
  }

  async function submitApplication(event: React.FormEvent) {
    event.preventDefault();
    if (!user) return loginFirst("apply");
    if (user.role !== "student") return toast("Only student accounts can apply.", "error");
    if (application.coverLetter.trim().length < 20) return toast("Write an application message of at least 20 characters.", "error");
    setBusy(true);
    try {
      let resumeURL = "";
      let resumeName = "";
      if (file) {
        const formData = new FormData();
        formData.append("file", file);
        const response = await fetch("/api/upload", { method: "POST", body: formData });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Resume upload failed.");
        resumeURL = data.url;
        resumeName = data.name;
      } else if (useProfile && user.resumeName) {
        resumeURL = "/api/resume/profile";
        resumeName = user.resumeName;
      } else {
        throw new Error("Upload a resume or choose your saved profile resume.");
      }
      const ok = await act("application.create", { internshipId, ...application, resumeURL, resumeName });
      if (ok) { setApplyOpen(false); setFile(null); }
    } catch (error) {
      toast(error instanceof Error ? error.message : "Unable to submit application.", "error");
    } finally { setBusy(false); }
  }

  async function submitReport(event: React.FormEvent) {
    event.preventDefault();
    if (!user) return loginFirst("report listings");
    if (report.description.trim().length < 10) return toast("Add at least 10 characters describing the concern.", "error");
    setBusy(true);
    const ok = await act("report.create", { internshipId, ...report });
    setBusy(false);
    if (ok) setReportOpen(false);
  }

  if (loading) return <PublicShell><div className="cc-section py-12"><Skeleton className="h-48" /><div className="mt-6 grid gap-5 lg:grid-cols-3"><Skeleton className="h-96 lg:col-span-2" /><Skeleton className="h-80" /></div></div></PublicShell>;
  if (!internship) return <PublicShell><div className="cc-section py-16"><EmptyState icon={<ShieldAlert className="h-6 w-6" />} title="Internship not available" description="This listing may have been removed, rejected or is awaiting administrative approval." action={<Link href="/internships" className="cc-btn">Browse internships</Link>} /></div></PublicShell>;

  const expired = isExpired(internship.deadline);
  const days = daysUntil(internship.deadline);
  return (
    <PublicShell>
      <div className="cc-section py-8 sm:py-10">
        <Link href="/internships" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-muted transition hover:text-mint"><ArrowLeft className="h-4 w-4" /> Back to opportunities</Link>
        <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
          <div className="space-y-6">
            <div className="cc-card relative overflow-hidden p-6 sm:p-8">
              <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-teal/10 blur-3xl" />
              <div className="relative flex flex-wrap items-start justify-between gap-5">
                <div className="flex items-start gap-4">
                  <Avatar name={company?.companyName ?? "Company"} src={company?.logoURL} size="lg" />
                  <div>
                    <div className="flex flex-wrap gap-2">
                      {internship.verificationStatus === "verified" ? <Badge tone="teal"><BadgeCheck className="h-3 w-3" /> Verified listing</Badge> : <Badge tone="amber">Pending verification</Badge>}
                      {internship.demo && <Badge tone="blue">Demo data</Badge>}
                      {expired && <Badge tone="red">Applications closed</Badge>}
                    </div>
                    <h1 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">{internship.title}</h1>
                    <p className="mt-2 flex items-center gap-2 text-sm text-muted"><Building2 className="h-4 w-4" /> {company?.companyName ?? "Company"} · {internship.category}</p>
                  </div>
                </div>
                <button onClick={() => void toggleSave()} aria-label={saved ? "Unsave internship" : "Save internship"} className={`rounded-xl border p-3 transition ${saved ? "border-mint/40 bg-teal/15 text-mint" : "border-white/12 text-muted hover:border-mint/30 hover:text-mint"}`}><Bookmark className={`h-5 w-5 ${saved ? "fill-current" : ""}`} /></button>
              </div>
              <div className="relative mt-8 grid grid-cols-2 gap-3 border-t border-white/10 pt-6 sm:grid-cols-4">
                {[
                  { icon: MapPin, label: "Location", value: internship.location },
                  { icon: Wallet, label: "Stipend", value: stipendLabel(internship.stipend) },
                  { icon: Clock3, label: "Duration", value: internship.duration },
                  { icon: Layers3, label: "Work mode", value: internship.workMode },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl border border-white/10 bg-navy/40 p-3"><item.icon className="h-4 w-4 text-mint" /><p className="mt-2 text-[10px] uppercase tracking-wide text-muted">{item.label}</p><p className="mt-0.5 text-xs font-semibold">{item.value}</p></div>
                ))}
              </div>
            </div>

            <div className="cc-card p-6 sm:p-8">
              <h2 className="text-lg font-bold">About the internship</h2>
              <p className="mt-3 text-sm leading-7 text-muted">{internship.description}</p>
              <h3 className="mt-7 text-base font-bold">Responsibilities</h3>
              <ul className="mt-3 space-y-2">{internship.responsibilities.map((item) => <li key={item} className="flex items-start gap-2 text-sm text-muted"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-mint" /> {item}</li>)}</ul>
              <h3 className="mt-7 text-base font-bold">Required skills</h3>
              <div className="mt-3 flex flex-wrap gap-2">{internship.skills.map((skill) => <span key={skill} className="cc-chip">{skill}</span>)}</div>
            </div>

            <div className="cc-card p-6 sm:p-8">
              <h2 className="text-lg font-bold">Eligibility & company</h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div className="space-y-3 text-sm">
                  <p className="flex items-start gap-2 text-muted"><GraduationCap className="mt-0.5 h-4 w-4 text-mint" /><span><strong className="text-ink">Eligibility:</strong> {internship.eligibility}</span></p>
                  <p className="flex items-start gap-2 text-muted"><GraduationCap className="mt-0.5 h-4 w-4 text-mint" /><span><strong className="text-ink">Degree:</strong> {internship.degree || "Any degree"}</span></p>
                  <p className="flex items-start gap-2 text-muted"><GraduationCap className="mt-0.5 h-4 w-4 text-mint" /><span><strong className="text-ink">Year:</strong> {internship.year || "Any year"}</span></p>
                  <p className="flex items-start gap-2 text-muted"><Users className="mt-0.5 h-4 w-4 text-mint" /><span><strong className="text-ink">Openings:</strong> {internship.openings}</span></p>
                </div>
                <div className="rounded-xl border border-white/10 bg-navy/40 p-4">
                  <div className="flex items-center gap-3"><Avatar name={company?.companyName ?? "Company"} src={company?.logoURL} /><div><p className="text-sm font-bold">{company?.companyName ?? "Company"}</p><p className="text-xs text-muted">{company?.industry ?? "Technology"}</p></div></div>
                  <p className="mt-3 text-xs leading-relaxed text-muted">{company?.description ?? "Company information is reviewed by an administrator before verification."}</p>
                  {company?.verificationStatus === "verified" && <Badge tone="teal" className="mt-3"><BadgeCheck className="h-3 w-3" /> Organization verified</Badge>}
                </div>
              </div>
            </div>
          </div>

          <aside className="space-y-5 lg:sticky lg:top-24">
            <div className="cc-card p-6">
              <p className="text-xs uppercase tracking-wider text-muted">Application deadline</p>
              <p className="mt-2 text-xl font-bold">{formatDate(internship.deadline)}</p>
              <p className={`mt-2 flex items-center gap-2 text-xs ${expired ? "text-rose-300" : days <= 7 ? "text-amber" : "text-mint"}`}><CalendarClock className="h-4 w-4" /> {expired ? "This deadline has passed" : `${days} day${days === 1 ? "" : "s"} remaining`}</p>
              <div className="mt-6 space-y-2">
                {expired ? (
                  <div className="rounded-xl border border-rose-400/25 bg-rose-400/[0.08] p-3 text-xs leading-relaxed text-rose-200">Applications are closed for this listing. Browse other verified opportunities instead.</div>
                ) : applied ? (
                  <div className="rounded-xl border border-mint/25 bg-teal/[0.08] p-3 text-xs leading-relaxed text-mint">You have already applied. Track this application from your student dashboard.</div>
                ) : user && user.role !== "student" ? (
                  <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs leading-relaxed text-muted">Student accounts can apply for internships. Company and admin accounts cannot.</div>
                ) : null}
                <Button className="w-full" onClick={() => { if (!user) loginFirst("apply"); else setApplyOpen(true); }} disabled={expired || applied || Boolean(user && user.role !== "student")}>
                  {applied ? "Already applied" : "Apply Now"} <ArrowRight className="h-4 w-4" />
                </Button>
                <Button variant="ghost" className="w-full" onClick={() => void toggleSave()}><Bookmark className={`h-4 w-4 ${saved ? "fill-current" : ""}`} /> {saved ? "Saved internship" : "Save internship"}</Button>
                <button onClick={() => { if (!user) loginFirst("report listings"); else setReportOpen(true); }} className="mt-2 flex w-full items-center justify-center gap-2 py-1 text-xs font-semibold text-muted transition hover:text-amber"><Flag className="h-3.5 w-3.5" /> Report this listing</button>
              </div>
            </div>
            <div className="cc-card p-5">
              <h3 className="text-sm font-bold">Verification details</h3>
              <div className="mt-3 flex items-center justify-between text-xs text-muted"><span>Listing status</span><StatusBadge status={internship.approvalStatus} /></div>
              <div className="mt-2 flex items-center justify-between text-xs text-muted"><span>Verification</span><StatusBadge status={internship.verificationStatus} /></div>
              {internship.reviewNote && <p className="mt-3 border-t border-white/10 pt-3 text-xs leading-relaxed text-muted"><strong className="text-ink">Review note:</strong> {internship.reviewNote}</p>}
            </div>
          </aside>
        </div>
      </div>

      <Modal open={applyOpen} onClose={() => setApplyOpen(false)} title="Apply for this internship" description={`${internship.title} · ${company?.companyName ?? "Company"}`} wide>
        <form onSubmit={submitApplication} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name *" htmlFor="apply-name"><Input id="apply-name" value={application.fullName} onChange={(e) => setApplication({ ...application, fullName: e.target.value })} required /></Field>
            <Field label="Email *" htmlFor="apply-email"><Input id="apply-email" type="email" value={application.email} onChange={(e) => setApplication({ ...application, email: e.target.value })} required /></Field>
          </div>
          <Field label="Short cover letter / application message *" htmlFor="apply-letter"><Textarea id="apply-letter" value={application.coverLetter} onChange={(e) => setApplication({ ...application, coverLetter: e.target.value })} placeholder="Introduce yourself and explain why this internship is a good fit..." required /></Field>
          <div className="rounded-xl border border-white/10 bg-navy/40 p-4">
            <p className="text-xs font-semibold">Resume *</p>
            <label className="mt-3 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-white/15 bg-white/[0.03] p-3 text-sm text-muted transition hover:border-mint/40">
              <UploadCloud className="h-5 w-5 text-mint" /><span className="flex-1">{file ? file.name : "Choose PDF, DOC or DOCX (max 2 MB)"}</span>
              <input type="file" accept=".pdf,.doc,.docx,application/pdf" className="sr-only" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setUseProfile(false); }} />
            </label>
            {user?.resumeName && (
              <label className="mt-3 flex items-center gap-2 text-xs text-muted"><input type="checkbox" checked={useProfile} onChange={(e) => { setUseProfile(e.target.checked); if (e.target.checked) setFile(null); }} className="accent-teal" /> Use my profile resume: <strong className="text-ink">{user.resumeName}</strong></label>
            )}
            <p className="mt-2 text-[11px] text-muted">{state.mode === "demo" ? "Demo mode stores the resume securely in the local database." : "Firebase Storage is used when a bucket is configured."} Only authorized recruiters can view it.</p>
          </div>
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setApplyOpen(false)}>Cancel</Button><Button type="submit" loading={busy}>Submit application <FileText className="h-4 w-4" /></Button></div>
        </form>
      </Modal>

      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Report this listing" description="Reports are reviewed privately by administrators.">
        <form onSubmit={submitReport} className="space-y-4">
          <Field label="Reason *" htmlFor="report-reason"><Select id="report-reason" value={report.reason} onChange={(e) => setReport({ ...report, reason: e.target.value })}>{REPORT_REASONS.map((reason) => <option key={reason}>{reason}</option>)}</Select></Field>
          <Field label="Describe your concern *" htmlFor="report-description"><Textarea id="report-description" value={report.description} onChange={(e) => setReport({ ...report, description: e.target.value })} placeholder="Add enough detail for the administrator to investigate..." required /></Field>
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setReportOpen(false)}>Cancel</Button><Button type="submit" variant="danger" loading={busy}>Submit report <Flag className="h-4 w-4" /></Button></div>
        </form>
      </Modal>
    </PublicShell>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRight, BadgeCheck, BellRing, Bookmark, BriefcaseBusiness, Building2,
  ChartNoAxesCombined, Check, ChevronRight, Clock3, Compass, Filter, GraduationCap,
  Layers3, MapPin, MessageSquare, Search, ShieldCheck, Sparkles, Target, Users,
} from "lucide-react";
import { Button, Badge, Avatar, Skeleton, Input } from "@/components/ui";
import { PublicShell } from "@/components/marketing";
import { useAppState } from "@/hooks/useAppState";
import { daysUntil, formatDate, stipendLabel } from "@/lib/utils";

const benefits = [
  { icon: Compass, title: "Discover relevant opportunities", text: "Search verified internships by skill, domain, location and work mode — without chasing scattered notices." },
  { icon: ShieldCheck, title: "Apply with confidence", text: "Review eligibility, deadlines and verification status before submitting a complete profile-based application." },
  { icon: ChartNoAxesCombined, title: "Track your career progress", text: "Follow every application from submitted to shortlisted, and keep upcoming deadlines in one place." },
];

const steps = [
  { number: "01", title: "Discover", text: "Browse internship listings.", icon: Search },
  { number: "02", title: "Refine", text: "Filter by skills and eligibility.", icon: Filter },
  { number: "03", title: "Evaluate", text: "Review details and verification.", icon: BadgeCheck },
  { number: "04", title: "Apply", text: "Submit your profile and resume.", icon: Layers3 },
  { number: "05", title: "Track", text: "Follow application progress.", icon: Target },
];

const features = [
  { icon: Search, title: "Smart internship search", text: "Combine keyword, domain, skills, stipend and deadline filters to find the right match." },
  { icon: BadgeCheck, title: "Verified listings", text: "Every published opportunity passes an administrator review and displays a clear verified badge." },
  { icon: Bookmark, title: "Saved opportunities", text: "Bookmark roles, compare details side by side and return when you are ready to apply." },
  { icon: BellRing, title: "Deadline reminders", text: "Date-aware in-app notifications highlight saved and applied roles closing soon." },
  { icon: ChartNoAxesCombined, title: "Application tracking", text: "A clean status timeline keeps students informed without exposing others' applications." },
  { icon: MessageSquare, title: "Student–recruiter communication", text: "Permission-bound conversations connect applicants and recruiters on the same opportunity." },
];

export default function Landing() {
  const router = useRouter();
  const { state, loading } = useAppState();
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("All locations");
  const topInternships = state.internships.filter((i) => i.approvalStatus === "approved" && daysUntil(i.deadline) >= 0).slice(0, 3);
  const search = (event: React.FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (location !== "All locations") params.set("location", location);
    router.push(`/internships${params.size ? `?${params.toString()}` : ""}`);
  };

  return (
    <PublicShell>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-70" />
        <div className="pointer-events-none absolute -right-32 top-0 h-[520px] w-[520px] rounded-full bg-teal/10 blur-[120px]" />
        <div className="cc-section relative grid gap-12 py-16 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:py-24">
          <div className="animate-fade-in">
            <div className="inline-flex items-center gap-2 rounded-full border border-mint/20 bg-teal/[0.08] px-3 py-1.5 text-xs font-semibold text-mint">
              <Sparkles className="h-3.5 w-3.5" /> RNSIT CSE × SDG 8 · Internship discovery platform
            </div>
            <h1 className="mt-6 max-w-2xl text-[clamp(2.6rem,6vw,5rem)] font-extrabold leading-[1.04] tracking-[-0.045em]">
              Your Next <span className="text-mint">Opportunity</span> Starts Here.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              Discover meaningful internships, connect with companies and take the next step towards your dream career.
            </p>
            <form onSubmit={search} className="mt-8 rounded-2xl border border-white/12 bg-navy2/80 p-2 shadow-[0_24px_60px_rgba(0,0,0,.25)] backdrop-blur">
              <div className="flex flex-col gap-2 sm:flex-row">
                <label className="flex flex-1 items-center gap-2 rounded-xl bg-navy/70 px-3">
                  <Search className="h-4 w-4 shrink-0 text-muted" />
                  <span className="sr-only">Search by role, company or skill</span>
                  <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Role, company or skill" className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-muted/70" />
                </label>
                <label className="flex items-center gap-2 rounded-xl bg-navy/70 px-3 sm:w-48">
                  <MapPin className="h-4 w-4 shrink-0 text-muted" />
                  <span className="sr-only">Location</span>
                  <select value={location} onChange={(e) => setLocation(e.target.value)} className="w-full bg-transparent py-3 text-sm outline-none">
                    <option>All locations</option><option>Bangalore</option><option>Remote</option><option>Hyderabad</option>
                  </select>
                </label>
                <Button type="submit" className="shrink-0">Explore Internships <ArrowRight className="h-4 w-4" /></Button>
              </div>
            </form>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link href="/auth/signup" className="cc-btn-amber">Create Free Account <ChevronRight className="h-4 w-4" /></Link>
              <a href="#how-it-works" className="cc-btn-ghost">How it works</a>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-7 gap-y-3 text-xs text-muted">
              <span className="flex items-center gap-2"><Check className="h-4 w-4 text-mint" /> Verified opportunities</span>
              <span className="flex items-center gap-2"><Check className="h-4 w-4 text-mint" /> Built for students</span>
              <span className="flex items-center gap-2"><Check className="h-4 w-4 text-mint" /> Application tracking</span>
            </div>
          </div>

          {/* Product preview */}
          <div className="relative animate-fade-in lg:pl-4">
            <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-teal/15 via-transparent to-amber/10 blur-2xl" />
            <div className="overflow-hidden rounded-[22px] border border-white/12 bg-navy2 shadow-[0_30px_80px_rgba(0,0,0,.42)]">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <div className="flex gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-rose-400/70" /><span className="h-2.5 w-2.5 rounded-full bg-amber/70" /><span className="h-2.5 w-2.5 rounded-full bg-mint/70" /></div>
                <span className="text-xs font-semibold text-muted">Opportunities overview</span>
              </div>
              <div className="grid grid-cols-3 gap-px border-b border-white/10 bg-white/10">
                {[{ label: "Open roles", value: state.internships.length || "—" }, { label: "Verified", value: state.internships.filter((i) => i.verificationStatus === "verified").length || "—" }, { label: "New this week", value: "4" }].map((item) => (
                  <div key={item.label} className="bg-navy2 px-4 py-4"><p className="text-[10px] uppercase tracking-wider text-muted">{item.label}</p><p className="mt-1 text-xl font-bold text-ink">{loading ? "…" : item.value}</p></div>
                ))}
              </div>
              <div className="space-y-3 p-4 sm:p-5">
                {loading ? [0, 1, 2].map((v) => <Skeleton key={v} className="h-24" />) : topInternships.map((item, index) => {
                  const company = state.companies.find((c) => c.id === item.companyId);
                  return (
                    <div key={item.id} className="rounded-xl border border-white/10 bg-card/60 p-3.5 transition hover:border-mint/25">
                      <div className="flex items-start gap-3">
                        <Avatar name={company?.companyName ?? "Company"} src={company?.logoURL} size="sm" tone={index === 1 ? "amber" : "teal"} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div><p className="truncate text-sm font-semibold text-ink">{item.title}</p><p className="mt-0.5 text-xs text-muted">{company?.companyName ?? "Verified company"}</p></div>
                            <Badge tone="teal"><BadgeCheck className="h-3 w-3" /> Verified</Badge>
                          </div>
                          <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-muted">
                            <span className="cc-chip"><MapPin className="h-3 w-3" /> {item.location.split(",")[0]}</span>
                            <span className="cc-chip">₹{item.stipend.toLocaleString("en-IN")}/mo</span>
                            <span className="cc-chip"><Clock3 className="h-3 w-3" /> {item.workMode}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {!loading && topInternships.length === 0 && <p className="py-8 text-center text-sm text-muted">No live opportunities yet.</p>}
              </div>
              <div className="flex items-center justify-between border-t border-white/10 bg-navy/50 px-5 py-3 text-xs text-muted">
                <span className="flex items-center gap-2"><BellRing className="h-3.5 w-3.5 text-amber" /> Deadline reminders included</span>
                <Link href="/internships" className="font-semibold text-mint hover:underline">View all <ArrowRight className="inline h-3 w-3" /></Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust / value */}
      <section className="cc-section py-16 lg:py-20">
        <div className="grid gap-5 md:grid-cols-3">
          {benefits.map((item, index) => (
            <div key={item.title} className="cc-card cc-card-hover p-6">
              <div className="grid h-11 w-11 place-items-center rounded-xl border border-mint/20 bg-teal/10 text-mint"><item.icon className="h-5 w-5" /></div>
              <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-mint/80">0{index + 1}</p>
              <h3 className="mt-2 text-lg font-bold">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-20 border-y border-white/10 bg-navy2/50 py-16 lg:py-20">
        <div className="cc-section">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-mint">How it works</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">From discovery to decision, in five clear steps.</h2>
          </div>
          <div className="relative mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="absolute left-0 right-0 top-8 hidden h-px bg-gradient-to-r from-teal/10 via-teal/50 to-teal/10 lg:block" />
            {steps.map((step) => (
              <div key={step.number} className="relative cc-card p-5">
                <div className="relative z-10 mb-5 grid h-12 w-12 place-items-center rounded-xl border border-teal/30 bg-navy2 text-mint"><step.icon className="h-5 w-5" /></div>
                <p className="text-xs font-bold tracking-widest text-amber">{step.number}</p>
                <h3 className="mt-2 font-bold">{step.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-muted">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="cc-section py-16 lg:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-mint">Platform features</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Everything a student needs to move forward.</h2>
          </div>
          <Link href="/internships" className="cc-btn-ghost w-fit">Browse opportunities <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div key={feature.title} className="cc-card cc-card-hover group p-6">
              <feature.icon className="h-5 w-5 text-mint" />
              <h3 className="mt-5 text-base font-bold">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{feature.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* About / SDG */}
      <section id="about" className="scroll-mt-20 border-t border-white/10 bg-navy2/60 py-16 lg:py-20">
        <div className="cc-section grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-mint">About CampusConnect</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">One place for opportunity, verification and growth.</h2>
            <div className="mt-6 space-y-4 text-sm leading-relaxed text-muted">
              <p>CampusConnect was designed for the Department of Computer Science and Engineering at RNS Institute of Technology, Bangalore. Internship information is often scattered across messages, noticeboards and external sites — making it difficult to evaluate eligibility, trust a listing or remember a deadline.</p>
              <p>Our platform centralizes discovery, transparent rule-based recommendations, verified company listings, applications, deadline awareness and student–recruiter communication in a single role-based workspace.</p>
              <p>The project contributes to <strong className="text-ink">Sustainable Development Goal 8: Decent Work and Economic Growth</strong> by widening access to meaningful early work experience and helping students make informed, equitable career decisions.</p>
            </div>
            <Link href="/about" className="cc-btn-ghost mt-7">Learn more about the project <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="cc-card relative overflow-hidden p-8">
            <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-teal/15 blur-3xl" />
            <div className="relative grid place-items-center rounded-2xl border border-teal/25 bg-teal/[0.07] py-10 text-center">
              <div className="grid h-16 w-16 place-items-center rounded-2xl bg-teal/20 text-mint"><Users className="h-8 w-8" /></div>
              <p className="mt-5 text-5xl font-extrabold tracking-tight text-ink">SDG <span className="text-mint">8</span></p>
              <p className="mt-2 text-sm font-semibold text-amber">Decent Work and Economic Growth</p>
            </div>
            <div className="mt-6 grid grid-cols-3 gap-3 text-center">
              {[{ icon: GraduationCap, label: "Students" }, { icon: Building2, label: "Companies" }, { icon: BadgeCheck, label: "Verification" }].map((item) => (
                <div key={item.label} className="rounded-xl border border-white/10 bg-navy/40 p-4"><item.icon className="mx-auto h-4 w-4 text-mint" /><p className="mt-2 text-xs text-muted">{item.label}</p></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="cc-section py-16">
        <div className="relative overflow-hidden rounded-3xl border border-teal/20 bg-gradient-to-br from-[#123d4e] to-[#0d2a3c] px-6 py-12 text-center sm:px-12">
          <div className="bg-grid pointer-events-none absolute inset-0 opacity-50" />
          <div className="relative">
            <BriefcaseBusiness className="mx-auto h-8 w-8 text-mint" />
            <h2 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">Ready to find your next internship?</h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-muted">Create a student profile, save the roles that interest you and apply with confidence in minutes.</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/auth/signup" className="cc-btn-amber">Create Free Account <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/internships" className="cc-btn-ghost">Explore Internships</Link>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

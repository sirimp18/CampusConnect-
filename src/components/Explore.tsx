"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight, BadgeCheck, Bookmark, Building2, CalendarClock, Clock3, Filter,
  MapPin, Search, SlidersHorizontal, Wallet, X,
} from "lucide-react";
import { Avatar, Badge, Button, EmptyState, Input, Select, Skeleton, useToast } from "@/components/ui";
import { CATEGORIES, SKILLS, daysUntil, formatDate, isExpired, stipendLabel } from "@/lib/utils";
import type { AppState } from "@/lib/types";

export type ActFn = (type: string, payload?: Record<string, unknown>) => Promise<boolean>;

type Filters = {
  q: string; category: string; skill: string; location: string; workMode: string;
  paid: string; minStipend: string; duration: string; eligibility: string; deadline: string; sort: string;
};

const defaults: Filters = {
  q: "", category: "", skill: "", location: "", workMode: "", paid: "",
  minStipend: "", duration: "", eligibility: "", deadline: "", sort: "latest",
};

export default function Explore({ state, act, loading, embedded = false }: {
  state: AppState; act: ActFn; loading: boolean; embedded?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const [filters, setFilters] = useState<Filters>(defaults);
  const [visible, setVisible] = useState(6);
  const [showFilters, setShowFilters] = useState(false);
  const user = state.user;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setFilters((current) => ({
      ...current,
      q: params.get("q") ?? "",
      location: params.get("location") ?? "",
      category: params.get("category") ?? "",
    }));
  }, []);

  const set = (key: keyof Filters, value: string) => { setFilters((current) => ({ ...current, [key]: value })); setVisible(6); };
  const clear = () => { setFilters(defaults); setVisible(6); };
  const locations = useMemo(() => Array.from(new Set(state.internships.map((i) => i.location))).sort(), [state.internships]);
  const durations = useMemo(() => Array.from(new Set(state.internships.map((i) => i.duration))).sort(), [state.internships]);
  const savedIds = new Set(state.saved.map((s) => s.internshipId));

  const results = useMemo(() => {
    const query = filters.q.toLowerCase().trim();
    let items = state.internships.filter((item) => {
      if (item.approvalStatus !== "approved") return false;
      const company = state.companies.find((c) => c.id === item.companyId)?.companyName ?? "";
      if (query && ![item.title, company, item.category, item.description, ...item.skills].join(" ").toLowerCase().includes(query)) return false;
      if (filters.category && item.category !== filters.category) return false;
      if (filters.skill && !item.skills.some((s) => s.toLowerCase().includes(filters.skill.toLowerCase()))) return false;
      if (filters.location && !item.location.toLowerCase().includes(filters.location.toLowerCase())) return false;
      if (filters.workMode && item.workMode !== filters.workMode) return false;
      if (filters.paid === "paid" && item.stipend <= 0) return false;
      if (filters.paid === "unpaid" && item.stipend > 0) return false;
      if (filters.minStipend && item.stipend < Number(filters.minStipend)) return false;
      if (filters.duration && item.duration !== filters.duration) return false;
      if (filters.eligibility && !`${item.eligibility} ${item.degree} ${item.year}`.toLowerCase().includes(filters.eligibility.toLowerCase())) return false;
      if (filters.deadline) {
        const days = daysUntil(item.deadline);
        if (days < 0 || days > Number(filters.deadline)) return false;
      }
      return true;
    });
    items = [...items].sort((a, b) => {
      if (filters.sort === "deadline") return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      if (filters.sort === "stipend") return b.stipend - a.stipend;
      return String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""));
    });
    return items;
  }, [filters, state.internships, state.companies]);

  const activeChips = Object.entries(filters).filter(([key, value]) => value && key !== "sort").map(([key, value]) => ({ key: key as keyof Filters, label: `${key}: ${value}` }));

  async function toggleSave(internshipId: string) {
    if (!user) { router.push(`/auth/login?next=${encodeURIComponent(`${pathname}${window.location.search}`)}`); return; }
    if (user.role !== "student") { toast("Only student accounts can save internships.", "error"); return; }
    await act("saved.toggle", { internshipId });
  }

  const filterPanel = (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><h3 className="text-sm font-bold">Filters</h3><button onClick={clear} className="text-xs font-semibold text-mint hover:underline">Clear all</button></div>
      <div><label className="cc-label" htmlFor="filter-domain">Domain / category</label><Select id="filter-domain" value={filters.category} onChange={(e) => set("category", e.target.value)}><option value="">All domains</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select></div>
      <div><label className="cc-label" htmlFor="filter-skill">Required skill</label><Select id="filter-skill" value={filters.skill} onChange={(e) => set("skill", e.target.value)}><option value="">Any skill</option>{SKILLS.map((s) => <option key={s}>{s}</option>)}</Select></div>
      <div><label className="cc-label" htmlFor="filter-location">Location</label><Select id="filter-location" value={filters.location} onChange={(e) => set("location", e.target.value)}><option value="">All locations</option>{locations.map((l) => <option key={l}>{l}</option>)}</Select></div>
      <div><label className="cc-label" htmlFor="filter-mode">Work mode</label><Select id="filter-mode" value={filters.workMode} onChange={(e) => set("workMode", e.target.value)}><option value="">Any mode</option><option>Remote</option><option>Hybrid</option><option>On-site</option></Select></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="cc-label" htmlFor="filter-paid">Compensation</label><Select id="filter-paid" value={filters.paid} onChange={(e) => set("paid", e.target.value)}><option value="">Any</option><option value="paid">Paid</option><option value="unpaid">Unpaid</option></Select></div>
        <div><label className="cc-label" htmlFor="filter-stipend">Min stipend</label><Select id="filter-stipend" value={filters.minStipend} onChange={(e) => set("minStipend", e.target.value)}><option value="">Any</option><option value="10000">₹10k+</option><option value="20000">₹20k+</option><option value="30000">₹30k+</option></Select></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="cc-label" htmlFor="filter-duration">Duration</label><Select id="filter-duration" value={filters.duration} onChange={(e) => set("duration", e.target.value)}><option value="">Any</option>{durations.map((d) => <option key={d}>{d}</option>)}</Select></div>
        <div><label className="cc-label" htmlFor="filter-deadline">Deadline</label><Select id="filter-deadline" value={filters.deadline} onChange={(e) => set("deadline", e.target.value)}><option value="">Any</option><option value="7">Within 7 days</option><option value="14">Within 14 days</option><option value="30">Within 30 days</option></Select></div>
      </div>
      <div><label className="cc-label" htmlFor="filter-eligibility">Eligibility keyword</label><Input id="filter-eligibility" value={filters.eligibility} onChange={(e) => set("eligibility", e.target.value)} placeholder="e.g. B.E., 3rd Year" /></div>
    </div>
  );

  return (
    <div className={embedded ? "" : "cc-section py-10"}>
      {!embedded && (
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-mint">Internship discovery</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Find an opportunity that fits you.</h1>
          <p className="mt-3 max-w-2xl text-sm text-muted">Search verified internships, combine filters and save the roles worth revisiting.</p>
        </div>
      )}
      <div className="cc-card mb-5 flex flex-col gap-3 p-3 sm:flex-row">
        <label className="flex flex-1 items-center gap-2 rounded-xl bg-navy/60 px-3"><Search className="h-4 w-4 text-muted" /><span className="sr-only">Search internships</span><input value={filters.q} onChange={(e) => set("q", e.target.value)} placeholder="Search by role, company or skill..." className="w-full bg-transparent py-2.5 text-sm outline-none placeholder:text-muted/70" /></label>
        <div className="flex gap-2">
          <Select value={filters.sort} onChange={(e) => set("sort", e.target.value)} aria-label="Sort internships" className="sm:w-48"><option value="latest">Latest opportunities</option><option value="deadline">Deadline approaching</option><option value="stipend">Highest stipend</option></Select>
          <Button variant="ghost" onClick={() => setShowFilters(!showFilters)} className="lg:hidden" aria-label="Toggle filters"><SlidersHorizontal className="h-4 w-4" /></Button>
        </div>
      </div>

      {activeChips.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-muted">Active filters:</span>
          {activeChips.map((chip) => (
            <button key={chip.key} onClick={() => set(chip.key, "")} className="cc-chip transition hover:border-mint/40 hover:text-ink">{chip.label} <X className="h-3 w-3" /></button>
          ))}
          <button onClick={clear} className="text-xs font-semibold text-mint hover:underline">Clear all</button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className={`cc-card h-fit p-5 ${showFilters ? "block" : "hidden lg:block"}`}>{filterPanel}</aside>
        <div>
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-sm text-muted"><span className="font-semibold text-ink">{results.length}</span> opportunity{results.length === 1 ? "" : "ies"} found</p>
            <span className="hidden items-center gap-1.5 text-xs text-muted sm:flex"><BadgeCheck className="h-3.5 w-3.5 text-mint" /> Admin-reviewed listings only</span>
          </div>
          {loading ? (
            <div className="grid gap-4 md:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-64" />)}</div>
          ) : results.length === 0 ? (
            <EmptyState icon={<Filter className="h-6 w-6" />} title="No internships match these filters" description="Try broadening your search, removing a skill filter or clearing all filters to see every verified opportunity." action={<Button variant="ghost" onClick={clear}>Clear all filters</Button>} />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {results.slice(0, visible).map((item) => {
                const company = state.companies.find((c) => c.id === item.companyId);
                const expired = isExpired(item.deadline);
                const days = daysUntil(item.deadline);
                return (
                  <article key={item.id} className="cc-card cc-card-hover flex flex-col p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <Avatar name={company?.companyName ?? "Company"} src={company?.logoURL} />
                        <div className="min-w-0">
                          <h2 className="truncate text-base font-bold leading-snug">{item.title}</h2>
                          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted"><Building2 className="h-3 w-3" /> {company?.companyName ?? "Company"}</p>
                        </div>
                      </div>
                      <button onClick={() => void toggleSave(item.id)} aria-label={savedIds.has(item.id) ? "Unsave internship" : "Save internship"} title={savedIds.has(item.id) ? "Unsave internship" : "Save internship"} className={`rounded-lg border p-2 transition ${savedIds.has(item.id) ? "border-mint/40 bg-teal/15 text-mint" : "border-white/10 text-muted hover:border-mint/30 hover:text-mint"}`}>
                        <Bookmark className={`h-4 w-4 ${savedIds.has(item.id) ? "fill-current" : ""}`} />
                      </button>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {item.verificationStatus === "verified" ? <Badge tone="teal"><BadgeCheck className="h-3 w-3" /> Verified</Badge> : <Badge tone="amber">Review</Badge>}
                      {item.demo && <Badge tone="blue">Demo data</Badge>}
                      {expired ? <Badge tone="red">Expired</Badge> : days <= 7 && <Badge tone="amber">Closing soon</Badge>}
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-muted">
                      <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-teal" /> {item.location}</span>
                      <span className="flex items-center gap-1.5"><Wallet className="h-3.5 w-3.5 text-teal" /> {stipendLabel(item.stipend)}</span>
                      <span className="flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5 text-teal" /> {item.duration} · {item.workMode}</span>
                      <span className="flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5 text-teal" /> {formatDate(item.deadline)}</span>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-1.5">{item.skills.slice(0, 4).map((skill) => <span key={skill} className="cc-chip !px-2 !py-0.5 !text-[10px]">{skill}</span>)}{item.skills.length > 4 && <span className="cc-chip !px-2 !py-0.5 !text-[10px]">+{item.skills.length - 4}</span>}</div>
                    <div className="mt-auto pt-5"><Link href={`/internships/${item.id}`} className="cc-btn w-full">View Details <ArrowRight className="h-4 w-4" /></Link></div>
                  </article>
                );
              })}
            </div>
          )}
          {visible < results.length && (
            <div className="mt-7 text-center"><Button variant="ghost" onClick={() => setVisible((v) => v + 6)}>Load more opportunities <ArrowRight className="h-4 w-4" /></Button></div>
          )}
        </div>
      </div>
    </div>
  );
}

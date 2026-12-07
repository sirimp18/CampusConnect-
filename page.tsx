"use client";

import Link from "next/link";
import { ArrowRight, BadgeCheck, Building2, GraduationCap, ShieldCheck, Target, Users } from "lucide-react";
import { PublicShell } from "@/components/marketing";
import { Button } from "@/components/ui";

export default function AboutPage() {
  return (
    <PublicShell>
      <section className="relative overflow-hidden border-b border-white/10 bg-grid py-16 sm:py-20">
        <div className="cc-section relative">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-mint">About CampusConnect</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">A trusted bridge between student potential and real opportunity.</h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted">CampusConnect is an internship discovery and application platform built for the Department of Computer Science and Engineering at RNS Institute of Technology, Bangalore.</p>
          <Link href="/internships" className="cc-btn mt-8">Explore internships <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>
      <section className="cc-section grid gap-6 py-14 lg:grid-cols-3">
        {[
          { icon: Target, title: "The problem", text: "Opportunity information is scattered across messages, classroom announcements and unrelated job boards. Students struggle to compare eligibility, trust a listing or keep track of deadlines." },
          { icon: BadgeCheck, title: "Our approach", text: "A single role-based workspace combines smart filtering, administrator-verified listings, profile-based applications, saved roles, reminders, reports and recruiter conversations." },
          { icon: Users, title: "Who it serves", text: "Students get clarity and access. Providers get a structured applicant workflow. Administrators get the review and reporting tools needed to keep the ecosystem trustworthy." },
        ].map((item) => (
          <div key={item.title} className="cc-card p-6"><item.icon className="h-5 w-5 text-mint" /><h2 className="mt-5 text-lg font-bold">{item.title}</h2><p className="mt-3 text-sm leading-relaxed text-muted">{item.text}</p></div>
        ))}
      </section>
      <section className="border-y border-white/10 bg-navy2/50 py-14">
        <div className="cc-section grid gap-10 lg:grid-cols-[1fr_360px] lg:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-amber">SDG 8</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight">Decent Work and Economic Growth</h2>
            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-muted">Access to decent, productive work begins with fair access to early career experience. CampusConnect reduces information asymmetry, surfaces verified opportunities and lets students evaluate internships transparently — regardless of who they already know.</p>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted">By centralizing discovery and application tracking, the platform supports productive employment, youth engagement and equitable entry into the technology workforce.</p>
            <div className="mt-7 flex flex-wrap gap-3"><span className="cc-chip"><GraduationCap className="h-3.5 w-3.5" /> Student access</span><span className="cc-chip"><Building2 className="h-3.5 w-3.5" /> Company participation</span><span className="cc-chip"><ShieldCheck className="h-3.5 w-3.5" /> Administrator verification</span></div>
          </div>
          <div className="cc-card p-8 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-teal/15 text-mint"><ShieldCheck className="h-8 w-8" /></div>
            <p className="mt-5 text-5xl font-extrabold">SDG <span className="text-mint">8</span></p>
            <p className="mt-3 text-sm text-muted">Sustainable Development Goal</p>
            <Link href="/contact" className="cc-btn-ghost mt-7 w-full">Partner with us</Link>
          </div>
        </div>
      </section>
      <section className="cc-section py-14 text-center">
        <h2 className="text-2xl font-bold">Built with a transparent demo mode</h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-muted">When Firebase credentials are not configured, CampusConnect runs on a local persistent demo database with clearly labelled sample records. No feature pretends that cloud auth or email delivery is active.</p>
        <Link href="/auth/signup" className="cc-btn mt-7">Create an account <ArrowRight className="h-4 w-4" /></Link>
      </section>
    </PublicShell>
  );
}

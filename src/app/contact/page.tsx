"use client";

import { Clock3, Mail, MapPin, MessageSquare } from "lucide-react";
import { ContactForm, PublicShell } from "@/components/marketing";

export default function ContactPage() {
  return (
    <PublicShell>
      <section className="bg-grid py-14 sm:py-20">
        <div className="cc-section grid gap-10 lg:grid-cols-[.8fr_1.2fr] lg:items-start">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-mint">Contact</p>
            <h1 className="mt-3 text-4xl font-extrabold tracking-tight">We would love to hear from you.</h1>
            <p className="mt-5 text-sm leading-relaxed text-muted">Questions about internships, company verification or the CampusConnect platform? Send us a message using the form.</p>
            <div className="mt-8 space-y-4">
              {[
                { icon: MapPin, label: "Department of Computer Science and Engineering", value: "RNS Institute of Technology, Bangalore" },
                { icon: Mail, label: "Email", value: "placements@rnsit.example" },
                { icon: Clock3, label: "Response window", value: "Monday–Friday · 9:00–17:00 IST" },
                { icon: MessageSquare, label: "In-platform", value: "Students and recruiters can message after an application" },
              ].map((item) => (
                <div key={item.label} className="cc-card flex items-start gap-3 p-4"><item.icon className="mt-0.5 h-4 w-4 text-mint" /><div><p className="text-xs font-semibold text-muted">{item.label}</p><p className="mt-1 text-sm">{item.value}</p></div></div>
              ))}
            </div>
          </div>
          <div><ContactForm /></div>
        </div>
      </section>
    </PublicShell>
  );
}

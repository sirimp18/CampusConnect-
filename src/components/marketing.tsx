"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  ArrowRight, BadgeCheck, BriefcaseBusiness, ChevronRight, GraduationCap, Mail,
  MapPin, Menu, Phone, Send, ShieldCheck, Sparkles, X,
} from "lucide-react";
import { Button, Field, Input, Logo, Textarea, useToast } from "@/components/ui";
import { useAppState } from "@/hooks/useAppState";

const links = [
  { href: "/", label: "Home" },
  { href: "/internships", label: "Explore Internships" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { state } = useAppState();
  return (
    <>
      {state.mode === "demo" && (
        <div className="border-b border-amber/20 bg-amber/[0.08] px-4 py-2 text-center text-xs text-amber">
          <strong className="font-semibold">Demo mode:</strong> sample data is stored locally and Firebase cloud services are not active.
        </div>
      )}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-navy/90 backdrop-blur-xl">
        <div className="cc-section flex h-16 items-center justify-between gap-4">
          <Link href="/" aria-label="CampusConnect home"><Logo /></Link>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className={`rounded-lg px-3 py-2 text-sm font-medium transition ${pathname === link.href ? "bg-white/[0.07] text-mint" : "text-muted hover:bg-white/[0.05] hover:text-ink"}`}>{link.label}</Link>
            ))}
          </nav>
          <div className="hidden items-center gap-2 md:flex">
            {state.user ? (
              <Link href="/dashboard" className="cc-btn">Open Dashboard <ArrowRight className="h-4 w-4" /></Link>
            ) : (
              <>
                <Link href="/auth/login" className="rounded-lg px-3 py-2 text-sm font-semibold text-muted transition hover:text-ink">Login</Link>
                <Link href="/auth/signup" className="cc-btn">Get Started <ArrowRight className="h-4 w-4" /></Link>
              </>
            )}
          </div>
          <button className="rounded-lg border border-white/10 p-2 text-ink lg:hidden" onClick={() => setOpen(!open)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {open && (
          <div className="animate-fade-in border-t border-white/10 bg-navy2 px-5 py-4 lg:hidden">
            <nav className="flex flex-col gap-1">
              {links.map((link) => <Link key={link.href} href={link.href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 text-sm text-muted hover:bg-white/5 hover:text-ink">{link.label}</Link>)}
            </nav>
            <div className="mt-4 flex gap-2">
              <Link href="/auth/login" onClick={() => setOpen(false)} className="cc-btn-ghost flex-1">Login</Link>
              <Link href="/auth/signup" onClick={() => setOpen(false)} className="cc-btn flex-1">Get Started</Link>
            </div>
          </div>
        )}
      </header>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#08192a]">
      <div className="cc-section grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">Discover opportunities. Build your career. A centralized internship platform for the CSE community at RNSIT, Bangalore.</p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-teal/25 bg-teal/10 px-3 py-1.5 text-xs font-semibold text-mint"><ShieldCheck className="h-3.5 w-3.5" /> Supporting SDG 8</div>
        </div>
        <div>
          <h3 className="text-sm font-bold text-ink">Platform</h3>
          <ul className="mt-4 space-y-3 text-sm text-muted">
            {links.map((link) => <li key={link.href}><Link href={link.href} className="transition hover:text-mint">{link.label}</Link></li>)}
            <li><Link href="/auth/signup" className="transition hover:text-mint">Create Account</Link></li>
            <li><Link href="/auth/login" className="transition hover:text-mint">Sign In</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-bold text-ink">Contact</h3>
          <ul className="mt-4 space-y-3 text-sm text-muted">
            <li className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 text-teal" /> Dept. of CSE, RNSIT, Bangalore, Karnataka</li>
            <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-teal" /> placements@rnsit.example</li>
            <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-teal" /> +91 80 0000 0000</li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-bold text-ink">Our commitment</h3>
          <p className="mt-4 text-sm leading-relaxed text-muted">CampusConnect advances <span className="font-semibold text-mint">SDG 8 – Decent Work and Economic Growth</span> by improving access to verified internships and transparent early-career opportunities.</p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="cc-section flex flex-col gap-2 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} CampusConnect. Built for the RNSIT CSE community.</span>
          <span>Discover opportunities. Build your career.</span>
        </div>
      </div>
    </footer>
  );
}

export function ContactForm() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const update = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [key]: event.target.value });
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!form.name || !form.email || !form.message) { toast("Please complete the required fields.", "error"); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/action", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "contact.create", payload: form }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to send message.");
      toast(data.message || "Message saved.", "success");
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch (error) { toast(error instanceof Error ? error.message : "Unable to send message.", "error"); }
    finally { setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="cc-card grid gap-4 p-6 sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name *" htmlFor="contact-name"><Input id="contact-name" value={form.name} onChange={update("name")} placeholder="Your name" required /></Field>
        <Field label="Email address *" htmlFor="contact-email"><Input id="contact-email" type="email" value={form.email} onChange={update("email")} placeholder="you@example.com" required /></Field>
      </div>
      <Field label="Subject" htmlFor="contact-subject"><Input id="contact-subject" value={form.subject} onChange={update("subject")} placeholder="How can we help?" /></Field>
      <Field label="Message *" htmlFor="contact-message"><Textarea id="contact-message" value={form.message} onChange={update("message")} placeholder="Tell us more..." required className="min-h-[140px]" /></Field>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">Your message is saved to the platform contact inbox.</p>
        <Button type="submit" loading={busy}>Send message <Send className="h-4 w-4" /></Button>
      </div>
    </form>
  );
}

export function PublicShell({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-navy"><SiteHeader /><main>{children}</main><SiteFooter /></div>;
}

export function TrustIcon({ icon, index }: { icon: ReactNode; index: number }) {
  return <div key={index} className="grid h-11 w-11 place-items-center rounded-xl border border-mint/20 bg-teal/10 text-mint">{icon}</div>;
}

export const featureIcons = [Sparkles, BadgeCheck, BriefcaseBusiness, GraduationCap, ChevronRight, Mail];

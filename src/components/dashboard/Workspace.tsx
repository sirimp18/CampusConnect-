"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3, Bell, BellRing, Bookmark, BriefcaseBusiness, Building2, ChevronRight,
  ClipboardCheck, Compass, FileText, Flag, GraduationCap, LayoutDashboard, LogOut,
  Menu, MessageSquare, Plus, Settings, ShieldCheck, SlidersHorizontal, UserRound, Users, X,
} from "lucide-react";
import { Avatar, Badge, Button, Skeleton, useToast } from "@/components/ui";
import { useAppState } from "@/hooks/useAppState";
import { apiPost } from "@/hooks/useAppState";
import Explore from "@/components/Explore";
import { MessagesSection, NotificationsSection, SettingsSection, type DashboardProps } from "./shared";
import { StudentApplications, StudentOverview, StudentProfile, StudentSaved } from "./Student";
import { CompanyApplications, CompanyListings, CompanyOverview, CompanyProfile, PostInternship } from "./Company";
import {
  AdminAnalytics, AdminApplications, AdminApprovals, AdminCompanies, AdminInternships,
  AdminOverview, AdminReports, AdminUsers,
} from "./Admin";
import type { Role } from "@/lib/types";

type NavItem = { id: string; label: string; icon: typeof LayoutDashboard };

const navByRole: Record<Role, NavItem[]> = {
  student: [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "explore", label: "Explore Internships", icon: Compass },
    { id: "saved", label: "Saved Internships", icon: Bookmark },
    { id: "applications", label: "My Applications", icon: FileText },
    { id: "messages", label: "Messages", icon: MessageSquare },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "profile", label: "My Profile", icon: UserRound },
    { id: "settings", label: "Settings", icon: Settings },
  ],
  company: [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "profile", label: "Company Profile", icon: Building2 },
    { id: "post", label: "Post Internship", icon: Plus },
    { id: "listings", label: "Manage Listings", icon: BriefcaseBusiness },
    { id: "applications", label: "Applications", icon: FileText },
    { id: "messages", label: "Messages", icon: MessageSquare },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "settings", label: "Settings", icon: Settings },
  ],
  admin: [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "users", label: "Users", icon: Users },
    { id: "students", label: "Students", icon: GraduationCap },
    { id: "companies", label: "Companies", icon: Building2 },
    { id: "internships", label: "Internship Listings", icon: BriefcaseBusiness },
    { id: "approvals", label: "Pending Approvals", icon: ClipboardCheck },
    { id: "applications", label: "Applications", icon: FileText },
    { id: "reports", label: "Reports", icon: Flag },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "settings", label: "Settings", icon: Settings },
  ],
};

export default function Workspace() {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const { state, loading, busy, refresh, act } = useAppState();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const user = state.user;
  const segments = pathname.split("/").filter(Boolean);
  const requested = segments[1] ?? "overview";
  const nav = user ? navByRole[user.role] : [];
  const section = nav.some((item) => item.id === requested) ? requested : "overview";
  const active = nav.find((item) => item.id === section);
  const unread = state.notifications.filter((n) => !n.read && !n.dismissed).length;

  useEffect(() => {
    if (!loading && !user) router.push(`/auth/login?next=${encodeURIComponent(pathname)}`);
  }, [loading, user, router, pathname]);

  const navigate = (target: string) => {
    setDrawerOpen(false);
    router.push(target === "overview" ? "/dashboard" : `/dashboard/${target}`);
  };

  const logout = async () => {
    await apiPost("/api/auth/logout", {});
    toast("Signed out successfully.", "success");
    router.push("/");
    router.refresh();
  };

  if (loading || !user) {
    return <div className="min-h-screen bg-navy p-5 lg:p-8"><Skeleton className="h-16" /><div className="mt-6 grid gap-5 lg:grid-cols-[250px_1fr]"><Skeleton className="h-[600px]" /><div className="space-y-4"><Skeleton className="h-32" /><Skeleton className="h-64" /></div></div></div>;
  }

  const props: DashboardProps = { state, act, busy, refresh, navigate };

  const content = (() => {
    if (user.role === "student") {
      switch (section) {
        case "explore": return <Explore state={state} act={act} loading={loading} embedded />;
        case "saved": return <StudentSaved {...props} />;
        case "applications": return <StudentApplications {...props} />;
        case "messages": return <MessagesSection {...props} />;
        case "notifications": return <NotificationsSection {...props} />;
        case "profile": return <StudentProfile {...props} />;
        case "settings": return <SettingsSection {...props} />;
        default: return <StudentOverview {...props} />;
      }
    }
    if (user.role === "company") {
      switch (section) {
        case "profile": return <CompanyProfile {...props} />;
        case "post": return <PostInternship {...props} />;
        case "listings": return <CompanyListings {...props} />;
        case "applications": return <CompanyApplications {...props} />;
        case "messages": return <MessagesSection {...props} />;
        case "notifications": return <NotificationsSection {...props} />;
        case "settings": return <SettingsSection {...props} />;
        default: return <CompanyOverview {...props} />;
      }
    }
    switch (section) {
      case "users": return <AdminUsers {...props} />;
      case "students": return <AdminUsers {...props} filter="student" />;
      case "companies": return <AdminCompanies {...props} />;
      case "internships": return <AdminInternships {...props} />;
      case "approvals": return <AdminApprovals {...props} />;
      case "applications": return <AdminApplications {...props} />;
      case "reports": return <AdminReports {...props} />;
      case "analytics": return <AdminAnalytics {...props} />;
      case "settings": return <SettingsSection {...props} />;
      default: return <AdminOverview {...props} />;
    }
  })();

  const navList = (compact = false) => (
    <nav className="space-y-1" aria-label="Dashboard navigation">
      {nav.map((item) => (
        <button key={item.id} onClick={() => navigate(item.id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${section === item.id ? "bg-teal/15 text-mint ring-1 ring-teal/25" : "text-muted hover:bg-white/[0.05] hover:text-ink"}`}>
          <item.icon className="h-4 w-4 shrink-0" /><span className={compact ? "truncate" : ""}>{item.label}</span>
          {item.id === "notifications" && unread > 0 && <span className="ml-auto rounded-full bg-amber px-1.5 py-0.5 text-[10px] font-bold text-navy">{unread}</span>}
        </button>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-navy">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[250px] flex-col border-r border-white/10 bg-[#081b2d] lg:flex">
        <div className="flex h-16 items-center border-b border-white/10 px-5"><Link href="/" className="inline-flex items-center gap-2.5"><span className="grid h-9 w-9 place-items-center rounded-xl bg-teal text-white"><GraduationCap className="h-5 w-5" /></span><span className="font-extrabold tracking-tight">Campus<span className="text-mint">Connect</span></span></Link></div>
        <div className="flex-1 overflow-y-auto px-3 py-5">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-muted/70">{user.role} workspace</p>
          {navList()}
        </div>
        <div className="border-t border-white/10 p-3">
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-white/[0.035] p-3"><Avatar name={user.name} size="sm" /><div className="min-w-0"><p className="truncate text-xs font-semibold">{user.name}</p><p className="truncate text-[10px] text-muted">{user.email}</p></div></div>
          <button onClick={() => void logout()} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted transition hover:bg-rose-500/10 hover:text-rose-300"><LogOut className="h-4 w-4" /> Logout</button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && <div className="fixed inset-0 z-50 bg-navy/80 backdrop-blur-sm lg:hidden" onMouseDown={(e) => { if (e.target === e.currentTarget) setDrawerOpen(false); }}><div className="animate-fade-in flex h-full w-[280px] flex-col border-r border-white/10 bg-[#081b2d]"><div className="flex h-16 items-center justify-between border-b border-white/10 px-4"><span className="font-bold">CampusConnect</span><button onClick={() => setDrawerOpen(false)} aria-label="Close navigation"><X className="h-5 w-5" /></button></div><div className="flex-1 overflow-y-auto p-3">{navList()}<div className="mt-4 border-t border-white/10 pt-4"><button onClick={() => void logout()} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted hover:bg-rose-500/10 hover:text-rose-300"><LogOut className="h-4 w-4" /> Logout</button></div></div></div></div>}

      <div className="lg:pl-[250px]">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-white/10 bg-navy/90 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3"><button onClick={() => setDrawerOpen(true)} className="rounded-lg border border-white/10 p-2 lg:hidden" aria-label="Open navigation"><Menu className="h-5 w-5" /></button><div><p className="text-sm font-bold">{active?.label ?? "Overview"}</p><p className="hidden text-[11px] text-muted sm:block">CampusConnect · {user.role === "admin" ? "Administration" : user.role === "company" ? "Recruiter workspace" : "Student workspace"}</p></div></div>
          <div className="flex items-center gap-2">
            <Badge tone={state.mode === "demo" ? "amber" : "teal"} className="hidden sm:inline-flex">{state.mode === "demo" ? "Demo mode" : "Firebase"}<ShieldCheck className="h-3 w-3" /></Badge>
            <button onClick={() => navigate("notifications")} className="relative rounded-lg border border-white/10 p-2 text-muted transition hover:text-mint" aria-label="Open notifications"><Bell className="h-4 w-4" />{unread > 0 && <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-amber px-1 text-[9px] font-bold text-navy">{unread}</span>}</button>
            <button onClick={() => navigate(user.role === "company" ? "profile" : "profile")} className="hidden items-center gap-2 rounded-lg border border-white/10 py-1 pl-1 pr-3 sm:flex" aria-label="Open profile"><Avatar name={user.name} size="sm" /><span className="text-xs font-semibold">{user.name.split(" ")[0]}</span><ChevronRight className="h-3 w-3 text-muted" /></button>
            <button onClick={() => void logout()} className="rounded-lg border border-white/10 p-2 text-muted transition hover:text-rose-300 lg:hidden" aria-label="Logout"><LogOut className="h-4 w-4" /></button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-10">{content}</main>
      </div>

      {/* Mobile bottom navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-white/10 bg-[#081b2d]/95 backdrop-blur lg:hidden" aria-label="Quick navigation">
        {nav.slice(0, 5).map((item) => <button key={item.id} onClick={() => navigate(item.id)} className={`flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium ${section === item.id ? "text-mint" : "text-muted"}`}><item.icon className="h-4 w-4" /><span className="truncate px-1">{item.label.split(" ")[0]}</span></button>)}
      </nav>
    </div>
  );
}

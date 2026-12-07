"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  GraduationCap,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { Button, Field, Input, Select, Textarea, useToast } from "@/components/ui";
import { PublicShell } from "@/components/marketing";
import { firebaseAuth, firebaseClientEnabled } from "@/lib/firebase";
import { apiPost } from "@/hooks/useAppState";

type Mode = "login" | "signup" | "forgot" | "reset";

type Config = {
  mode: "demo" | "firebase";
  firebaseEnabled: boolean;
  demoAccounts: { role: string; label: string; email: string; password: string }[];
};

const titles: Record<Mode, { title: string; subtitle: string }> = {
  login: {
    title: "Welcome back",
    subtitle: "Sign in to continue to your CampusConnect workspace.",
  },
  signup: {
    title: "Create your account",
    subtitle: "Join as a student or an internship provider in a few steps.",
  },
  forgot: {
    title: "Forgot your password?",
    subtitle: "We will help you regain access to your account.",
  },
  reset: {
    title: "Set a new password",
    subtitle: "Choose a strong password you have not used before.",
  },
};

export default function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const toast = useToast();
  const [config, setConfig] = useState<Config | null>(null);
  const [role, setRole] = useState<"student" | "company">("student");
  const [busy, setBusy] = useState(false);
  const [resetLink, setResetLink] = useState("");
  const [form, setForm] = useState<Record<string, string>>({
    name: "",
    email: "",
    password: "",
    confirm: "",
    college: "RNS Institute of Technology",
    degree: "B.E. Computer Science",
    department: "Computer Science and Engineering",
    year: "3rd Year",
    skills: "React, TypeScript, Python",
    website: "",
    industry: "",
    description: "",
  });

  const update =
    (key: string) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((v) => ({ ...v, [key]: event.target.value }));

  useEffect(() => {
    void fetch("/api/config")
      .then((r) => r.json())
      .then(setConfig)
      .catch(() => undefined);
  }, []);

  const firebaseMode = config?.mode === "firebase";
  const nextPath = () => new URLSearchParams(window.location.search).get("next") || "/dashboard";

  async function finish(user: { role?: string }) {
    toast("Authentication successful.", "success");
    const destination = user.role === "admin" ? "/dashboard" : nextPath();
    router.push(destination.startsWith("/") ? destination : "/dashboard");
    router.refresh();
  }

  async function firebaseAuthCall(signup: boolean) {
    if (!firebaseAuth || !firebaseClientEnabled) {
      throw new Error(
        "Firebase client configuration is incomplete. Check the NEXT_PUBLIC_FIREBASE_* variables."
      );
    }
    const credential = signup
      ? await createUserWithEmailAndPassword(firebaseAuth, form.email.trim(), form.password)
      : await signInWithEmailAndPassword(firebaseAuth, form.email.trim(), form.password);
    const idToken = await credential.user.getIdToken();
    const result = await apiPost<{ ok: boolean; user?: { role?: string }; error?: string }>(
      "/api/auth/firebase",
      {
        idToken,
        role: signup ? role : "",
        name: form.name,
        college: form.college,
        degree: form.degree,
        department: form.department,
        year: form.year,
        skills: form.skills,
        website: form.website,
        industry: form.industry,
        description: form.description,
      }
    );
    await finish(result.user ?? {});
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      if (mode === "login" || mode === "signup") {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
          throw new Error("Enter a valid email address.");
        }
        if (form.password.length < 8) {
          throw new Error("Password must be at least 8 characters.");
        }
        if (mode === "signup" && form.name.trim().length < 2) {
          throw new Error("Enter your full name or company name.");
        }
        if (firebaseMode) {
          await firebaseAuthCall(mode === "signup");
          return;
        }
        const result =
          mode === "login"
            ? await apiPost<{ ok: boolean; user: { role?: string } }>("/api/auth/login", {
                email: form.email,
                password: form.password,
              })
            : await apiPost<{ ok: boolean; user: { role?: string } }>("/api/auth/register", {
                ...form,
                role,
              });
        await finish(result.user);
      }

      if (mode === "forgot") {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
          throw new Error("Enter a valid email address.");
        }
        if (firebaseMode) {
          if (!firebaseAuth) {
            throw new Error("Firebase client configuration is incomplete.");
          }
          await sendPasswordResetEmail(firebaseAuth, form.email.trim());
          toast("Password reset email sent by Firebase Authentication.", "success");
        } else {
          const result = await apiPost<{ ok: boolean; resetUrl?: string; message?: string }>(
            "/api/auth/forgot",
            { email: form.email }
          );
          if (result.resetUrl) setResetLink(result.resetUrl);
          toast(result.message ?? "Reset link generated.", "success");
        }
      }

      if (mode === "reset") {
        const token = new URLSearchParams(window.location.search).get("token") ?? "";
        if (!token) throw new Error("This reset link is missing its token.");
        if (form.password.length < 8) {
          throw new Error("Password must be at least 8 characters.");
        }
        if (form.password !== form.confirm) {
          throw new Error("Passwords do not match.");
        }
        await apiPost("/api/auth/reset", { token, password: form.password });
        toast("Password updated. Sign in with your new password.", "success");
        router.push("/auth/login");
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Authentication failed.";
      toast(
        message.includes("auth/")
          ? "Firebase rejected the request. Check your credentials and enabled sign-in providers."
          : message,
        "error"
      );
    } finally {
      setBusy(false);
    }
  }

  const meta = titles[mode];

  return (
    <PublicShell>
      <section className="bg-grid min-h-[calc(100vh-16rem)] py-12 sm:py-16">
        <div className="cc-section grid gap-8 lg:grid-cols-[.85fr_1.15fr] lg:items-start">
          <div className="lg:sticky lg:top-28">
            <div className="inline-flex items-center gap-2 rounded-full border border-mint/20 bg-[#102B40] px-3 py-1.5 text-xs font-semibold text-mint">
              <Sparkles className="h-3.5 w-3.5" /> Discover opportunities. Build your career.
            </div>
            <h1 className="mt-6 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Opportunity starts with a complete profile.
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
              Students discover and track internships. Companies publish and manage opportunities.
              Administrators keep the ecosystem verified.
            </p>
            <div className="mt-8 space-y-3">
              {[
                { icon: UserRound, text: "Role-based student and company workspaces" },
                { icon: ShieldCheck, text: "Admin-reviewed internship verification" },
                { icon: LockKeyhole, text: "Protected routes and server-side authorization" },
              ].map((item) => (
                <div
                  key={item.text}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#102B40] px-4 py-3 text-sm"
                >
                  <item.icon className="h-4 w-4 text-mint" /> {item.text}
                </div>
              ))}
            </div>
            {config?.mode === "demo" && (
              <div className="mt-7 rounded-xl border border-amber/25 bg-[#102B40] p-4 text-xs leading-relaxed text-amber">
                <strong>Demo mode:</strong> local account data is stored in PostgreSQL. Firebase
                Authentication and cloud persistence are not active.
              </div>
            )}
            {config?.mode === "firebase" && (
              <div className="mt-7 rounded-xl border border-mint/25 bg-[#102B40] p-4 text-xs leading-relaxed text-mint">
                <strong>Firebase mode:</strong> authentication is handled by Firebase Auth and
                records are stored in Cloud Firestore.
              </div>
            )}
          </div>

          <div className="cc-card rounded-2xl border border-[#26465D] bg-[#103747] p-6 sm:p-8">
            <h2 className="text-2xl font-bold">{meta.title}</h2>
            <p className="mt-2 text-sm text-muted">{meta.subtitle}</p>

            {mode === "signup" && (
              <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-[#0B1F33] p-1">
                {[
                  { id: "student", label: "Student", icon: GraduationCap },
                  { id: "company", label: "Company", icon: Building2 },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRole(item.id as "student" | "company")}
                    className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
                      role === item.id
                        ? "bg-teal text-white"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    <item.icon className="h-4 w-4" /> {item.label}
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={submit} className="mt-6 space-y-4">
              {mode === "signup" && (
                <>
                  <Field
                    label={role === "student" ? "Full name *" : "Company name *"}
                    htmlFor="auth-name"
                  >
                    <Input
                      id="auth-name"
                      value={form.name}
                      onChange={update("name")}
                      placeholder={role === "student" ? "Aarav Sharma" : "Innovatech Labs"}
                      required
                    />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label={role === "student" ? "College email *" : "Official email *"}
                      htmlFor="auth-email"
                    >
                      <Input
                        id="auth-email"
                        type="email"
                        value={form.email}
                        onChange={update("email")}
                        placeholder="you@example.com"
                        required
                      />
                    </Field>
                    <Field
                      label="Password *"
                      htmlFor="auth-password"
                      hint="At least 8 characters"
                    >
                      <Input
                        id="auth-password"
                        type="password"
                        value={form.password}
                        onChange={update("password")}
                        placeholder="••••••••"
                        required
                      />
                    </Field>
                  </div>
                  {role === "student" ? (
                    <>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="College name" htmlFor="auth-college">
                          <Input
                            id="auth-college"
                            value={form.college}
                            onChange={update("college")}
                          />
                        </Field>
                        <Field label="Degree" htmlFor="auth-degree">
                          <Input
                            id="auth-degree"
                            value={form.degree}
                            onChange={update("degree")}
                          />
                        </Field>
                        <Field label="Department" htmlFor="auth-department">
                          <Input
                            id="auth-department"
                            value={form.department}
                            onChange={update("department")}
                          />
                        </Field>
                        <Field label="Current year of study" htmlFor="auth-year">
                          <Select
                            id="auth-year"
                            value={form.year}
                            onChange={update("year")}
                          >
                            <option>1st Year</option>
                            <option>2nd Year</option>
                            <option>3rd Year</option>
                            <option>4th Year</option>
                            <option>Postgraduate</option>
                          </Select>
                        </Field>
                      </div>
                      <Field
                        label="Skills"
                        htmlFor="auth-skills"
                        hint="Separate skills with commas"
                      >
                        <Input
                          id="auth-skills"
                          value={form.skills}
                          onChange={update("skills")}
                          placeholder="React, Python, SQL"
                        />
                      </Field>
                    </>
                  ) : (
                    <>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Website" htmlFor="auth-website">
                          <Input
                            id="auth-website"
                            value={form.website}
                            onChange={update("website")}
                            placeholder="https://company.example"
                          />
                        </Field>
                        <Field label="Industry" htmlFor="auth-industry">
                          <Input
                            id="auth-industry"
                            value={form.industry}
                            onChange={update("industry")}
                            placeholder="Product Engineering"
                          />
                        </Field>
                      </div>
                      <Field label="Company description" htmlFor="auth-description">
                        <Textarea
                          id="auth-description"
                          value={form.description}
                          onChange={update("description")}
                          placeholder="What does your organization build?"
                        />
                      </Field>
                    </>
                  )}
                </>
              )}

              {(mode === "login" || mode === "forgot") && (
                <Field label="Email address *" htmlFor="auth-email">
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted" />
                    <Input
                      id="auth-email"
                      type="email"
                      value={form.email}
                      onChange={update("email")}
                      placeholder="you@example.com"
                      className="pl-9"
                      required
                    />
                  </div>
                </Field>
              )}

              {(mode === "login" || mode === "reset") && (
                <Field label="Password *" htmlFor="auth-password">
                  <div className="relative">
                    <LockKeyhole className="absolute left-3 top-3 h-4 w-4 text-muted" />
                    <Input
                      id="auth-password"
                      type="password"
                      value={form.password}
                      onChange={update("password")}
                      placeholder="••••••••"
                      className="pl-9"
                      required
                    />
                  </div>
                </Field>
              )}

              {mode === "reset" && (
                <Field label="Confirm password *" htmlFor="auth-confirm">
                  <Input
                    id="auth-confirm"
                    type="password"
                    value={form.confirm}
                    onChange={update("confirm")}
                    placeholder="••••••••"
                    required
                  />
                </Field>
              )}

              {mode === "login" && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted">Use your registered email address.</span>
                  <Link
                    href="/auth/forgot-password"
                    className="font-semibold text-mint hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
              )}

              {resetLink && (
                <div className="rounded-xl border border-mint/25 bg-[#102B40] p-4 text-xs text-mint">
                  <p className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="h-4 w-4" /> Demo reset link generated
                  </p>
                  <p className="mt-2 leading-relaxed">
                    No email was sent. Open the secure local reset link:
                  </p>
                  <Link href={resetLink} className="mt-2 block break-all underline">
                    Open password reset page <ArrowRight className="inline h-3 w-3" />
                  </Link>
                </div>
              )}

              <Button type="submit" loading={busy} className="w-full">
                {mode === "login"
                  ? "Sign in"
                  : mode === "signup"
                  ? "Create account"
                  : mode === "forgot"
                  ? firebaseMode
                    ? "Send reset email"
                    : "Generate reset link"
                  : "Update password"}
                {!busy && <ArrowRight className="h-4 w-4" />}
              </Button>
            </form>

            {mode === "login" && config?.demoAccounts?.length ? (
              <div className="mt-6 border-t border-white/10 pt-5">
                <p className="text-xs font-semibold text-muted">Quick demo sign-in</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  {config.demoAccounts.map((account) => (
                    <button
                      key={account.role}
                      type="button"
                      onClick={() =>
                        setForm((v) => ({
                          ...v,
                          email: account.email,
                          password: account.password,
                        }))
                      }
                      className="rounded-xl border border-white/10 bg-[#102B40] px-3 py-2.5 text-left transition hover:border-mint/30"
                    >
                      <span className="block text-xs font-bold text-ink">{account.label}</span>
                      <span className="mt-1 block text-[10px] text-muted">
                        Use test credentials
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="mt-6 text-center text-sm text-muted">
              {mode === "login" ? (
                <>
                  New to CampusConnect?{" "}
                  <Link href="/auth/signup" className="font-semibold text-mint hover:underline">
                    Create an account
                  </Link>
                </>
              ) : mode === "signup" ? (
                <>
                  Already registered?{" "}
                  <Link href="/auth/login" className="font-semibold text-mint hover:underline">
                    Sign in
                  </Link>
                </>
              ) : (
                <>
                  Remembered your password?{" "}
                  <Link href="/auth/login" className="font-semibold text-mint hover:underline">
                    Back to sign in
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

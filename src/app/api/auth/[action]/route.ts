import { NextRequest, NextResponse } from "next/server";
import {
  backendMode, firebaseConfigured, getAdminApp, getRecord, listRecords, putRecord, patchRecord, deleteRecord,
} from "@/lib/store";
import { ensureSeeded, DEMO_ACCOUNTS } from "@/lib/seed";
import {
  clearSession, getSessionUser, publicUser, verifyFirebaseToken, withSession,
} from "@/lib/auth";
import { hashPassword, randomId, randomToken, verifyPassword } from "@/lib/security";
import { parseSkills } from "@/lib/utils";
import type { Company, User } from "@/lib/types";

export const runtime = "nodejs";
const now = () => new Date().toISOString();
const text = (value: unknown) => String(value ?? "").trim();
const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export async function POST(request: NextRequest, context: { params: Promise<{ action: string }> }) {
  const { action } = await context.params;
  try {
    await ensureSeeded();
    const body = await request.json().catch(() => ({}));
    const email = text(body.email).toLowerCase();

    if (action === "me") {
      const user = await getSessionUser();
      return NextResponse.json({ ok: true, user: user ? publicUser(user) : null });
    }

    if (action === "logout") {
      return clearSession(NextResponse.json({ ok: true, message: "Signed out." }));
    }

    if (action === "login") {
      if (backendMode !== "demo") throw new Error("Firebase mode uses Firebase Authentication. Use the configured Firebase sign-in form.");
      if (!validEmail(email) || !text(body.password)) throw new Error("Enter your email and password.");
      const user = (await listRecords<User>("users")).find((u) => u.email.toLowerCase() === email);
      if (!user || !verifyPassword(text(body.password), user.passwordHash)) throw new Error("Invalid email or password.");
      if (user.status === "suspended") throw new Error("This account has been suspended. Contact an administrator.");
      return withSession(NextResponse.json({ ok: true, user: publicUser(user) }), user.id);
    }

    if (action === "register") {
      if (backendMode !== "demo") throw new Error("Firebase mode uses Firebase Authentication. Use the configured Firebase registration form.");
      // Public registration can never request or grant the admin role.
      const role = text(body.role) === "company" ? "company" : "student";
      const name = text(body.name);
      const password = text(body.password);
      if (name.length < 2) throw new Error("Enter your full name or company name.");
      if (!validEmail(email)) throw new Error("Enter a valid email address.");
      if (password.length < 8) throw new Error("Password must be at least 8 characters.");
      if ((await listRecords<User>("users")).some((u) => u.email.toLowerCase() === email)) throw new Error("An account with this email already exists.");
      const uid = randomId("user");
      const user: User = {
        id: uid, uid, name, email, role, passwordHash: hashPassword(password),
        college: text(body.college), degree: text(body.degree), department: text(body.department),
        year: text(body.year), skills: parseSkills(text(body.skills)), website: text(body.website),
        industry: text(body.industry), description: text(body.description),
        reminderEnabled: role === "student", reminderDays: 7, status: "active",
        demo: true, createdAt: now(),
      };
      await putRecord<User>("users", user);
      if (role === "company") {
        const companyId = randomId("company");
        await putRecord<Company>("companies", {
          id: companyId, companyId, ownerUid: uid, companyName: name, email, website: user.website,
          industry: user.industry, description: user.description, verificationStatus: "pending",
          demo: true, createdAt: now(),
        });
      }
      return withSession(NextResponse.json({ ok: true, user: publicUser(user), message: "Account created." }), uid);
    }

    if (action === "forgot") {
      if (backendMode !== "demo") {
        return NextResponse.json({ ok: true, firebase: true, message: "Use the Firebase password reset form to request a reset email." });
      }
      if (!validEmail(email)) throw new Error("Enter a valid email address.");
      const user = (await listRecords<User>("users")).find((u) => u.email.toLowerCase() === email);
      // Generic response avoids disclosing whether an email is registered.
      if (!user) return NextResponse.json({ ok: true, message: "If the account exists, a reset link has been generated." });
      const token = randomToken();
      await putRecord("resetTokens", { id: token, userId: user.id, expiresAt: Date.now() + 3_600_000, createdAt: now() });
      return NextResponse.json({
        ok: true, demo: true, resetUrl: `/auth/reset-password?token=${token}`,
        message: "Demo mode does not send email. Use the generated secure reset link below.",
      });
    }

    if (action === "reset") {
      if (backendMode !== "demo") throw new Error("Password reset is handled by Firebase Authentication in Firebase mode.");
      const token = text(body.token);
      const password = text(body.password);
      if (password.length < 8) throw new Error("Password must be at least 8 characters.");
      const record = await getRecord("resetTokens", token);
      if (!record || Number(record.expiresAt) < Date.now()) throw new Error("This reset link is invalid or has expired.");
      await patchRecord<User>("users", text(record.userId), { passwordHash: hashPassword(password) });
      await deleteRecord("resetTokens", token);
      return NextResponse.json({ ok: true, message: "Password reset successful. You can now sign in." });
    }

    if (action === "firebase") {
      if (!firebaseConfigured) throw new Error("Firebase Authentication is not configured.");
      const decoded = await verifyFirebaseToken(text(body.idToken));
      const claimAdmin = decoded.admin === true || decoded.role === "admin";
      const requestedRole = text(body.role);
      if (requestedRole === "admin" && !claimAdmin) throw new Error("Administrator privileges require a server-issued Firebase custom claim.");
      const existing = (await listRecords<User>("users")).find((u) => u.uid === decoded.uid || u.email.toLowerCase() === String(decoded.email ?? "").toLowerCase());
      // Admin is driven only by custom claims. Removing the claim immediately downgrades a stale profile.
      const existingRole = existing?.role === "admin" ? "student" : existing?.role;
      const role = claimAdmin ? "admin" : existingRole ?? (requestedRole === "company" ? "company" : "student");
      const uid = existing?.id ?? decoded.uid;
      const user: User = {
        ...(existing ?? {}), id: uid, uid, name: text(body.name) || existing?.name || String(decoded.name ?? email.split("@")[0]),
        email: String(decoded.email ?? email), role, college: text(body.college) || existing?.college,
        degree: text(body.degree) || existing?.degree, department: text(body.department) || existing?.department,
        year: text(body.year) || existing?.year, skills: body.skills ? parseSkills(text(body.skills)) : existing?.skills ?? [],
        website: text(body.website) || existing?.website, industry: text(body.industry) || existing?.industry,
        description: text(body.description) || existing?.description, status: existing?.status ?? "active",
        reminderEnabled: existing?.reminderEnabled ?? role === "student", reminderDays: existing?.reminderDays ?? 7,
        createdAt: existing?.createdAt ?? now(),
      };
      await putRecord<User>("users", user);
      if (role === "company" && !(await listRecords<Company>("companies")).some((c) => c.ownerUid === uid)) {
        const companyId = randomId("company");
        await putRecord<Company>("companies", {
          id: companyId, companyId, ownerUid: uid, companyName: user.name, email: user.email,
          website: user.website, industry: user.industry, description: user.description,
          verificationStatus: "pending", createdAt: now(),
        });
      }
      return withSession(NextResponse.json({ ok: true, user: publicUser(user) }), uid);
    }

    /** One-time trusted server workflow for granting admin custom claims; never exposed in public registration. */
    if (action === "bootstrap-admin") {
      const secret = process.env.ADMIN_BOOTSTRAP_SECRET;
      if (!firebaseConfigured || !secret || request.headers.get("x-admin-bootstrap-secret") !== secret) {
        throw new Error("Admin bootstrap is not authorized.");
      }
      const { getAuth } = await import("firebase-admin/auth");
      const app = await getAdminApp();
      const firebaseUser = await getAuth(app).getUserByEmail(email);
      await getAuth(app).setCustomUserClaims(firebaseUser.uid, { ...firebaseUser.customClaims, admin: true, role: "admin" });
      return NextResponse.json({ ok: true, message: "Admin custom claim issued. The user must sign in again to refresh their token." });
    }

    if (action === "demo-accounts") {
      return NextResponse.json({ ok: true, accounts: backendMode === "demo" ? DEMO_ACCOUNTS.filter((account) => account.role !== "admin") : [] });
    }

    return NextResponse.json({ error: "Unknown authentication action." }, { status: 404 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Authentication request failed." }, { status: 400 });
  }
}

import "server-only";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { firebaseConfigured } from "./store";
import { getRecord } from "./store";
import { ensureSeeded } from "./seed";
import { readSignedSession, SESSION_COOKIE, signSession } from "./security";
import type { User } from "./types";

export async function getSessionUser(): Promise<User | null> {
  await ensureSeeded();
  const store = await cookies();
  const session = readSignedSession(store.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const user = await getRecord<User>("users", session.uid);
  if (!user || user.status === "suspended") return null;
  return user;
}

export function withSession(response: NextResponse, uid: string): NextResponse {
  response.cookies.set(SESSION_COOKIE, signSession(uid), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });
  return response;
}

export function clearSession(response: NextResponse): NextResponse {
  response.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return response;
}

export function publicUser(user: User): User {
  const { passwordHash: _passwordHash, ...safe } = user;
  return safe as User;
}

/** Verifies Firebase Auth ID tokens with the Admin SDK. Admin role comes only from custom claims. */
export async function verifyFirebaseToken(idToken: string) {
  if (!firebaseConfigured) throw new Error("Firebase Authentication is not configured.");
  const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON!);
  const { getApps, initializeApp, cert } = await import("firebase-admin/app");
  const { getAuth } = await import("firebase-admin/auth");
  const app = getApps().length ? getApps()[0] : initializeApp({
    credential: cert(serviceAccount),
    projectId: serviceAccount.project_id ?? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  });
  return getAuth(app).verifyIdToken(idToken);
}

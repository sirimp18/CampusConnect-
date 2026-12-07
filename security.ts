import "server-only";
import { createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "crypto";

export const SESSION_COOKIE = "campusconnect_session";
const SESSION_SECRET = process.env.SESSION_SECRET ?? "campusconnect-local-demo-only-secret";

export const randomId = (prefix: string) => `${prefix}_${randomUUID().replaceAll("-", "").slice(0, 18)}`;
export const randomToken = () => randomBytes(24).toString("hex");

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored?: string): boolean {
  if (!stored || !stored.includes(":")) return false;
  const [salt, expected] = stored.split(":");
  const actual = scryptSync(password, salt, 64);
  const expectedBuffer = Buffer.from(expected, "hex");
  return actual.length === expectedBuffer.length && timingSafeEqual(actual, expectedBuffer);
}

export function signSession(uid: string): string {
  const payload = Buffer.from(JSON.stringify({ uid, exp: Date.now() + 7 * 86_400_000 })).toString("base64url");
  const signature = createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function readSignedSession(token?: string): { uid: string } | null {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString()) as { uid: string; exp: number };
    return session.exp > Date.now() ? { uid: session.uid } : null;
  } catch {
    return null;
  }
}

export const sanitizeUser = <T extends { passwordHash?: string }>(user: T): Omit<T, "passwordHash"> => {
  const { passwordHash: _passwordHash, ...safe } = user;
  return safe;
};

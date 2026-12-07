import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { records } from "@/db/schema";
import type { CollectionName, Entity } from "./types";

function validServiceAccount(): boolean {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) return false;
  try {
    const account = JSON.parse(raw);
    return Boolean(account.project_id && account.client_email && account.private_key);
  } catch {
    return false;
  }
}

/** Firebase mode requires valid public client config and a usable server service account. */
export const firebaseConfigured = Boolean(
  validServiceAccount() &&
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
  process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
);
export const backendMode = firebaseConfigured ? "firebase" : "demo";

let firestoreClient: any = null;
let schemaReady: Promise<void> | null = null;

export async function getAdminApp() {
  const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON!);
  const { getApps, initializeApp, cert } = await import("firebase-admin/app");
  return getApps().length ? getApps()[0] : initializeApp({
    credential: cert(serviceAccount),
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
    projectId: serviceAccount.project_id ?? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  });
}

async function getFirestore() {
  if (firestoreClient) return firestoreClient;
  const app = await getAdminApp();
  const { getFirestore } = await import("firebase-admin/firestore");
  firestoreClient = getFirestore(app);
  return firestoreClient;
}

/** Runtime bootstrap keeps external PostgreSQL deployments working without a migration step. */
export function ensureSchema() {
  if (backendMode === "firebase" || schemaReady) return schemaReady ?? Promise.resolve();
  schemaReady = (async () => {
    await db.execute(sql`CREATE TABLE IF NOT EXISTS records (
      collection text NOT NULL,
      id text NOT NULL,
      data jsonb NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (collection, id)
    )`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS records_collection_created_idx ON records (collection, created_at DESC)`);
  })().catch((error) => { schemaReady = null; throw error; });
  return schemaReady;
}

const clean = (value: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined));

export async function listRecords<T extends Entity = Entity>(collection: CollectionName): Promise<T[]> {
  if (backendMode === "firebase") {
    const firestore = await getFirestore();
    const snapshot = await firestore.collection(collection).get();
    return snapshot.docs.map((doc: any) => ({ id: doc.id, ...doc.data() } as T));
  }
  await ensureSchema();
  const rows = await db.select().from(records).where(eq(records.collection, collection));
  return rows.map((row) => row.data as T).sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? "")));
}

export async function getRecord<T extends Entity = Entity>(collection: CollectionName, id: string): Promise<T | null> {
  if (backendMode === "firebase") {
    const firestore = await getFirestore();
    const doc = await firestore.collection(collection).doc(id).get();
    return doc.exists ? ({ id: doc.id, ...doc.data() } as T) : null;
  }
  await ensureSchema();
  const rows = await db.select().from(records).where(and(eq(records.collection, collection), eq(records.id, id))).limit(1);
  return rows.length ? (rows[0].data as T) : null;
}

export async function putRecord<T extends Entity>(collection: CollectionName, value: T): Promise<T> {
  const data = clean(value as Record<string, unknown>) as Record<string, unknown>;
  if (backendMode === "firebase") {
    const firestore = await getFirestore();
    await firestore.collection(collection).doc(value.id).set(data, { merge: false });
    return value;
  }
  await ensureSchema();
  await db.insert(records).values({ collection, id: value.id, data }).onConflictDoUpdate({
    target: [records.collection, records.id],
    set: { data: sql`excluded.data` },
  });
  return value;
}

export async function patchRecord<T extends Entity>(collection: CollectionName, id: string, patch: Partial<T>): Promise<T> {
  const existing = await getRecord<T>(collection, id);
  if (!existing) throw new Error("Record not found.");
  const next = { ...existing, ...patch, id } as T;
  return putRecord(collection, next);
}

export async function deleteRecord(collection: CollectionName, id: string): Promise<void> {
  if (backendMode === "firebase") {
    const firestore = await getFirestore();
    await firestore.collection(collection).doc(id).delete();
    return;
  }
  await ensureSchema();
  await db.delete(records).where(and(eq(records.collection, collection), eq(records.id, id)));
}

export async function clearCollection(collection: CollectionName): Promise<void> {
  if (backendMode === "firebase") {
    const firestore = await getFirestore();
    const snapshot = await firestore.collection(collection).get();
    const batch = firestore.batch();
    snapshot.docs.forEach((doc: any) => batch.delete(doc.ref));
    await batch.commit();
    return;
  }
  await ensureSchema();
  await db.delete(records).where(eq(records.collection, collection));
}

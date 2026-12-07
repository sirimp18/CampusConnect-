import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getAdminApp, firebaseConfigured, putRecord } from "@/lib/store";
import { randomId } from "@/lib/security";

export const runtime = "nodejs";

const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to upload a resume." }, { status: 401 });
    if (user.role !== "student") return NextResponse.json({ error: "Only students can upload resumes." }, { status: 403 });
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose a resume file." }, { status: 400 });
    if (!ALLOWED.includes(file.type)) return NextResponse.json({ error: "Upload a PDF, DOC or DOCX file." }, { status: 400 });
    if (file.size > MAX_BYTES) return NextResponse.json({ error: "Resume must be 2 MB or smaller." }, { status: 400 });
    const buffer = Buffer.from(await file.arrayBuffer());
    const id = randomId("resume");
    let url = `/api/resume/${id}`;
    let dataBase64: string | undefined;
    let storagePath: string | undefined;

    if (firebaseConfigured && process.env.FIREBASE_STORAGE_BUCKET) {
      const app = await getAdminApp();
      const { getStorage } = await import("firebase-admin/storage");
      const bucket = getStorage(app).bucket(process.env.FIREBASE_STORAGE_BUCKET);
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      storagePath = `resumes/${user.uid}/${id}-${safeName}`;
      const storageFile = bucket.file(storagePath);
      await storageFile.save(buffer, { metadata: { contentType: file.type }, resumable: false });
      const [signedUrl] = await storageFile.getSignedUrl({ action: "read", expires: Date.now() + 7 * 86_400_000 });
      url = signedUrl;
    } else {
      // Demo mode persists the encrypted-at-rest database bytes; nothing is written to the public filesystem.
      dataBase64 = buffer.toString("base64");
    }

    await putRecord("uploads", {
      id, ownerUid: user.uid, name: file.name, size: file.size, contentType: file.type,
      url, storagePath, dataBase64, createdAt: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true, id, url, name: file.name, storage: storagePath ? "firebase" : "demo" });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Upload failed." }, { status: 400 });
  }
}

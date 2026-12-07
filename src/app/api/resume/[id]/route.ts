import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getRecord, listRecords } from "@/lib/store";
import type { Application, Company } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Simple one-page PDF used only for the seeded demo profile-resume shortcut. */
function demoProfilePdf(name: string) {
  const safe = name.replace(/[()\\]/g, "");
  const stream = `BT /F1 18 Tf 60 760 Td (CampusConnect Demo Resume) Tj /F1 12 Tf 0 -36 Td (${safe}) Tj 0 -24 Td (Department of Computer Science and Engineering, RNSIT) Tj 0 -24 Td (This is a generated sample resume for local demo testing.) Tj ET`;
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj",
    "4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
    `5 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const object of objects) { offsets.push(pdf.length); pdf += `${object}\n`; }
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf, "ascii");
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await context.params;

  if (id === "profile") {
    if (user.role === "student" && user.resumeName) {
      return new Response(new Uint8Array(demoProfilePdf(user.name)), {
        headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${user.resumeName.replace(/"/g, "")}"` },
      });
    }
    return NextResponse.json({ error: "No profile resume found." }, { status: 404 });
  }

  const upload = await getRecord("uploads", id);
  if (!upload || !upload.dataBase64) return NextResponse.json({ error: "Resume file not found in local storage." }, { status: 404 });
  let allowed = upload.ownerUid === user.uid || user.role === "admin";
  if (!allowed && user.role === "company") {
    const applications = await listRecords<Application>("applications");
    const companies = await listRecords<Company>("companies");
    const ownedCompanyIds = companies.filter((c) => c.ownerUid === user.uid).map((c) => c.id);
    allowed = applications.some((a) => a.resumeURL?.includes(`/api/resume/${id}`) && ownedCompanyIds.includes(a.companyId));
  }
  if (!allowed) return NextResponse.json({ error: "You are not authorized to view this resume." }, { status: 403 });
  const bytes = Buffer.from(String(upload.dataBase64), "base64");
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": String(upload.contentType ?? "application/octet-stream"),
      "Content-Disposition": `inline; filename="${String(upload.name ?? "resume").replace(/"/g, "")}"`,
    },
  });
}

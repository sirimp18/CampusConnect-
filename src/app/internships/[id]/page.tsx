import InternshipDetail from "@/components/InternshipDetail";

export const dynamic = "force-dynamic";

export default async function InternshipDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <InternshipDetail internshipId={id} />;
}

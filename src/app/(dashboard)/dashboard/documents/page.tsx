import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getDashboardContext } from "@/lib/dashboard/context";
import { isAiConfigured } from "@/lib/ai/gemini";
import { DocumentPanel } from "@/features/documents/document-panel";

export default async function DocumentsPage() {
  const ctx = await getDashboardContext();
  if (!ctx.organization) redirect("/dashboard");

  const documents = await prisma.uploadedDocument.findMany({
    where: { organizationId: ctx.organization.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Documents</h1>
        <p className="text-sm text-muted-foreground">
          Upload workspace files for RAG-powered Q&A with citations.
        </p>
      </div>
      <DocumentPanel
        aiConfigured={isAiConfigured()}
        documents={documents.map((d) => ({
          id: d.id,
          name: d.name,
          status: d.status,
          sizeBytes: d.sizeBytes,
          createdAt: d.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}

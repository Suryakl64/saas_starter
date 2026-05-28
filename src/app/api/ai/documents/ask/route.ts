import { requireAiAccess } from "@/lib/ai/guard";
import { generateText, isAiConfigured } from "@/lib/ai/gemini";
import { searchDocumentChunks } from "@/lib/ai/rag";
import { logAiUsage } from "@/lib/ai/usage";
import { documentAskSchema } from "@/lib/validations/ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    if (!isAiConfigured()) {
      return Response.json({ error: "AI is not configured. Set GEMINI_API_KEY." }, { status: 503 });
    }

    const auth = await requireAiAccess();
    const body = await req.json();
    const parsed = documentAskSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }

    const citations = await searchDocumentChunks(auth.organizationId, parsed.data.question, 6);

    if (citations.length === 0) {
      return Response.json({
        answer: "No indexed documents found. Upload PDFs or text files in Documents first.",
        citations: [],
      });
    }

    const context = citations
      .map(
        (c, i) =>
          `[${i + 1}] ${c.documentName} (chunk ${c.chunkIndex}):\n${c.excerpt}`,
      )
      .join("\n\n");

    const answer = await generateText(
      `Answer questions using ONLY the provided document excerpts.
Cite sources inline like [1], [2]. If the answer is not in the excerpts, say you cannot find it.`,
      `Question: ${parsed.data.question}\n\nExcerpts:\n${context}`,
      { temperature: 0.3, maxOutputTokens: 1024 },
    );

    await logAiUsage({
      organizationId: auth.organizationId,
      userId: auth.userId,
      feature: "documents.ask",
      tokensEstimate: Math.ceil((parsed.data.question.length + answer.length) / 4),
    });

    return Response.json({ answer, citations });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed";
    const status = msg === "Unauthorized" || msg === "Forbidden" ? 401 : 500;
    return Response.json({ error: msg }, { status });
  }
}

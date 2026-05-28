import { prisma } from "@/lib/db";
import { embedText } from "@/lib/ai/gemini";
import { cosineSimilarity } from "@/lib/ai/chunk";

export type RagCitation = {
  documentId: string;
  documentName: string;
  chunkIndex: number;
  excerpt: string;
  score: number;
};

export async function searchDocumentChunks(
  organizationId: string,
  query: string,
  limit = 5,
): Promise<RagCitation[]> {
  const queryEmbedding = await embedText(query);

  const chunks = await prisma.documentChunk.findMany({
    where: {
      document: { organizationId, status: "ready" },
    },
    include: { document: { select: { id: true, name: true } } },
    take: 500,
  });

  const scored = chunks
    .map((chunk) => {
      const embedding = chunk.embedding as number[] | null;
      if (!embedding?.length) return null;
      return {
        documentId: chunk.document.id,
        documentName: chunk.document.name,
        chunkIndex: chunk.chunkIndex,
        excerpt: chunk.content.slice(0, 400),
        score: cosineSimilarity(queryEmbedding, embedding),
      };
    })
    .filter((c): c is RagCitation => c !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return scored;
}

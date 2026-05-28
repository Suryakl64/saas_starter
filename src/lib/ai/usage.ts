import { prisma } from "@/lib/db";

export async function logAiUsage(params: {
  organizationId: string;
  userId: string;
  feature: string;
  tokensEstimate?: number;
}) {
  await prisma.aiUsageLog.create({
    data: {
      organizationId: params.organizationId,
      userId: params.userId,
      feature: params.feature,
      tokensEstimate: params.tokensEstimate,
    },
  });
}

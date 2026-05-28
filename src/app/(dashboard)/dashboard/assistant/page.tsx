import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getDashboardContext } from "@/lib/dashboard/context";
import { isAiConfigured } from "@/lib/ai/gemini";
import { AssistantChat } from "@/features/ai/assistant-chat";

export default async function AssistantPage() {
  const ctx = await getDashboardContext();
  if (!ctx.organization) redirect("/dashboard");

  const chats = await prisma.aiChat.findMany({
    where: { organizationId: ctx.organization.id, userId: ctx.userId },
    orderBy: { updatedAt: "desc" },
    take: 20,
    select: { id: true, title: true, updatedAt: true },
  });

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">AI Assistant</h1>
        <p className="text-sm text-muted-foreground">
          ChatGPT-style workspace assistant with streaming responses and conversation history.
        </p>
      </div>
      <AssistantChat
        aiConfigured={isAiConfigured()}
        initialChats={chats.map((c) => ({
          id: c.id,
          title: c.title,
          updatedAt: c.updatedAt.toISOString(),
        }))}
      />
    </div>
  );
}

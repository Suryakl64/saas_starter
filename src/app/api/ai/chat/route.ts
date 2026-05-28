import { prisma } from "@/lib/db";
import { requireAiAccess } from "@/lib/ai/guard";
import { streamText, isAiConfigured } from "@/lib/ai/gemini";
import { buildWorkspaceContext } from "@/lib/ai/workspace-context";
import { logAiUsage } from "@/lib/ai/usage";
import { chatMessageSchema } from "@/lib/validations/ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SYSTEM = `You are an AI workspace assistant for a multi-tenant SaaS platform.
Help users summarize activity, draft team updates, write emails, generate release notes, and answer workspace questions.
Use markdown when helpful. Be concise and actionable. If you lack data, say so clearly.`;

export async function POST(req: Request) {
  try {
    if (!isAiConfigured()) {
      return Response.json({ error: "AI is not configured. Set GEMINI_API_KEY." }, { status: 503 });
    }

    const auth = await requireAiAccess();
    const body = await req.json();
    const parsed = chatMessageSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }

    const { chatId, message } = parsed.data;
    const workspaceContext = await buildWorkspaceContext(auth.organizationId);

    let chat = chatId
      ? await prisma.aiChat.findFirst({
          where: { id: chatId, organizationId: auth.organizationId, userId: auth.userId },
          include: { messages: { orderBy: { createdAt: "asc" }, take: 40 } },
        })
      : null;

    if (chatId && !chat) {
      return Response.json({ error: "Chat not found" }, { status: 404 });
    }

    if (!chat) {
      chat = await prisma.aiChat.create({
        data: {
          organizationId: auth.organizationId,
          userId: auth.userId,
          title: message.slice(0, 60),
        },
        include: { messages: true },
      });
    }

    await prisma.aiMessage.create({
      data: { chatId: chat.id, role: "user", content: message },
    });

    const history = chat.messages.map((m) => ({
      role: (m.role === "assistant" ? "model" : "user") as "user" | "model",
      content: m.content,
    }));

    const contextBlock = `Workspace context:\n${workspaceContext}\n\nUser message:\n${message}`;
    const streamMessages = [...history, { role: "user" as const, content: contextBlock }];

    const encoder = new TextEncoder();
    let fullReply = "";

    const readable = new ReadableStream({
      async start(controller) {
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: "meta", chatId: chat!.id })}\n\n`),
          );

          for await (const chunk of streamText(SYSTEM, streamMessages)) {
            fullReply += chunk;
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ type: "token", text: chunk })}\n\n`),
            );
          }

          await prisma.aiMessage.create({
            data: { chatId: chat!.id, role: "assistant", content: fullReply },
          });
          await prisma.aiChat.update({
            where: { id: chat!.id },
            data: { updatedAt: new Date() },
          });
          await logAiUsage({
            organizationId: auth.organizationId,
            userId: auth.userId,
            feature: "assistant.chat",
            tokensEstimate: Math.ceil((message.length + fullReply.length) / 4),
          });

          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "done" })}\n\n`));
          controller.close();
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Stream failed";
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: "error", message: msg })}\n\n`),
          );
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Request failed";
    const status =
      msg === "Unauthorized"
        ? 401
        : msg === "No workspace membership" || msg === "Forbidden"
          ? 403
          : 500;
    return Response.json({ error: msg }, { status });
  }
}

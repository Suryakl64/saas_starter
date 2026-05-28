import { requireAiAccess } from "@/lib/ai/guard";
import { generateText, isAiConfigured } from "@/lib/ai/gemini";
import { buildWorkspaceContext } from "@/lib/ai/workspace-context";
import { logAiUsage } from "@/lib/ai/usage";
import { emailGeneratorSchema } from "@/lib/validations/ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TYPE_PROMPTS: Record<string, string> = {
  onboarding: "Write a welcome onboarding email for a new workspace member.",
  invite: "Write a friendly workspace invitation email.",
  sprint_update: "Write a sprint / weekly team update email.",
  announcement: "Write a workspace announcement email.",
};

export async function POST(req: Request) {
  try {
    if (!isAiConfigured()) {
      return Response.json({ error: "AI is not configured. Set GEMINI_API_KEY." }, { status: 503 });
    }

    const auth = await requireAiAccess();
    const body = await req.json();
    const parsed = emailGeneratorSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }

    const { type, tone, context, recipientName } = parsed.data;
    const workspaceContext = await buildWorkspaceContext(auth.organizationId);

    const prompt = [
      TYPE_PROMPTS[type],
      `Tone: ${tone}.`,
      recipientName ? `Recipient name: ${recipientName}.` : "",
      context ? `Additional context: ${context}` : "",
      "Include a subject line on the first line as: Subject: ...",
      "Then the email body. No extra commentary.",
      `\nWorkspace:\n${workspaceContext}`,
    ]
      .filter(Boolean)
      .join("\n");

    const content = await generateText(
      "You are an expert SaaS copywriter. Output only the email with Subject line first.",
      prompt,
      { temperature: 0.8, maxOutputTokens: 1024 },
    );

    await logAiUsage({
      organizationId: auth.organizationId,
      userId: auth.userId,
      feature: `email.${type}`,
      tokensEstimate: Math.ceil(content.length / 4),
    });

    return Response.json({ content });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed";
    const status = msg === "Unauthorized" || msg === "Forbidden" ? 401 : 500;
    return Response.json({ error: msg }, { status });
  }
}

import { GoogleGenerativeAI } from "@google/generative-ai";

const DEFAULT_MODEL = "gemini-2.0-flash";
const EMBEDDING_MODEL = "text-embedding-004";

function getClient() {
  const key = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!key) {
    throw new Error("GEMINI_API_KEY is not configured");
  }
  return new GoogleGenerativeAI(key);
}

export function isAiConfigured(): boolean {
  return !!(process.env.GEMINI_API_KEY ?? process.env.GOOGLE_GENERATIVE_AI_API_KEY);
}

export async function generateText(
  system: string,
  userPrompt: string,
  options?: { temperature?: number; maxOutputTokens?: number },
): Promise<string> {
  const genAI = getClient();
  const model = genAI.getGenerativeModel({
    model: DEFAULT_MODEL,
    systemInstruction: system,
    generationConfig: {
      temperature: options?.temperature ?? 0.7,
      maxOutputTokens: options?.maxOutputTokens ?? 2048,
    },
  });
  const result = await model.generateContent(userPrompt);
  return result.response.text();
}

export async function* streamText(
  system: string,
  messages: Array<{ role: "user" | "model"; content: string }>,
): AsyncGenerator<string> {
  const genAI = getClient();
  const model = genAI.getGenerativeModel({
    model: DEFAULT_MODEL,
    systemInstruction: system,
  });

  const history = messages.slice(0, -1).map((m) => ({
    role: m.role,
    parts: [{ text: m.content }],
  }));
  const last = messages[messages.length - 1];
  if (!last || last.role !== "user") {
    throw new Error("Last message must be from user");
  }

  const chat = model.startChat({ history });
  const stream = await chat.sendMessageStream(last.content);

  for await (const chunk of stream.stream) {
    const text = chunk.text();
    if (text) yield text;
  }
}

export async function embedText(text: string): Promise<number[]> {
  const genAI = getClient();
  const model = genAI.getGenerativeModel({ model: EMBEDDING_MODEL });
  const result = await model.embedContent(text.slice(0, 8000));
  const values = result.embedding.values;
  if (!values?.length) {
    throw new Error("Empty embedding returned");
  }
  return values;
}

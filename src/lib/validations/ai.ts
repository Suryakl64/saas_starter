import { z } from "zod";

export const chatMessageSchema = z.object({
  chatId: z.string().uuid().optional(),
  message: z.string().min(1).max(8000),
});

export const activitySummarySchema = z.object({
  days: z.coerce.number().int().min(1).max(90).default(7),
});

export const emailGeneratorSchema = z.object({
  type: z.enum(["onboarding", "invite", "sprint_update", "announcement"]),
  tone: z.enum(["professional", "friendly", "concise", "enthusiastic"]).default("professional"),
  context: z.string().max(2000).optional(),
  recipientName: z.string().max(120).optional(),
});

export const documentAskSchema = z.object({
  question: z.string().min(1).max(2000),
  documentIds: z.array(z.string().uuid()).optional(),
});

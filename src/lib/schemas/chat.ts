import { z } from "zod";

export const chatRequestSchema = z.object({
  notebookId: z.uuid(),
  threadId: z.uuid().optional(),
  message: z.string().trim().min(1).max(8000),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;

export const chatApiRequestSchema = z.object({
  notebookId: z.uuid(),
  threadId: z.uuid().optional(),
  messages: z.array(
    z.object({
      id: z.string(),
      role: z.enum(["user", "assistant", "system"]),
      parts: z.array(
        z.object({
          type: z.string(),
          text: z.string().optional(),
        }),
      ),
    }),
  ),
});

export type ChatApiRequest = z.infer<typeof chatApiRequestSchema>;

export const citationSchema = z.object({
  chunkId: z.uuid(),
  documentId: z.uuid(),
  documentName: z.string(),
  content: z.string(),
  similarity: z.number().optional(),
});

export type Citation = z.infer<typeof citationSchema>;

export const chatDiscoverPayloadSchema = z.object({
  type: z.literal("discover"),
  query: z.string(),
  candidates: z.array(
    z.object({
      title: z.string(),
      url: z.string(),
      snippet: z.string(),
      relevanceScore: z.number(),
    }),
  ),
});

export type ChatDiscoverPayload = z.infer<typeof chatDiscoverPayloadSchema>;

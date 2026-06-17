import { z } from "zod";

export const chatRequestSchema = z.object({
  notebookId: z.uuid(),
  threadId: z.uuid().optional(),
  message: z.string().trim().min(1).max(8000),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;

export const citationSchema = z.object({
  chunkId: z.uuid(),
  documentId: z.uuid(),
  documentName: z.string(),
  content: z.string(),
  similarity: z.number().optional(),
});

export type Citation = z.infer<typeof citationSchema>;

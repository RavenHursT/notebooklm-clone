import { z } from "zod";

import { MAX_DOCUMENT_BYTES } from "@/lib/rag/constants";

export const createNotebookInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120),
});

export type CreateNotebookInput = z.infer<typeof createNotebookInputSchema>;

export const updateNotebookInputSchema = z.object({
  notebookId: z.uuid(),
  title: z.string().trim().min(1, "Title is required").max(120),
});

export type UpdateNotebookInput = z.infer<typeof updateNotebookInputSchema>;

export const deleteNotebookInputSchema = z.object({
  notebookId: z.uuid(),
});

export type DeleteNotebookInput = z.infer<typeof deleteNotebookInputSchema>;

export const uploadDocumentInputSchema = z.object({
  notebookId: z.uuid(),
  name: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1),
});

export type UploadDocumentInput = z.infer<typeof uploadDocumentInputSchema>;

export const registerUploadedDocumentInputSchema = z.object({
  notebookId: z.uuid(),
  documentId: z.uuid(),
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1),
  storagePath: z.string().trim().min(1).max(1024),
  fileSize: z.number().int().positive().max(MAX_DOCUMENT_BYTES),
});

export type RegisterUploadedDocumentInput = z.infer<
  typeof registerUploadedDocumentInputSchema
>;

export const sourceOriginSchema = z.enum(["upload", "url", "discovered"]);

export type SourceOrigin = z.infer<typeof sourceOriginSchema>;

export const addSourceFromUrlInputSchema = z.object({
  notebookId: z.uuid(),
  url: z.url(),
  origin: sourceOriginSchema.default("url"),
  discoverQuery: z.string().trim().optional(),
});

export type AddSourceFromUrlInput = z.infer<typeof addSourceFromUrlInputSchema>;

export const discoverSourcesInputSchema = z.object({
  notebookId: z.uuid(),
  query: z.string().trim().min(2).max(500),
});

export type DiscoverSourcesInput = z.infer<typeof discoverSourcesInputSchema>;

export const discoveredSourceCandidateSchema = z.object({
  title: z.string(),
  url: z.url(),
  snippet: z.string(),
  relevanceScore: z.number().min(0).max(1),
});

export type DiscoveredSourceCandidate = z.infer<typeof discoveredSourceCandidateSchema>;

export const discoverSourcesResultSchema = z.object({
  query: z.string(),
  candidates: z.array(discoveredSourceCandidateSchema),
});

export type DiscoverSourcesResult = z.infer<typeof discoverSourcesResultSchema>;

export const deleteDocumentInputSchema = z.object({
  documentId: z.uuid(),
  notebookId: z.uuid(),
});

export type DeleteDocumentInput = z.infer<typeof deleteDocumentInputSchema>;

export const retryDocumentInputSchema = z.object({
  documentId: z.uuid(),
  notebookId: z.uuid(),
});

export type RetryDocumentInput = z.infer<typeof retryDocumentInputSchema>;

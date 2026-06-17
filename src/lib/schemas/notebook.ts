import { z } from "zod";

export const createNotebookInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120),
});

export type CreateNotebookInput = z.infer<typeof createNotebookInputSchema>;

export const uploadDocumentInputSchema = z.object({
  notebookId: z.uuid(),
  name: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1),
});

export type UploadDocumentInput = z.infer<typeof uploadDocumentInputSchema>;

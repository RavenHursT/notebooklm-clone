"use server";

import { after } from "next/server";

import { runDiscoverSources } from "@/lib/agents/discover-sources";
import { hasTavilyEnv } from "@/lib/ai/models";
import { revalidateNotebookWorkspace } from "@/lib/notebooks/revalidate";
import {
  addSourceFromUrlInputSchema,
  registerUploadedDocumentInputSchema,
  deleteDocumentInputSchema,
  retryDocumentInputSchema,
  discoverSourcesInputSchema,
  type DiscoveredSourceCandidate,
  type RegisterUploadedDocumentInput,
} from "@/lib/schemas";
import { getNotebookById } from "@/lib/db/queries/notebooks";
import { updateDocumentStatus } from "@/lib/db/queries/documents";
import { createClient } from "@/lib/supabase/server";
import { ingestDocument } from "@/lib/rag/ingest-document";
import { importSourceFromUrl } from "@/lib/rag/import-url";
import { normalizeSourceUrl } from "@/lib/rag/url-utils";
import {
  isSupportedDocument,
  MAX_DOCUMENT_BYTES,
  STORAGE_BUCKET,
} from "@/lib/rag/constants";

export type DocumentActionState = {
  error?: string;
  success?: boolean;
};

export type DiscoverActionState = {
  error?: string;
  query?: string;
  candidates?: DiscoveredSourceCandidate[];
};

const revalidateNotebookDocuments = (notebookId: string) => {
  revalidateNotebookWorkspace(notebookId);
};

export const registerUploadedDocument = async (
  input: RegisterUploadedDocumentInput,
): Promise<DocumentActionState> => {
  const parsed = registerUploadedDocumentInputSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid upload metadata." };
  }

  const { notebookId, documentId, fileName, mimeType, storagePath, fileSize } = parsed.data;

  if (!isSupportedDocument(fileName, mimeType)) {
    return { error: "Supported formats: .txt, .md, .pdf, and .docx." };
  }

  if (fileSize > MAX_DOCUMENT_BYTES) {
    return { error: "Files must be 20 MB or smaller." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be logged in to upload documents." };
  }

  const expectedStoragePath = `${user.id}/${notebookId}/${documentId}/${fileName}`;

  if (storagePath !== expectedStoragePath) {
    return { error: "Invalid storage path for this upload." };
  }

  const { data: notebook, error: notebookError } = await supabase
    .from("notebooks")
    .select("id")
    .eq("id", notebookId)
    .maybeSingle();

  if (notebookError) {
    return { error: notebookError.message };
  }

  if (!notebook) {
    return { error: "Notebook not found." };
  }

  const { error: insertError } = await supabase.from("documents").insert({
    id: documentId,
    notebook_id: notebookId,
    name: fileName,
    mime_type: mimeType,
    storage_path: storagePath,
    status: "pending",
    metadata: { origin: "upload" },
  });

  if (insertError) {
    await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
    return { error: insertError.message };
  }

  after(async () => {
    await ingestDocument(documentId);
    revalidateNotebookDocuments(notebookId);
  });

  revalidateNotebookDocuments(notebookId);
  return { success: true };
};

export const addSourceFromUrl = async (
  notebookId: string,
  _prevState: DocumentActionState,
  formData: FormData,
): Promise<DocumentActionState> => {
  const parsed = addSourceFromUrlInputSchema.safeParse({
    notebookId,
    url: formData.get("url"),
    origin: formData.get("origin") ?? "url",
    discoverQuery: formData.get("discoverQuery") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid URL." };
  }

  const { url, origin, discoverQuery } = parsed.data;
  const [result] = await importDiscoveredSources(notebookId, {
    urls: [url],
    discoverQuery,
    origin: origin === "discovered" ? "discovered" : "url",
  });

  if (!result?.success) {
    return { error: result?.error ?? "Failed to import URL." };
  }

  revalidateNotebookDocuments(notebookId);
  return { success: true };
};

export type ImportDiscoveredSourceItemResult = {
  url: string;
  success: boolean;
  error?: string;
};

export const importDiscoveredSources = async (
  notebookId: string,
  input: {
    urls: string[];
    discoverQuery?: string;
    origin?: "url" | "discovered";
    fallbackByUrl?: Record<string, { title?: string; snippet?: string }>;
  },
): Promise<ImportDiscoveredSourceItemResult[]> => {
  const { urls, discoverQuery, origin = "discovered", fallbackByUrl = {} } = input;

  const results = await Promise.all(
    urls.map(async (url) => {
      const result = await importSourceFromUrl({
        notebookId,
        url,
        origin,
        discoverQuery,
        fallback: fallbackByUrl[normalizeSourceUrl(url)],
      });

      if ("error" in result) {
        return { url, success: false, error: result.error };
      }

      after(async () => {
        await ingestDocument(result.documentId);
        revalidateNotebookDocuments(notebookId);
      });

      return { url, success: true };
    }),
  );

  revalidateNotebookDocuments(notebookId);
  return results;
};

export const discoverSources = async (
  notebookId: string,
  _prevState: DiscoverActionState,
  formData: FormData,
): Promise<DiscoverActionState> => {
  if (!hasTavilyEnv()) {
    return { error: "TAVILY_API_KEY is not configured." };
  }

  const parsed = discoverSourcesInputSchema.safeParse({
    notebookId,
    query: formData.get("query"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid discover query." };
  }

  const notebook = await getNotebookById(notebookId);

  if (!notebook) {
    return { error: "Notebook not found." };
  }

  try {
    const result = await runDiscoverSources({
      query: parsed.data.query,
      notebookTitle: notebook.title,
    });

    return {
      query: result.query,
      candidates: result.candidates,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Source discovery failed.";
    return { error: message };
  }
};

export const retryDocumentIngest = async (
  _prevState: DocumentActionState,
  formData: FormData,
): Promise<DocumentActionState> => {
  const parsed = retryDocumentInputSchema.safeParse({
    documentId: formData.get("documentId"),
    notebookId: formData.get("notebookId"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const { documentId, notebookId } = parsed.data;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be logged in to retry ingest." };
  }

  const { data: document, error: documentError } = await supabase
    .from("documents")
    .select("id, status")
    .eq("id", documentId)
    .eq("notebook_id", notebookId)
    .maybeSingle();

  if (documentError) {
    return { error: documentError.message };
  }

  if (!document) {
    return { error: "Document not found." };
  }

  if (document.status !== "failed") {
    return { error: "Only failed sources can be retried." };
  }

  const { error: clearChunksError } = await supabase
    .from("document_chunks")
    .delete()
    .eq("document_id", documentId);

  if (clearChunksError) {
    return { error: clearChunksError.message };
  }

  await updateDocumentStatus(documentId, "pending", { clearError: true });

  after(async () => {
    await ingestDocument(documentId);
    revalidateNotebookDocuments(notebookId);
  });

  revalidateNotebookDocuments(notebookId);
  return { success: true };
};

export const deleteDocument = async (
  _prevState: DocumentActionState,
  formData: FormData,
): Promise<DocumentActionState> => {
  const parsed = deleteDocumentInputSchema.safeParse({
    documentId: formData.get("documentId"),
    notebookId: formData.get("notebookId"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const { documentId, notebookId } = parsed.data;
  const supabase = await createClient();
  const { data: document, error: documentError } = await supabase
    .from("documents")
    .select("storage_path")
    .eq("id", documentId)
    .eq("notebook_id", notebookId)
    .maybeSingle();

  if (documentError) {
    return { error: documentError.message };
  }

  if (!document) {
    return { error: "Document not found." };
  }

  const { error: storageError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .remove([document.storage_path]);

  if (storageError) {
    return { error: storageError.message };
  }

  const { error: deleteError } = await supabase
    .from("documents")
    .delete()
    .eq("id", documentId);

  if (deleteError) {
    return { error: deleteError.message };
  }

  revalidateNotebookDocuments(notebookId);
  return { success: true };
};

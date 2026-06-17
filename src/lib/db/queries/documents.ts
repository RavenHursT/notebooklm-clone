import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export type Document = Database["nlm"]["Tables"]["documents"]["Row"];

export const listDocumentsForNotebook = async (
  notebookId: string,
): Promise<Document[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .eq("notebook_id", notebookId)
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return data ?? [];
};

export const getDocumentById = async (documentId: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .eq("id", documentId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
};

export const findDocumentBySourceUrl = async (notebookId: string, sourceUrl: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .eq("notebook_id", notebookId)
    .filter("metadata->>source_url", "eq", sourceUrl)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
};

export const updateDocumentStatus = async (
  documentId: string,
  status: Document["status"],
  options?: {
    summary?: string;
    metadata?: Record<string, unknown>;
    error?: string;
    clearError?: boolean;
  },
) => {
  const supabase = await createClient();
  const existing = await getDocumentById(documentId);
  const existingMetadata =
    typeof existing?.metadata === "object" && existing.metadata !== null
      ? existing.metadata
      : {};
  const mergedMetadata = {
    ...existingMetadata,
    ...(options?.metadata ?? {}),
  };

  if (options?.clearError) {
    delete (mergedMetadata as Record<string, unknown>).error;
  }

  if (options?.error) {
    (mergedMetadata as Record<string, unknown>).error = options.error;
  }

  const payload: Database["nlm"]["Tables"]["documents"]["Update"] = {
    status,
    summary: options?.summary ?? existing?.summary ?? null,
    metadata: mergedMetadata as Document["metadata"],
  };

  const { error } = await supabase
    .from("documents")
    .update(payload)
    .eq("id", documentId);

  if (error) {
    throw error;
  }
};

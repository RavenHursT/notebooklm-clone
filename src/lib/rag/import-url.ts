import { randomUUID } from "crypto";

import type { SourceOrigin } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";
import { STORAGE_BUCKET } from "@/lib/rag/constants";
import {
  buildImportedFileName,
  fetchAndExtractUrl,
  normalizeSourceUrl,
  type FetchUrlFallback,
} from "@/lib/rag/fetch-url";

import { findDocumentBySourceUrl } from "@/lib/db/queries/documents";

export type ImportSourceResult =
  | { success: true; documentId: string }
  | { error: string };

export const importSourceFromUrl = async ({
  notebookId,
  url,
  origin,
  discoverQuery,
  fallback,
}: {
  notebookId: string;
  url: string;
  origin: SourceOrigin;
  discoverQuery?: string;
  fallback?: FetchUrlFallback;
}): Promise<ImportSourceResult> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be logged in to import sources." };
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

  const normalizedUrl = normalizeSourceUrl(url);
  const existingDocument = await findDocumentBySourceUrl(notebookId, normalizedUrl);

  if (existingDocument) {
    return { error: "This URL is already in the notebook." };
  }

  let extractedPage;

  try {
    extractedPage = await fetchAndExtractUrl(normalizedUrl, fallback);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to import URL.";
    return { error: message };
  }

  const documentId = randomUUID();
  const fileName = buildImportedFileName(extractedPage.title, extractedPage.sourceUrl);
  const storagePath = `${user.id}/${notebookId}/${documentId}/${fileName}`;
  const fileBuffer = Buffer.from(extractedPage.text, "utf-8");
  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, fileBuffer, {
      contentType: "text/plain",
      upsert: false,
    });

  if (uploadError) {
    return { error: uploadError.message };
  }

  const metadata = {
    origin,
    source_url: extractedPage.sourceUrl,
    ...(discoverQuery ? { discover_query: discoverQuery } : {}),
  };

  const { error: insertError } = await supabase.from("documents").insert({
    id: documentId,
    notebook_id: notebookId,
    name: fileName,
    mime_type: "text/plain",
    storage_path: storagePath,
    status: "pending",
    metadata,
  });

  if (insertError) {
    await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
    return { error: insertError.message };
  }

  return { success: true, documentId };
};

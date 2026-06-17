import {
  embedTexts,
  formatEmbeddingForPgvector,
  generateDocumentSummary,
} from "@/lib/ai/openrouter";
import { hasOpenRouterEnv } from "@/lib/ai/models";
import { getDocumentById, updateDocumentStatus } from "@/lib/db/queries/documents";
import { createClient } from "@/lib/supabase/server";

import { chunkText } from "./chunk-text";
import { EMBEDDING_BATCH_SIZE, STORAGE_BUCKET } from "./constants";
import { parseDocument } from "./parse-document";

const insertDocumentChunks = async (
  documentId: string,
  chunks: Awaited<ReturnType<typeof chunkText>>,
  embeddings: number[][],
) => {
  const supabase = await createClient();
  const rows = chunks.map((chunk, index) => ({
    document_id: documentId,
    content: chunk.content,
    embedding: formatEmbeddingForPgvector(embeddings[index] ?? []),
    metadata: chunk.metadata,
  }));

  const { error } = await supabase.from("document_chunks").insert(rows);

  if (error) {
    throw error;
  }
};

export const ingestDocument = async (documentId: string) => {
  const document = await getDocumentById(documentId);

  if (!document) {
    throw new Error("Document not found.");
  }

  if (!hasOpenRouterEnv()) {
    await updateDocumentStatus(documentId, "failed", {
      error: "OPENROUTER_API_KEY is not configured.",
    });
    return;
  }

  await updateDocumentStatus(documentId, "processing");

  try {
    const supabase = await createClient();
    const { data: fileData, error: downloadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .download(document.storage_path);

    if (downloadError || !fileData) {
      throw downloadError ?? new Error("Failed to download document from storage.");
    }

    const buffer = Buffer.from(await fileData.arrayBuffer());
    const parsed = await parseDocument(buffer, document.mime_type);
    const normalizedText = parsed.text.trim();

    if (!normalizedText) {
      throw new Error("Document did not contain any readable text.");
    }

    const chunks = await chunkText(normalizedText);

    if (chunks.length === 0) {
      throw new Error("Document did not produce any chunks.");
    }

    const embeddings: number[][] = [];

    for (let index = 0; index < chunks.length; index += EMBEDDING_BATCH_SIZE) {
      const batch = chunks.slice(index, index + EMBEDDING_BATCH_SIZE);
      const batchEmbeddings = await embedTexts(batch.map(({ content }) => content));
      embeddings.push(...batchEmbeddings);
    }

    await insertDocumentChunks(documentId, chunks, embeddings);

    const { summary, keywords } = await generateDocumentSummary(
      normalizedText,
      document.name,
    );

    await updateDocumentStatus(documentId, "ready", {
      summary,
      metadata: {
        ...(typeof document.metadata === "object" && document.metadata !== null
          ? document.metadata
          : {}),
        ...parsed.metadata,
        keywords,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Document processing failed.";

    await updateDocumentStatus(documentId, "failed", {
      error: message,
    });
  }
};

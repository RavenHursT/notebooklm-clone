import { embedTexts, formatEmbeddingForPgvector } from "@/lib/ai/openrouter";
import { createClient } from "@/lib/supabase/server";
import type { Citation } from "@/lib/schemas";

export type RetrievedChunk = {
  id: string;
  documentId: string;
  documentName: string;
  content: string;
  chunkIndex: number;
  similarity: number;
};

const DEFAULT_MATCH_COUNT = 5;
const DEFAULT_MATCH_THRESHOLD = 0.25;

export const retrieveDocumentChunks = async (
  notebookId: string,
  query: string,
  matchCount = DEFAULT_MATCH_COUNT,
  matchThreshold = DEFAULT_MATCH_THRESHOLD,
): Promise<RetrievedChunk[]> => {
  const [embedding] = await embedTexts([query]);
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("match_document_chunks", {
    query_embedding: formatEmbeddingForPgvector(embedding),
    p_notebook_id: notebookId,
    match_count: matchCount,
    match_threshold: matchThreshold,
  });

  if (error) {
    throw error;
  }

  return (data ?? []).map((row) => {
    const metadata =
      row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
        ? (row.metadata as Record<string, unknown>)
        : {};
    const chunkIndex =
      typeof metadata.chunk_index === "number" ? metadata.chunk_index : 0;

    return {
      id: row.id,
      documentId: row.document_id,
      documentName: row.document_name,
      content: row.content,
      chunkIndex,
      similarity: row.similarity,
    };
  });
};

export const chunksToCitations = (chunks: RetrievedChunk[]): Citation[] =>
  chunks.map(({ id, documentId, documentName, content, similarity }) => ({
    chunkId: id,
    documentId,
    documentName,
    content,
    similarity,
  }));

export const buildContextFromChunks = (chunks: RetrievedChunk[]) =>
  chunks
    .map(
      (chunk) =>
        `[source: ${chunk.documentName}#${chunk.chunkIndex}]\n${chunk.content}`,
    )
    .join("\n\n");

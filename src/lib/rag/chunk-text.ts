import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

import { CHUNK_OVERLAP, CHUNK_SIZE } from "./constants";

export type TextChunk = {
  content: string;
  metadata: {
    chunk_index: number;
  };
};

export const chunkText = async (text: string): Promise<TextChunk[]> => {
  const normalizedText = text.trim();

  if (!normalizedText) {
    return [];
  }

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: CHUNK_SIZE,
    chunkOverlap: CHUNK_OVERLAP,
  });
  const documents = await splitter.createDocuments([normalizedText]);

  return documents.map((document, chunkIndex) => ({
    content: document.pageContent,
    metadata: {
      chunk_index: chunkIndex,
    },
  }));
};

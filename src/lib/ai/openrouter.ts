import { z } from "zod";

import { EMBEDDING_DIMENSION, getOpenRouterModels } from "./models";
import { openRouterChatCompletion, openRouterFetch } from "./openrouter-client";

const embeddingsResponseSchema = z.object({
  data: z.array(
    z.object({
      embedding: z.array(z.number()),
      index: z.number(),
    }),
  ),
});

export const embedTexts = async (texts: string[]): Promise<number[][]> => {
  if (texts.length === 0) {
    return [];
  }

  const { embed } = getOpenRouterModels();
  const payload = await openRouterFetch("/embeddings", {
    model: embed,
    input: texts,
  });

  const parsed = embeddingsResponseSchema.safeParse(payload);

  if (!parsed.success) {
    throw new Error("OpenRouter returned an invalid embeddings response.");
  }

  const embeddings = [...parsed.data.data]
    .sort((left, right) => left.index - right.index)
    .map(({ embedding }) => {
      if (embedding.length !== EMBEDDING_DIMENSION) {
        throw new Error(
          `Unexpected embedding dimension ${embedding.length}; expected ${EMBEDDING_DIMENSION}.`,
        );
      }

      return embedding;
    });

  return embeddings;
};

const documentSummarySchema = z.object({
  summary: z.string(),
  keywords: z.array(z.string()),
});

const parseSummaryJson = (content: string) => {
  try {
    const parsed = documentSummarySchema.safeParse(JSON.parse(content));

    if (!parsed.success) {
      throw new Error("OpenRouter returned summary JSON in an unexpected format.");
    }

    return parsed.data;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to parse summary JSON from OpenRouter.";

    throw new Error(message);
  }
};

export const generateDocumentSummary = async (text: string, documentName: string) => {
  const { ingest } = getOpenRouterModels();
  const excerpt = text.slice(0, 12_000);
  const content = await openRouterChatCompletion({
    model: ingest,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "user",
        content: `Summarize the document "${documentName}" in 2-3 sentences and extract up to 5 keywords. Return JSON: {"summary":"...","keywords":["..."]}.\n\n${excerpt}`,
      },
    ],
  });

  return parseSummaryJson(content);
};

export const formatEmbeddingForPgvector = (embedding: number[]) =>
  `[${embedding.join(",")}]`;

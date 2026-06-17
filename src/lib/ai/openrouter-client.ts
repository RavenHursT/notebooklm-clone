import Bottleneck from "bottleneck";
import { z } from "zod";

import { getIngestModelChain, getOpenRouterModels, hasOpenRouterEnv } from "./models";

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
const RATE_LIMIT_PATTERN = /rate.?limit|429|too many requests/i;
const RETRY_BASE_MS = 2000;
const MAX_RETRIES = 1;

export class OpenRouterRequestError extends Error {
  readonly status: number;

  readonly responseBody: string;

  readonly retryAfterMs: number | null;

  constructor(status: number, responseBody: string, retryAfterHeader: string | null) {
    super(`OpenRouter request failed (${status}): ${responseBody}`);
    this.name = "OpenRouterRequestError";
    this.status = status;
    this.responseBody = responseBody;
    this.retryAfterMs = parseRetryAfterMs(retryAfterHeader, responseBody);
  }
}

export class OpenRouterCompletionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OpenRouterCompletionError";
  }
}

export const isRateLimitError = (error: unknown) =>
  error instanceof OpenRouterRequestError
    ? error.status === 429
    : error instanceof Error && RATE_LIMIT_PATTERN.test(error.message);

export const isRetryableOpenRouterError = (error: unknown) =>
  isRateLimitError(error) || error instanceof OpenRouterCompletionError;

const parseRetryAfterMs = (header: string | null, body: string) => {
  if (header) {
    const numericValue = Number.parseInt(header, 10);
    if (Number.isFinite(numericValue)) {
      return numericValue * 1000;
    }
  }

  const bodyMatch = body.match(/"retry_after_seconds(?:_raw)?"\s*:\s*(\d+)/);
  return bodyMatch ? Number(bodyMatch[1]) * 1000 : null;
};

const getOpenRouterApiKey = () => {
  if (!hasOpenRouterEnv()) {
    throw new Error("OPENROUTER_API_KEY is not configured.");
  }

  return process.env.OPENROUTER_API_KEY as string;
};

const openRouterLimiter = new Bottleneck({
  maxConcurrent: 3,
  minTime: 2000,
});

openRouterLimiter.on("failed", (error, jobInfo) => {
  if (!isRateLimitError(error)) {
    return;
  }

  if (jobInfo.retryCount >= MAX_RETRIES) {
    return;
  }

  const retryAfterMs =
    error instanceof OpenRouterRequestError && error.retryAfterMs !== null
      ? error.retryAfterMs
      : RETRY_BASE_MS * 2 ** jobInfo.retryCount;

  return retryAfterMs;
});

const getModelChain = (primaryModel: string) => {
  const { fallback } = getOpenRouterModels();
  return primaryModel === fallback ? [primaryModel] : [primaryModel, fallback];
};

const chatCompletionResponseSchema = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({
          content: z.string().nullable().optional(),
        }),
      }),
    )
    .optional(),
  error: z
    .object({
      message: z.string(),
      code: z.union([z.number(), z.string()]).optional(),
    })
    .optional(),
});

export const parseChatCompletionContent = (payload: unknown) => {
  const parsed = chatCompletionResponseSchema.safeParse(payload);

  if (!parsed.success) {
    throw new OpenRouterCompletionError(
      "OpenRouter returned an invalid chat completion response.",
    );
  }

  const { choices, error } = parsed.data;

  if (error) {
    throw new OpenRouterCompletionError(
      `OpenRouter completion error${error.code ? ` (${error.code})` : ""}: ${error.message}`,
    );
  }

  const content = choices?.[0]?.message?.content?.trim();

  if (!content) {
    throw new OpenRouterCompletionError(
      "OpenRouter returned an empty chat completion response.",
    );
  }

  return content;
};

const performFetch = async (path: string, body: Record<string, unknown>) => {
  const response = await fetch(`${OPENROUTER_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getOpenRouterApiKey()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new OpenRouterRequestError(
      response.status,
      errorText,
      response.headers.get("retry-after"),
    );
  }

  return response.json();
};

export const openRouterFetch = async (path: string, body: Record<string, unknown>) => {
  const { model, ...rest } = body;
  const primaryModel = typeof model === "string" ? model : "";
  const models = getModelChain(primaryModel);
  let lastError: unknown;

  for (let index = 0; index < models.length; index += 1) {
    const currentModel = models[index];

    try {
      return await openRouterLimiter.schedule(() =>
        performFetch(path, { ...rest, model: currentModel }),
      );
    } catch (error) {
      lastError = error;

      const hasNextModel = index < models.length - 1;
      if (!hasNextModel || !isRateLimitError(error)) {
        throw error;
      }
    }
  }

  throw lastError;
};

export const openRouterChatCompletion = async (body: Record<string, unknown>) => {
  const { model, ...rest } = body;
  const primaryModel = typeof model === "string" ? model : getIngestModelChain()[0];
  const models = primaryModel
    ? [...new Set([primaryModel, ...getIngestModelChain()])]
    : getIngestModelChain();
  let lastError: unknown;

  for (let index = 0; index < models.length; index += 1) {
    const currentModel = models[index];

    try {
      const payload = await openRouterLimiter.schedule(() =>
        performFetch("/chat/completions", { ...rest, model: currentModel }),
      );

      return parseChatCompletionContent(payload);
    } catch (error) {
      lastError = error;

      const hasNextModel = index < models.length - 1;
      if (!hasNextModel || !isRetryableOpenRouterError(error)) {
        throw error;
      }
    }
  }

  throw lastError;
};

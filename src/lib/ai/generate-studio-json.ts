import { z } from "zod";

import { getOpenRouterModels, getStudioModelChain } from "./models";
import {
  OpenRouterCompletionError,
  isRetryableOpenRouterError,
  parseChatCompletionContent,
} from "./openrouter-client";

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

const extractJsonFromModelResponse = (content: string) => {
  const trimmed = content.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch?.[1]?.trim() ?? trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    throw new OpenRouterCompletionError("OpenRouter response did not contain a JSON object.");
  }

  return JSON.parse(candidate.slice(start, end + 1));
};

const parseStructuredResponse = <T>(content: string, schema: z.ZodType<T>) => {
  const parsed = schema.safeParse(extractJsonFromModelResponse(content));

  if (!parsed.success) {
    throw new OpenRouterCompletionError("OpenRouter returned JSON in an unexpected format.");
  }

  return parsed.data;
};

const performStudioFetch = async (body: Record<string, unknown>) => {
  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured.");
  }

  const response = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenRouter request failed (${response.status}): ${errorText}`);
  }

  return response.json();
};

export const generateStudioJson = async <T>(
  prompt: string,
  schema: z.ZodType<T>,
  options?: { feedback?: string | null },
) => {
  const models = getStudioModelChain();
  const feedbackSuffix = options?.feedback
    ? `\n\nFix these issues from the prior attempt:\n${options.feedback}`
    : "";
  const userPrompt = `${prompt}${feedbackSuffix}\n\nReturn one valid JSON object only.`;
  let lastError: unknown;

  for (let index = 0; index < models.length; index += 1) {
    const currentModel = models[index];

    try {
      const payload = await performStudioFetch({
        model: currentModel,
        response_format: { type: "json_object" },
        plugins: [{ id: "response-healing" }],
        messages: [{ role: "user", content: userPrompt }],
      });

      return parseStructuredResponse(parseChatCompletionContent(payload), schema);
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

const critiqueResponseSchema = z.object({
  passed: z.boolean(),
  feedback: z.string(),
});

export const critiqueStudioArtifact = async (context: string, artifactJson: string) => {
  const { critique } = getOpenRouterModels();
  const payload = await performStudioFetch({
    model: critique,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "user",
        content: `You verify whether an artifact is grounded in source context. Return JSON {"passed":boolean,"feedback":"..."}. passed=true only if every factual claim is supported by the context.\n\nContext:\n${context}\n\nArtifact:\n${artifactJson}`,
      },
    ],
  });

  return parseStructuredResponse(parseChatCompletionContent(payload), critiqueResponseSchema);
};

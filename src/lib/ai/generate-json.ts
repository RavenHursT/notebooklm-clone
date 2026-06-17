import { z } from "zod";

import { getOpenRouterModels } from "./models";
import { openRouterChatCompletion } from "./openrouter-client";

const extractJsonFromModelResponse = (content: string) => {
  const trimmed = content.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch?.[1]?.trim() ?? trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    throw new Error("OpenRouter response did not contain a JSON object.");
  }

  return JSON.parse(candidate.slice(start, end + 1));
};

const parseStructuredResponse = <T>(content: string, schema: z.ZodType<T>) => {
  const parsed = schema.safeParse(extractJsonFromModelResponse(content));

  if (!parsed.success) {
    throw new Error("OpenRouter returned JSON in an unexpected format.");
  }

  return parsed.data;
};

export const generateStructuredJson = async <T>(
  prompt: string,
  schema: z.ZodType<T>,
) => {
  const { ingest } = getOpenRouterModels();
  const requestCompletion = (userPrompt: string) =>
    openRouterChatCompletion({
      model: ingest,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: userPrompt }],
    });

  try {
    return parseStructuredResponse(await requestCompletion(prompt), schema);
  } catch (firstError) {
    try {
      return parseStructuredResponse(
        await requestCompletion(
          `${prompt}\n\nReturn one valid JSON object only. Do not include markdown fences or commentary.`,
        ),
        schema,
      );
    } catch {
      const message =
        firstError instanceof Error
          ? firstError.message
          : "Failed to parse JSON from OpenRouter.";

      throw new Error(message);
    }
  }
};

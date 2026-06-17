import { z } from "zod";

import { getOpenRouterModels } from "./models";
import { openRouterChatCompletion } from "./openrouter-client";

export const generateStructuredJson = async <T>(
  prompt: string,
  schema: z.ZodType<T>,
) => {
  const { ingest } = getOpenRouterModels();
  const content = await openRouterChatCompletion({
    model: ingest,
    response_format: { type: "json_object" },
    messages: [{ role: "user", content: prompt }],
  });

  try {
    const parsed = schema.safeParse(JSON.parse(content));

    if (!parsed.success) {
      throw new Error("OpenRouter returned JSON in an unexpected format.");
    }

    return parsed.data;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to parse JSON from OpenRouter.";

    throw new Error(message);
  }
};

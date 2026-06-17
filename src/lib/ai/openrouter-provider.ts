import { createOpenAI } from "@ai-sdk/openai";

import { getOpenRouterModels, hasOpenRouterEnv } from "./models";

export const getOpenRouterProvider = () => {
  if (!hasOpenRouterEnv()) {
    throw new Error("OPENROUTER_API_KEY is not configured.");
  }

  return createOpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: process.env.OPENROUTER_API_KEY,
  });
};

export const getChatModel = () => {
  const { chat } = getOpenRouterModels();
  const provider = getOpenRouterProvider();

  return provider.chat(chat);
};

export const getChatFallbackModel = () => {
  const { chatFallback } = getOpenRouterModels();
  const provider = getOpenRouterProvider();

  return provider.chat(chatFallback);
};

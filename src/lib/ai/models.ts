export const EMBEDDING_DIMENSION = 2048;

export const getOpenRouterModels = () => ({
  embed: process.env.OPENROUTER_EMBED_MODEL ?? "nvidia/llama-nemotron-embed-vl-1b-v2:free",
  ingest: process.env.OPENROUTER_INGEST_MODEL ?? "openai/gpt-oss-120b:free",
  chat: process.env.OPENROUTER_CHAT_MODEL ?? "openai/gpt-oss-120b:free",
  chatFallback:
    process.env.OPENROUTER_CHAT_MODEL_FALLBACK ?? "google/gemma-4-26b-a4b-it:free",
  studio: process.env.OPENROUTER_STUDIO_MODEL ?? "openai/gpt-oss-120b:free",
  studioFallback:
    process.env.OPENROUTER_STUDIO_MODEL_FALLBACK ?? "nex-agi/nex-n2-pro:free",
  critique: process.env.OPENROUTER_CRITIQUE_MODEL ?? "openai/gpt-oss-20b:free",
  fallback: process.env.OPENROUTER_MODEL_FALLBACK ?? "openrouter/free",
});

export const getChatModelChain = () => {
  const { chat, chatFallback, fallback } = getOpenRouterModels();

  return [...new Set([chat, chatFallback, fallback])];
};

export const getStudioModelChain = () => {
  const { studio, studioFallback, fallback } = getOpenRouterModels();

  return [...new Set([studio, studioFallback, fallback])];
};

export const getIngestModelChain = () => {
  const { ingest, chatFallback, fallback } = getOpenRouterModels();

  return [...new Set([ingest, chatFallback, fallback])];
};

export const hasOpenRouterEnv = () =>
  Boolean(process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_API_KEY.length > 0);

export const hasTavilyEnv = () =>
  Boolean(process.env.TAVILY_API_KEY && process.env.TAVILY_API_KEY.length > 0);

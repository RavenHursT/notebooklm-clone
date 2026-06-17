import { tavily } from "@tavily/core";

import { hasTavilyEnv } from "@/lib/ai/models";

export type TavilySearchResult = {
  title: string;
  url: string;
  snippet: string;
};

const getTavilyClient = () => {
  if (!hasTavilyEnv()) {
    throw new Error("TAVILY_API_KEY is not configured.");
  }

  return tavily({ apiKey: process.env.TAVILY_API_KEY as string });
};

export const searchWeb = async (query: string): Promise<TavilySearchResult[]> => {
  const client = getTavilyClient();
  const response = await client.search(query, {
    searchDepth: "basic",
    maxResults: 8,
    includeAnswer: false,
  });

  return (response.results ?? []).map((result) => ({
    title: result.title || result.url,
    url: result.url,
    snippet: result.content?.slice(0, 500) ?? "",
  }));
};

export const extractUrlContent = async (url: string) => {
  const client = getTavilyClient();
  const response = await client.extract([url], {
    format: "text",
    extractDepth: "advanced",
  });
  const result = response.results[0];
  const rawContent = result?.rawContent?.trim();

  if (!rawContent) {
    throw new Error("Tavily could not extract content from this URL.");
  }

  return {
    title: result.title?.trim() || new URL(url).hostname,
    text: rawContent,
  };
};

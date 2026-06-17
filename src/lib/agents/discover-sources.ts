import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { z } from "zod";

import { generateStructuredJson } from "@/lib/ai/generate-json";
import { hasOpenRouterEnv } from "@/lib/ai/models";
import {
  discoverSourcesResultSchema,
  type DiscoverSourcesResult,
  type DiscoveredSourceCandidate,
} from "@/lib/schemas";
import { searchWeb, type TavilySearchResult } from "@/lib/search/tavily";

type DiscoverSourcesInput = {
  query: string;
  notebookTitle: string;
};

const DiscoverState = Annotation.Root({
  query: Annotation<string>,
  notebookTitle: Annotation<string>,
  refinedQuery: Annotation<string>,
  searchResults: Annotation<TavilySearchResult[]>,
  candidates: Annotation<DiscoveredSourceCandidate[]>,
});

const rankResponseSchema = z.object({
  candidates: z.array(
    z.object({
      url: z.string(),
      relevanceScore: z.number().min(0).max(1),
    }),
  ),
});

const refineQuery = async (state: typeof DiscoverState.State) => {
  if (!hasOpenRouterEnv()) {
    return { refinedQuery: state.query };
  }

  const response = await generateStructuredJson(
    `Rewrite this source-discovery query for web search. Notebook title: "${state.notebookTitle}". Original query: "${state.query}". Return JSON: {"query":"..."}`,
    z.object({ query: z.string() }),
  );

  return { refinedQuery: response.query.trim() || state.query };
};

const searchWebNode = async (state: typeof DiscoverState.State) => {
  const searchResults = await searchWeb(state.refinedQuery || state.query);

  return { searchResults };
};

const rankResults = async (state: typeof DiscoverState.State) => {
  if (state.searchResults.length === 0) {
    return { candidates: [] };
  }

  if (!hasOpenRouterEnv()) {
    return {
      candidates: state.searchResults.map((result) => ({
        title: result.title,
        url: result.url,
        snippet: result.snippet,
        relevanceScore: 0.5,
      })),
    };
  }

  const response = await generateStructuredJson(
    `Rank these web results for notebook "${state.notebookTitle}" and query "${state.query}". Return JSON {"candidates":[{"url":"...","relevanceScore":0.0}]}. Results:\n${state.searchResults
      .map(
        (result, index) =>
          `${index + 1}. ${result.title}\nURL: ${result.url}\nSnippet: ${result.snippet}`,
      )
      .join("\n\n")}`,
    rankResponseSchema,
  );

  const scoreByUrl = new Map(
    response.candidates.map(({ url, relevanceScore }) => [url, relevanceScore]),
  );

  const candidates = state.searchResults
    .map((result) => ({
      title: result.title,
      url: result.url,
      snippet: result.snippet,
      relevanceScore: scoreByUrl.get(result.url) ?? 0.3,
    }))
    .sort((left, right) => right.relevanceScore - left.relevanceScore);

  return { candidates };
};

const discoverGraph = new StateGraph(DiscoverState)
  .addNode("refine_query", refineQuery)
  .addNode("search_web", searchWebNode)
  .addNode("rank_results", rankResults)
  .addEdge(START, "refine_query")
  .addEdge("refine_query", "search_web")
  .addEdge("search_web", "rank_results")
  .addEdge("rank_results", END)
  .compile();

export const runDiscoverSources = async ({
  query,
  notebookTitle,
}: DiscoverSourcesInput): Promise<DiscoverSourcesResult> => {
  const result = await discoverGraph.invoke({
    query,
    notebookTitle,
    refinedQuery: query,
    searchResults: [],
    candidates: [],
  });

  return discoverSourcesResultSchema.parse({
    query: result.refinedQuery || query,
    candidates: result.candidates,
  });
};

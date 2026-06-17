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
  rankings: z.array(
    z.object({
      index: z.number().int().min(1),
      relevanceScore: z.number().min(0).max(1),
    }),
  ),
});

const buildFallbackCandidates = (searchResults: TavilySearchResult[]) =>
  searchResults.map((result) => ({
    title: result.title,
    url: result.url,
    snippet: result.snippet,
    relevanceScore: 0.5,
  }));

const refineQuery = async (state: typeof DiscoverState.State) => {
  if (!hasOpenRouterEnv()) {
    return { refinedQuery: state.query };
  }

  try {
    const response = await generateStructuredJson(
      `Rewrite the query field for web source discovery. Input: ${JSON.stringify({
        notebookTitle: state.notebookTitle,
        query: state.query,
      })}. Return JSON: {"query":"..."}`,
      z.object({ query: z.string() }),
    );

    return { refinedQuery: response.query.trim() || state.query };
  } catch {
    return { refinedQuery: state.query };
  }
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
    return { candidates: buildFallbackCandidates(state.searchResults) };
  }

  try {
    const response = await generateStructuredJson(
      `Rank these web results by 1-based index for notebook ${JSON.stringify(state.notebookTitle)} and query ${JSON.stringify(state.query)}. Return JSON {"rankings":[{"index":1,"relevanceScore":0.0}]}. Include every index once. Results:\n${state.searchResults
        .map(
          (result, index) =>
            `${index + 1}. ${result.title.slice(0, 120)}\nURL: ${result.url}`,
        )
        .join("\n\n")}`,
      rankResponseSchema,
    );

    const scoreByIndex = new Map(
      response.rankings.map(({ index, relevanceScore }) => [index, relevanceScore]),
    );

    const candidates = state.searchResults
      .map((result, index) => ({
        title: result.title,
        url: result.url,
        snippet: result.snippet,
        relevanceScore: scoreByIndex.get(index + 1) ?? 0.3,
      }))
      .sort((left, right) => right.relevanceScore - left.relevanceScore);

    return { candidates };
  } catch {
    return { candidates: buildFallbackCandidates(state.searchResults) };
  }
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

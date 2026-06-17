import { Annotation, END, START, StateGraph } from "@langchain/langgraph";

import {
  buildContextFromChunks,
  chunksToCitations,
  retrieveDocumentChunks,
  type RetrievedChunk,
} from "@/lib/rag/retrieve-chunks";
import type { Citation } from "@/lib/schemas";

const DISCOVER_QUERY_PATTERN =
  /^(?:find|discover|search for)\s+(?:sources|links|articles|papers)\s+(?:about|on|for)\s+(.+)$/i;

export type ChatAgentInput = {
  notebookId: string;
  question: string;
  notebookTitle: string;
};

export type ChatAgentResult =
  | {
      kind: "discover";
      query: string;
    }
  | {
      kind: "answer";
      question: string;
      chunks: RetrievedChunk[];
      citations: Citation[];
      context: string;
      hasRelevantContext: boolean;
      systemPrompt: string;
    };

const ChatState = Annotation.Root({
  notebookId: Annotation<string>,
  notebookTitle: Annotation<string>,
  question: Annotation<string>,
  discoverQuery: Annotation<string | null>,
  chunks: Annotation<RetrievedChunk[]>,
  citations: Annotation<Citation[]>,
  context: Annotation<string>,
  hasRelevantContext: Annotation<boolean>,
});

const detectDiscoverIntent = async (state: typeof ChatState.State) => {
  const match = state.question.trim().match(DISCOVER_QUERY_PATTERN);

  return {
    discoverQuery: match?.[1]?.trim() ?? null,
  };
};

const retrieveChunks = async (state: typeof ChatState.State) => {
  const chunks = await retrieveDocumentChunks(state.notebookId, state.question);
  const citations = chunksToCitations(chunks);
  const context = buildContextFromChunks(chunks);
  const hasRelevantContext = chunks.length > 0;

  return {
    chunks,
    citations,
    context,
    hasRelevantContext,
  };
};

const chatGraph = new StateGraph(ChatState)
  .addNode("detectDiscoverIntent", detectDiscoverIntent)
  .addNode("retrieveChunks", retrieveChunks)
  .addEdge(START, "detectDiscoverIntent")
  .addConditionalEdges("detectDiscoverIntent", (state) =>
    state.discoverQuery ? END : "retrieveChunks",
  )
  .addEdge("retrieveChunks", END);

const compiledChatGraph = chatGraph.compile();

const buildSystemPrompt = (
  question: string,
  context: string,
  hasRelevantContext: boolean,
) => {
  if (!hasRelevantContext) {
    return `You are a grounded research assistant for a notebook workspace. The user asked: "${question}". No relevant source chunks were retrieved from their notebook. Refuse gracefully and explain that you could not find relevant information in their sources. Do not invent facts.`;
  }

  return `You are a grounded research assistant for a notebook workspace. Answer only from the retrieved source excerpts below. Include inline citations using the exact format [source: documentName#chunkIndex] immediately after claims drawn from a source. If the excerpts do not contain enough information, say so instead of guessing.

Retrieved sources:
${context}

User question: ${question}`;
};

export const runChatAgent = async (
  input: ChatAgentInput,
): Promise<ChatAgentResult> => {
  const result = await compiledChatGraph.invoke({
    notebookId: input.notebookId,
    notebookTitle: input.notebookTitle,
    question: input.question,
    discoverQuery: null,
    chunks: [],
    citations: [],
    context: "",
    hasRelevantContext: false,
  });

  if (result.discoverQuery) {
    return {
      kind: "discover",
      query: result.discoverQuery,
    };
  }

  return {
    kind: "answer",
    question: input.question,
    chunks: result.chunks,
    citations: result.citations,
    context: result.context,
    hasRelevantContext: result.hasRelevantContext,
    systemPrompt: buildSystemPrompt(
      input.question,
      result.context,
      result.hasRelevantContext,
    ),
  };
};

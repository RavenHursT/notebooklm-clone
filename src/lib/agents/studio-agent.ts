import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { z } from "zod";

import { critiqueStudioArtifact, generateStudioJson } from "@/lib/ai/generate-studio-json";
import { listDocumentsForNotebook } from "@/lib/db/queries/documents";
import {
  buildContextFromChunks,
  retrieveDocumentChunks,
} from "@/lib/rag/retrieve-chunks";
import {
  artifactTypeSchema,
  flashcardsArtifactSchema,
  mindMapArtifactSchema,
  quizArtifactSchema,
  reportArtifactSchema,
  summaryArtifactSchema,
} from "@/lib/schemas/studio";

export type StudioArtifactType = z.infer<typeof artifactTypeSchema>;

const MAX_GRAPH_RETRIES = 1;

const retrievalConfig: Record<
  StudioArtifactType,
  { query: string; matchCount: number; matchThreshold: number }
> = {
  summary: {
    query: "overview summary key themes main ideas",
    matchCount: 8,
    matchThreshold: 0.2,
  },
  mindmap: {
    query: "main concepts topics relationships structure",
    matchCount: 12,
    matchThreshold: 0.15,
  },
  quiz: {
    query: "important facts concepts definitions events",
    matchCount: 8,
    matchThreshold: 0.2,
  },
  flashcards: {
    query: "terms definitions concepts facts vocabulary",
    matchCount: 8,
    matchThreshold: 0.2,
  },
  report: {
    query: "comprehensive analysis themes evidence conclusions",
    matchCount: 15,
    matchThreshold: 0.15,
  },
};

const generationPrompts: Record<StudioArtifactType, string> = {
  summary:
    'Create a notebook summary JSON {"title":"","overview":"","keyPoints":[""]}. Ground every point in the provided sources.',
  mindmap:
    'Create a mind map JSON {"mermaid":""} using valid Mermaid flowchart/graph syntax grounded in the sources.',
  quiz:
    'Create a quiz JSON {"title":"","questions":[{"question":"","options":["",""],"answerIndex":0,"explanation":""}]}. Include at least 3 questions.',
  flashcards:
    'Create flashcards JSON {"title":"","cards":[{"front":"","back":""}]}. Include at least 5 cards.',
  report:
    'Create a report JSON {"title":"","markdown":""} with markdown sections and inline [source: document#chunk] citations.',
};

const getArtifactSchema = (artifactType: StudioArtifactType) => {
  const schemaMap = {
    summary: summaryArtifactSchema,
    mindmap: mindMapArtifactSchema,
    quiz: quizArtifactSchema,
    flashcards: flashcardsArtifactSchema,
    report: reportArtifactSchema,
  } as const;

  return schemaMap[artifactType];
};

const StudioState = Annotation.Root({
  notebookId: Annotation<string>,
  notebookTitle: Annotation<string>,
  artifactType: Annotation<StudioArtifactType>,
  context: Annotation<string>,
  retryCount: Annotation<number>,
  draft: Annotation<Record<string, unknown> | null>,
  validationError: Annotation<string | null>,
  critiquePassed: Annotation<boolean>,
  critiqueFeedback: Annotation<string | null>,
  error: Annotation<string | null>,
});

const buildNotebookContext = async (notebookId: string, artifactType: StudioArtifactType) => {
  const { query, matchCount, matchThreshold } = retrievalConfig[artifactType];
  const [documents, chunks] = await Promise.all([
    listDocumentsForNotebook(notebookId),
    retrieveDocumentChunks(notebookId, query, matchCount, matchThreshold),
  ]);

  const readyDocuments = documents.filter((document) => document.status === "ready");
  const summaries = readyDocuments
    .map((document) => {
      const summary = document.summary?.trim();

      return summary ? `${document.name}: ${summary}` : document.name;
    })
    .join("\n");
  const chunkContext = buildContextFromChunks(chunks);

  if (!summaries && !chunkContext) {
    return "";
  }

  return `Document summaries:\n${summaries || "None"}\n\nSource excerpts:\n${chunkContext || "None"}`;
};

const retrieveContext = async (state: typeof StudioState.State) => {
  const context = await buildNotebookContext(state.notebookId, state.artifactType);

  return context.trim()
    ? { context }
    : { error: "No ready sources found. Add and process documents before generating artifacts." };
};

const generateArtifact = async (state: typeof StudioState.State) => {
  if (state.error) {
    return {};
  }

  const schema = getArtifactSchema(state.artifactType);
  const feedback = state.critiqueFeedback ?? state.validationError;
  const prompt = `Notebook: ${JSON.stringify(state.notebookTitle)}
Artifact type: ${state.artifactType}
${generationPrompts[state.artifactType]}

Sources:
${state.context}`;

  try {
    const draft = await generateStudioJson(
      prompt,
      schema as z.ZodType<Record<string, unknown>>,
      { feedback },
    );

    return {
      draft: draft as Record<string, unknown>,
      validationError: null,
      critiqueFeedback: null,
      critiquePassed: false,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Artifact generation failed.";

    return { validationError: message, draft: null };
  }
};

const validateSchema = async (state: typeof StudioState.State) => {
  if (!state.draft) {
    return {
      validationError: state.validationError ?? "Artifact generation returned empty output.",
    };
  }

  const parsed = getArtifactSchema(state.artifactType).safeParse(state.draft);

  return parsed.success
    ? { draft: parsed.data as Record<string, unknown>, validationError: null }
    : { validationError: parsed.error.message, draft: null };
};

const critiqueArtifact = async (state: typeof StudioState.State) => {
  if (!state.draft) {
    return { critiquePassed: false, critiqueFeedback: "Missing artifact draft." };
  }

  try {
    const result = await critiqueStudioArtifact(
      state.context,
      JSON.stringify(state.draft),
    );

    return {
      critiquePassed: result.passed,
      critiqueFeedback: result.passed ? null : result.feedback,
    };
  } catch {
    return { critiquePassed: true, critiqueFeedback: null };
  }
};

const incrementRetry = async (state: typeof StudioState.State) => ({
  retryCount: state.retryCount + 1,
  critiquePassed: false,
});

const routeAfterRetrieve = (state: typeof StudioState.State) =>
  state.error ? END : "generateArtifact";

const routeAfterValidate = (state: typeof StudioState.State) => {
  if (!state.validationError) {
    return "critiqueArtifact";
  }

  return state.retryCount < MAX_GRAPH_RETRIES ? "incrementRetry" : END;
};

const routeAfterCritique = (state: typeof StudioState.State) => {
  if (state.critiquePassed) {
    return END;
  }

  return state.retryCount < MAX_GRAPH_RETRIES ? "incrementRetry" : END;
};

const studioGraph = new StateGraph(StudioState)
  .addNode("retrieveContext", retrieveContext)
  .addNode("generateArtifact", generateArtifact)
  .addNode("validateSchema", validateSchema)
  .addNode("critiqueArtifact", critiqueArtifact)
  .addNode("incrementRetry", incrementRetry)
  .addEdge(START, "retrieveContext")
  .addConditionalEdges("retrieveContext", routeAfterRetrieve)
  .addEdge("generateArtifact", "validateSchema")
  .addConditionalEdges("validateSchema", routeAfterValidate)
  .addEdge("incrementRetry", "generateArtifact")
  .addConditionalEdges("critiqueArtifact", routeAfterCritique);

const compiledStudioGraph = studioGraph.compile();

export type StudioAgentResult =
  | { success: true; payload: Record<string, unknown> }
  | { success: false; error: string };

export const runStudioAgent = async (input: {
  notebookId: string;
  notebookTitle: string;
  artifactType: StudioArtifactType;
}): Promise<StudioAgentResult> =>
  streamStudioAgent(input);

export const streamStudioAgent = async (
  input: {
    notebookId: string;
    notebookTitle: string;
    artifactType: StudioArtifactType;
  },
  onProgress?: (stage: string) => void,
): Promise<StudioAgentResult> => {
  const initialState = {
    notebookId: input.notebookId,
    notebookTitle: input.notebookTitle,
    artifactType: input.artifactType,
    context: "",
    retryCount: 0,
    draft: null as Record<string, unknown> | null,
    validationError: null as string | null,
    critiquePassed: false,
    critiqueFeedback: null as string | null,
    error: null as string | null,
  };

  let state = { ...initialState };

  const stream = await compiledStudioGraph.stream(initialState, {
    streamMode: "updates",
  });

  for await (const update of stream) {
    for (const [nodeName, stateUpdate] of Object.entries(update)) {
      onProgress?.(nodeName);
      state = {
        ...state,
        ...(stateUpdate as Partial<typeof state>),
      };
    }
  }

  if (state.error) {
    return { success: false, error: state.error };
  }

  if (state.draft && state.critiquePassed && !state.validationError) {
    return { success: true, payload: state.draft };
  }

  const error =
    state.validationError ??
    state.critiqueFeedback ??
    "Artifact generation failed validation.";

  return { success: false, error };
};

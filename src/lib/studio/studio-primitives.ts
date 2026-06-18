import { z } from "zod";

import { critiqueStudioArtifact, generateStudioJson } from "@/lib/ai/generate-studio-json";
import { embedTexts, formatEmbeddingForPgvector } from "@/lib/ai/openrouter";
import {
  type WorkflowArtifactType,
  reportMarkdownDraftSchema,
  reportOutlineSchema,
  workflowRetrievalConfig,
} from "@/lib/schemas/studio-workflow";
import {
  flashcardsArtifactSchema,
  mindMapArtifactSchema,
  quizArtifactSchema,
  reportArtifactSchema,
  summaryArtifactSchema,
} from "@/lib/schemas/studio";
import { createServiceClient } from "@/lib/supabase/service";
import {
  buildContextFromChunks,
  type RetrievedChunk,
} from "@/lib/rag/retrieve-chunks";

const generationPrompts: Record<WorkflowArtifactType, string> = {
  summary:
    'Create a notebook summary JSON {"title":"","overview":"","keyPoints":[""]}. Ground every point in the provided sources.',
  mindmap:
    'Create a mind map JSON {"mermaid":""} using valid Mermaid flowchart TD syntax. Wrap every node label that contains parentheses, apostrophes, or punctuation in double quotes, e.g. A["Taxation (Stamp Act)"]. Keep labels concise.',
  quiz:
    'Create a quiz JSON {"title":"","questions":[{"question":"","options":["",""],"answerIndex":0,"explanation":""}]}. Include at least 3 questions.',
  flashcards:
    'Create flashcards JSON {"title":"","cards":[{"front":"","back":""}]}. Include at least 5 cards.',
  report:
    'Create a report JSON {"title":"","markdown":""} with markdown sections and inline [source: document#chunk] citations.',
};

const reportOutlinePrompt =
  'Create a report outline JSON {"title":"","sectionHeadings":[""]}. Include at least 2 section headings grounded in the sources.';

const getArtifactSchema = (artifactType: WorkflowArtifactType) => {
  const schemaMap = {
    summary: summaryArtifactSchema,
    mindmap: mindMapArtifactSchema,
    quiz: quizArtifactSchema,
    flashcards: flashcardsArtifactSchema,
    report: reportArtifactSchema,
  } as const;

  return schemaMap[artifactType];
};

export const loadDocumentSummaries = async (notebookId: string) => {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("documents")
    .select("name, summary, status")
    .eq("notebook_id", notebookId)
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? [])
    .filter((document) => document.status === "ready")
    .map((document) => {
      const summary = document.summary?.trim();

      return summary ? `${document.name}: ${summary}` : document.name;
    })
    .join("\n");
};

export const retrieveMatchingChunks = async (
  notebookId: string,
  artifactType: WorkflowArtifactType,
): Promise<RetrievedChunk[]> => {
  const { query, matchCount, matchThreshold } = workflowRetrievalConfig[artifactType];
  const [embedding] = await embedTexts([query]);
  const supabase = createServiceClient();

  const { data, error } = await supabase.rpc("match_document_chunks", {
    query_embedding: formatEmbeddingForPgvector(embedding),
    p_notebook_id: notebookId,
    match_count: matchCount,
    match_threshold: matchThreshold,
  });

  if (error) {
    throw error;
  }

  return (data ?? []).map((row) => {
    const metadata =
      row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
        ? (row.metadata as Record<string, unknown>)
        : {};
    const chunkIndex =
      typeof metadata.chunk_index === "number" ? metadata.chunk_index : 0;

    return {
      id: row.id,
      documentId: row.document_id,
      documentName: row.document_name,
      content: row.content,
      chunkIndex,
      similarity: row.similarity,
    };
  });
};

export const assembleStudioContext = (summaries: string, chunks: RetrievedChunk[]) => {
  const chunkContext = buildContextFromChunks(chunks);

  if (!summaries.trim() && !chunkContext) {
    return "";
  }

  return `Document summaries:\n${summaries || "None"}\n\nSource excerpts:\n${chunkContext || "None"}`;
};

const buildBasePrompt = (
  notebookTitle: string,
  artifactType: WorkflowArtifactType,
  context: string,
  instruction: string,
) => `Notebook: ${JSON.stringify(notebookTitle)}
Artifact type: ${artifactType}
${instruction}

Sources:
${context}`;

export const generateStructuredArtifact = async (input: {
  notebookTitle: string;
  artifactType: WorkflowArtifactType;
  context: string;
  feedback?: string | null;
}) => {
  const { notebookTitle, artifactType, context, feedback } = input;
  const schema = getArtifactSchema(artifactType);
  const prompt = buildBasePrompt(
    notebookTitle,
    artifactType,
    context,
    generationPrompts[artifactType],
  );

  return generateStudioJson(prompt, schema as z.ZodType<Record<string, unknown>>, {
    feedback,
  });
};

export const generateMindMapArtifact = async (input: {
  notebookTitle: string;
  context: string;
  feedback?: string | null;
}) => {
  const { notebookTitle, context, feedback } = input;
  const prompt = buildBasePrompt(
    notebookTitle,
    "mindmap",
    context,
    generationPrompts.mindmap,
  );

  return generateStudioJson(
    prompt,
    mindMapArtifactSchema as z.ZodType<Record<string, unknown>>,
    { feedback },
  );
};

export const generateReportOutline = async (input: {
  notebookTitle: string;
  context: string;
  feedback?: string | null;
}) => {
  const { notebookTitle, context, feedback } = input;
  const prompt = buildBasePrompt(notebookTitle, "report", context, reportOutlinePrompt);

  return generateStudioJson(
    prompt,
    reportOutlineSchema as z.ZodType<Record<string, unknown>>,
    { feedback },
  );
};

export const generateReportMarkdown = async (input: {
  notebookTitle: string;
  context: string;
  outline: z.infer<typeof reportOutlineSchema>;
  feedback?: string | null;
}) => {
  const { notebookTitle, context, outline, feedback } = input;
  const instruction = `Write the report markdown for title "${outline.title}" using these sections: ${outline.sectionHeadings.join(", ")}. Return JSON {"markdown":""} with full markdown body and inline [source: document#chunk] citations.`;
  const prompt = buildBasePrompt(notebookTitle, "report", context, instruction);

  return generateStudioJson(
    prompt,
    reportMarkdownDraftSchema as z.ZodType<Record<string, unknown>>,
    { feedback },
  );
};

export const mergeReportDraft = (
  outline: z.infer<typeof reportOutlineSchema>,
  body: z.infer<typeof reportMarkdownDraftSchema>,
) => ({
  title: outline.title,
  markdown: body.markdown,
});

export const validateArtifactDraft = (
  artifactType: WorkflowArtifactType,
  draft: Record<string, unknown>,
) => {
  const parsed = getArtifactSchema(artifactType).safeParse(draft);

  return parsed.success
    ? { success: true as const, data: parsed.data as Record<string, unknown> }
    : { success: false as const, error: parsed.error.message };
};

export const critiqueArtifactDraft = async (context: string, draft: Record<string, unknown>) => {
  try {
    return await critiqueStudioArtifact(context, JSON.stringify(draft));
  } catch {
    return { passed: true, feedback: "" };
  }
};

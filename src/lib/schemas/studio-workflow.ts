import { z } from "zod";

import { artifactTypeSchema } from "@/lib/schemas/studio";

export type WorkflowArtifactType = z.infer<typeof artifactTypeSchema>;

export const artifactJobInputSchema = z.object({
  artifactId: z.uuid(),
  notebookId: z.uuid(),
  notebookTitle: z.string(),
  artifactType: artifactTypeSchema,
});

export type ArtifactJobInput = z.infer<typeof artifactJobInputSchema>;

export const reportOutlineSchema = z.object({
  title: z.string(),
  sectionHeadings: z.array(z.string()).min(2),
});

export type ReportOutline = z.infer<typeof reportOutlineSchema>;

export const reportMarkdownDraftSchema = z.object({
  markdown: z.string(),
});

export const MAX_WORKFLOW_RETRIES = 1;

export const workflowRetrievalConfig: Record<
  WorkflowArtifactType,
  { query: string; matchCount: number; matchThreshold: number }
> = {
  summary: {
    query: "overview summary key themes main ideas",
    matchCount: 8,
    matchThreshold: 0.2,
  },
  mindmap: {
    query: "main concepts topics relationships structure",
    matchCount: 8,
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
    matchCount: 10,
    matchThreshold: 0.15,
  },
};

export const STUDIO_PROGRESS_LABELS: Record<string, string> = {
  loadSummaries: "Loading summaries",
  retrieveChunks: "Retrieving sources",
  assembleContext: "Assembling context",
  generateArtifact: "Generating",
  generateMindMap: "Generating mind map",
  generateReportOutline: "Outlining report",
  generateReportBody: "Writing report",
  validateSchema: "Validating",
  critiqueArtifact: "Reviewing",
};

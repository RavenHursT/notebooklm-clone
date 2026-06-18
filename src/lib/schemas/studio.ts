import { z } from "zod";

export const artifactTypeSchema = z.enum([
  "summary",
  "mindmap",
  "quiz",
  "flashcards",
  "report",
]);

export const studioGenerateRequestSchema = z.object({
  notebookId: z.uuid(),
  type: artifactTypeSchema,
});

export type StudioGenerateRequest = z.infer<typeof studioGenerateRequestSchema>;

export const deleteArtifactInputSchema = z.object({
  artifactId: z.uuid(),
  notebookId: z.uuid(),
});

export type DeleteArtifactInput = z.infer<typeof deleteArtifactInputSchema>;

export const summaryArtifactSchema = z.object({
  title: z.string(),
  overview: z.string(),
  keyPoints: z.array(z.string()),
});

export const mindMapArtifactSchema = z.object({
  mermaid: z.string(),
});

export const quizQuestionSchema = z.object({
  question: z.string(),
  options: z.array(z.string()).min(2),
  answerIndex: z.number().int().min(0),
  explanation: z.string().optional(),
});

export const quizArtifactSchema = z.object({
  title: z.string(),
  questions: z.array(quizQuestionSchema).min(1),
});

export const flashcardSchema = z.object({
  front: z.string(),
  back: z.string(),
});

export const flashcardsArtifactSchema = z.object({
  title: z.string(),
  cards: z.array(flashcardSchema).min(1),
});

export const reportArtifactSchema = z.object({
  title: z.string(),
  markdown: z.string(),
});

export type SummaryArtifact = z.infer<typeof summaryArtifactSchema>;
export type MindMapArtifact = z.infer<typeof mindMapArtifactSchema>;
export type QuizArtifact = z.infer<typeof quizArtifactSchema>;
export type FlashcardsArtifact = z.infer<typeof flashcardsArtifactSchema>;
export type ReportArtifact = z.infer<typeof reportArtifactSchema>;

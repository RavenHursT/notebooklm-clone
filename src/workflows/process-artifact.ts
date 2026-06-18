import { FatalError } from "workflow";

import {
  getArtifactJobById,
  markArtifactJobFailed,
  markArtifactJobReady,
  updateArtifactJobProgress,
} from "@/lib/db/queries/artifact-jobs";
import { revalidateNotebookWorkspace } from "@/lib/notebooks/revalidate";
import {
  type ArtifactJobInput,
  MAX_WORKFLOW_RETRIES,
  type ReportOutline,
  reportMarkdownDraftSchema,
  reportOutlineSchema,
} from "@/lib/schemas/studio-workflow";
import {
  assembleStudioContext,
  critiqueArtifactDraft,
  generateMindMapArtifact,
  generateReportMarkdown,
  generateReportOutline,
  generateStructuredArtifact,
  loadDocumentSummaries,
  mergeReportDraft,
  retrieveMatchingChunks,
  validateArtifactDraft,
} from "@/lib/studio/studio-primitives";
import type { Json } from "@/lib/supabase/database.types";

async function assertArtifactProcessingStep(artifactId: string) {
  "use step";

  const artifact = await getArtifactJobById(artifactId);

  if (!artifact) {
    return false;
  }

  return artifact.status === "processing";
}

async function loadDocumentSummariesStep(input: ArtifactJobInput) {
  "use step";

  await updateArtifactJobProgress(input.artifactId, "loadSummaries");

  return loadDocumentSummaries(input.notebookId);
}

async function retrieveMatchingChunksStep(input: ArtifactJobInput) {
  "use step";

  await updateArtifactJobProgress(input.artifactId, "retrieveChunks");

  return retrieveMatchingChunks(input.notebookId, input.artifactType);
}

async function assembleContextStep(
  input: ArtifactJobInput,
  summaries: string,
  chunks: Awaited<ReturnType<typeof retrieveMatchingChunks>>,
) {
  "use step";

  await updateArtifactJobProgress(input.artifactId, "assembleContext");

  const context = assembleStudioContext(summaries, chunks);

  if (!context.trim()) {
    throw new FatalError(
      "No ready sources found. Add and process documents before generating artifacts.",
    );
  }

  return context;
}

async function generateStructuredArtifactStep(
  input: ArtifactJobInput,
  context: string,
  feedback: string | null,
) {
  "use step";

  await updateArtifactJobProgress(input.artifactId, "generateArtifact");

  return generateStructuredArtifact({
    notebookTitle: input.notebookTitle,
    artifactType: input.artifactType,
    context,
    feedback,
  });
}

async function generateMindMapMermaidStep(
  input: ArtifactJobInput,
  context: string,
  feedback: string | null,
) {
  "use step";

  await updateArtifactJobProgress(input.artifactId, "generateMindMap");

  return generateMindMapArtifact({
    notebookTitle: input.notebookTitle,
    context,
    feedback,
  });
}

async function generateReportOutlineStep(
  input: ArtifactJobInput,
  context: string,
  feedback: string | null,
) {
  "use step";

  await updateArtifactJobProgress(input.artifactId, "generateReportOutline");

  return generateReportOutline({
    notebookTitle: input.notebookTitle,
    context,
    feedback,
  });
}

async function generateReportMarkdownStep(
  input: ArtifactJobInput,
  context: string,
  outline: ReportOutline,
  feedback: string | null,
) {
  "use step";

  await updateArtifactJobProgress(input.artifactId, "generateReportBody");

  const body = reportMarkdownDraftSchema.parse(
    await generateReportMarkdown({
      notebookTitle: input.notebookTitle,
      context,
      outline,
      feedback,
    }),
  );

  return mergeReportDraft(outline, body);
}

async function generateArtifactForTypeStep(
  input: ArtifactJobInput,
  context: string,
  feedback: string | null,
) {
  if (input.artifactType === "report") {
    const outline = reportOutlineSchema.parse(
      await generateReportOutlineStep(input, context, feedback),
    );

    return generateReportMarkdownStep(input, context, outline, feedback);
  }

  if (input.artifactType === "mindmap") {
    return generateMindMapMermaidStep(input, context, feedback);
  }

  return generateStructuredArtifactStep(input, context, feedback);
}

async function validateArtifactStep(
  input: ArtifactJobInput,
  draft: Record<string, unknown>,
) {
  "use step";

  await updateArtifactJobProgress(input.artifactId, "validateSchema");

  return validateArtifactDraft(input.artifactType, draft);
}

async function critiqueArtifactStep(
  input: ArtifactJobInput,
  context: string,
  draft: Record<string, unknown>,
) {
  "use step";

  await updateArtifactJobProgress(input.artifactId, "critiqueArtifact");

  return critiqueArtifactDraft(context, draft);
}

async function persistArtifactStep(
  input: ArtifactJobInput,
  draft: Record<string, unknown> | null,
  status: "ready" | "failed",
  errorMessage?: string,
) {
  "use step";

  const artifact = await getArtifactJobById(input.artifactId);

  if (!artifact) {
    return;
  }

  if (status === "ready" && draft) {
    await markArtifactJobReady(input.artifactId, draft as Json);
  } else {
    await markArtifactJobFailed(
      input.artifactId,
      errorMessage ?? "Artifact generation failed.",
    );
  }

  revalidateNotebookWorkspace(input.notebookId);
}

export async function processArtifactWorkflow(input: ArtifactJobInput) {
  "use workflow";

  const shouldProcess = await assertArtifactProcessingStep(input.artifactId);

  if (!shouldProcess) {
    return;
  }

  const summaries = await loadDocumentSummariesStep(input);
  const chunks = await retrieveMatchingChunksStep(input);
  const context = await assembleContextStep(input, summaries, chunks);

  let retryCount = 0;
  let feedback: string | null = null;

  while (retryCount <= MAX_WORKFLOW_RETRIES) {
    const draft = await generateArtifactForTypeStep(input, context, feedback);
    const validation = await validateArtifactStep(input, draft);

    if (!validation.success) {
      feedback = validation.error;
      retryCount += 1;
      continue;
    }

    const critique = await critiqueArtifactStep(input, context, validation.data);

    if (critique.passed) {
      await persistArtifactStep(input, validation.data, "ready");
      return;
    }

    feedback = critique.feedback;
    retryCount += 1;
  }

  await persistArtifactStep(
    input,
    null,
    "failed",
    feedback ?? "Artifact generation failed validation.",
  );
}

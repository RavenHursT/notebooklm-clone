import type { Artifact } from "@/lib/db/queries/artifacts";
import {
  flashcardsArtifactSchema,
  mindMapArtifactSchema,
  quizArtifactSchema,
  reportArtifactSchema,
  summaryArtifactSchema,
} from "@/lib/schemas/studio";
import { LoadingEllipsis } from "@/components/ui/loading-ellipsis";

import {
  ArtifactStatusBadge,
  getArtifactStatusLabel,
  isActiveArtifact,
} from "./artifact-status-badge";
import { FlashcardsArtifactView } from "./flashcards-artifact-view";
import { MindMapArtifactView } from "./mindmap-artifact-view";
import { QuizArtifactView } from "./quiz-artifact-view";
import { ReportArtifactView, SummaryArtifactView } from "./summary-report-artifact-view";

type ArtifactViewProps = {
  artifact: Artifact;
};

const getArtifactError = (artifact: Artifact) => {
  if (artifact.status !== "failed") {
    return null;
  }

  const payload = artifact.payload;

  return typeof payload === "object" &&
    payload !== null &&
    "error" in payload &&
    typeof payload.error === "string"
    ? payload.error
    : "Artifact generation failed.";
};

export const ArtifactView = ({ artifact }: ArtifactViewProps) => {
  const error = getArtifactError(artifact);

  if (isActiveArtifact(artifact)) {
    const label = getArtifactStatusLabel(artifact);

    return (
      <div
        aria-live="polite"
        className="
          flex
          flex-col
          gap-3
        "
      >
        <ArtifactStatusBadge artifact={artifact} />
        <p className="text-muted-foreground text-sm">
          {label}
          <LoadingEllipsis />
          <span className="sr-only">{label}</span>
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="
          flex
          flex-col
          gap-3
        "
      >
        <ArtifactStatusBadge artifact={artifact} />
        <p className="text-destructive text-sm">{error}</p>
      </div>
    );
  }

  if (artifact.status !== "ready") {
    return null;
  }

  if (artifact.type === "summary") {
    const parsed = summaryArtifactSchema.safeParse(artifact.payload);

    return parsed.success ? <SummaryArtifactView artifact={parsed.data} /> : null;
  }

  if (artifact.type === "mindmap") {
    const parsed = mindMapArtifactSchema.safeParse(artifact.payload);

    return parsed.success ? <MindMapArtifactView mermaid={parsed.data.mermaid} /> : null;
  }

  if (artifact.type === "quiz") {
    const parsed = quizArtifactSchema.safeParse(artifact.payload);

    return parsed.success ? <QuizArtifactView artifact={parsed.data} /> : null;
  }

  if (artifact.type === "flashcards") {
    const parsed = flashcardsArtifactSchema.safeParse(artifact.payload);

    return parsed.success ? <FlashcardsArtifactView artifact={parsed.data} /> : null;
  }

  const parsed = reportArtifactSchema.safeParse(artifact.payload);

  return parsed.success ? <ReportArtifactView artifact={parsed.data} /> : null;
};

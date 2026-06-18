import { Loader2 } from "lucide-react";

import type { Artifact } from "@/lib/db/queries/artifacts";
import { STUDIO_PROGRESS_LABELS } from "@/lib/schemas/studio-workflow";

import { LoadingEllipsis } from "@/components/ui/loading-ellipsis";

const statusStyles: Record<Artifact["status"], string> = {
  pending: "bg-amber-100 text-amber-800",
  processing: "bg-blue-100 text-blue-800",
  ready: "bg-emerald-100 text-emerald-800",
  failed: "bg-red-100 text-red-800",
};

const statusLabels: Record<Artifact["status"], string> = {
  pending: "Pending",
  processing: "Processing",
  ready: "Ready",
  failed: "Failed",
};

const statusRank: Record<Artifact["status"], number> = {
  pending: 0,
  processing: 1,
  ready: 2,
  failed: 2,
};

export const getArtifactProgressStage = (artifact: Artifact) => {
  if (artifact.status !== "processing") {
    return null;
  }

  const { payload } = artifact;

  return typeof payload === "object" &&
    payload !== null &&
    "stage" in payload &&
    typeof payload.stage === "string"
    ? payload.stage
    : null;
};

export const isActiveArtifact = (artifact: Artifact) =>
  artifact.status === "processing" || artifact.status === "pending";

export const getArtifactStatusLabel = (artifact: Artifact) => {
  const stage = getArtifactProgressStage(artifact);

  return stage
    ? (STUDIO_PROGRESS_LABELS[stage] ?? statusLabels[artifact.status])
    : statusLabels[artifact.status];
};

export const mergeArtifactLists = (current: Artifact[], incoming: Artifact[]) => {
  const merged = new Map<string, Artifact>();

  for (const artifact of incoming) {
    merged.set(artifact.id, artifact);
  }

  for (const artifact of current) {
    const existing = merged.get(artifact.id);

    merged.set(
      artifact.id,
      existing ? pickPreferredArtifact(existing, artifact) : artifact,
    );
  }

  return [...merged.values()].sort(
    (left, right) =>
      new Date(right.created_at).getTime() - new Date(left.created_at).getTime(),
  );
};

const pickPreferredArtifact = (left: Artifact, right: Artifact) => {
  const leftRank = statusRank[left.status];
  const rightRank = statusRank[right.status];

  return rightRank > leftRank ? right : leftRank < rightRank ? left : right;
};

export const mergeArtifactUpdate = (existing: Artifact, incoming: Artifact) =>
  pickPreferredArtifact(existing, incoming);

type ArtifactStatusBadgeProps = {
  artifact: Artifact;
};

export const ArtifactStatusBadge = ({ artifact }: ArtifactStatusBadgeProps) => {
  const active = isActiveArtifact(artifact);
  const label = getArtifactStatusLabel(artifact);

  return (
    <span
      className={`
        inline-flex
        items-center
        gap-1
        rounded-full
        px-2
        py-0.5
        text-xs
        font-medium
        ${statusStyles[artifact.status]}
      `}
    >
      {active ? <Loader2 className="size-3 animate-spin" /> : null}
      {label}
      {active ? <LoadingEllipsis /> : null}
    </span>
  );
};

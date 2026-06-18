import type { ReportArtifact, SummaryArtifact } from "@/lib/schemas/studio";

type SummaryArtifactViewProps = {
  artifact: SummaryArtifact;
};

export const SummaryArtifactView = ({ artifact }: SummaryArtifactViewProps) => (
  <div
    className="
      flex
      flex-col
      gap-4
    "
  >
    <h3 className="text-lg font-semibold">{artifact.title}</h3>
    <p className="text-sm leading-6">{artifact.overview}</p>
    <ul
      className="
        list-disc
        space-y-2
        pl-5
        text-sm
      "
    >
      {artifact.keyPoints.map((point) => (
        <li key={point}>{point}</li>
      ))}
    </ul>
  </div>
);

type ReportArtifactViewProps = {
  artifact: ReportArtifact;
};

export const ReportArtifactView = ({ artifact }: ReportArtifactViewProps) => (
  <div
    className="
      flex
      flex-col
      gap-4
    "
  >
    <h3 className="text-lg font-semibold">{artifact.title}</h3>
    <div
      className="
        prose
        prose-sm
        dark:prose-invert
        max-w-none
        whitespace-pre-wrap
      "
    >
      {artifact.markdown}
    </div>
  </div>
);

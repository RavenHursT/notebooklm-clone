import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { listArtifactsForNotebook } from "@/lib/db/queries/artifacts";
import { hasOpenRouterEnv } from "@/lib/ai/models";

import { StudioWorkspace } from "./studio-workspace";

type StudioPanelProps = {
  notebookId: string;
};

export const StudioPanel = async ({ notebookId }: StudioPanelProps) => {
  const artifacts = await listArtifactsForNotebook(notebookId);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Studio</CardTitle>
        <CardDescription>
          Generate summaries, mind maps, quizzes, flashcards, and reports from your sources.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <StudioWorkspace
          notebookId={notebookId}
          initialArtifacts={artifacts}
          openRouterConfigured={hasOpenRouterEnv()}
        />
      </CardContent>
    </Card>
  );
};

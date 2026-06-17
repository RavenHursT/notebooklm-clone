import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { listDocumentsForNotebook } from "@/lib/db/queries/documents";
import { getExistingSourceUrlSet } from "@/lib/documents/source-metadata";
import { hasOpenRouterEnv, hasTavilyEnv } from "@/lib/ai/models";

import { DocumentList } from "./document-list";
import { SourcesInputSection } from "./sources-input-section";

type SourcesPanelProps = {
  notebookId: string;
};

export const SourcesPanel = async ({ notebookId }: SourcesPanelProps) => {
  const documents = await listDocumentsForNotebook(notebookId);
  const existingSourceUrls = [...getExistingSourceUrlSet(documents)];
  const openRouterConfigured = hasOpenRouterEnv();
  const tavilyConfigured = hasTavilyEnv();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sources</CardTitle>
        <CardDescription>
          Upload files, paste URLs, or discover web sources to parse, chunk, embed, and summarize.
        </CardDescription>
      </CardHeader>
      <CardContent
        className="
          flex
          flex-col
          gap-6
        "
      >
        <SourcesInputSection
          notebookId={notebookId}
          existingSourceUrls={existingSourceUrls}
        />
        {!openRouterConfigured ? (
          <p
            className="
              rounded-lg
              border
              border-amber-200
              bg-amber-50
              px-3
              py-2
              text-sm
              text-amber-900
            "
          >
            Add `OPENROUTER_API_KEY` to `.env.local` to enable embedding and auto-summary during
            ingest.
          </p>
        ) : null}
        {!tavilyConfigured ? (
          <p
            className="
              rounded-lg
              border
              border-amber-200
              bg-amber-50
              px-3
              py-2
              text-sm
              text-amber-900
            "
          >
            Add `TAVILY_API_KEY` to `.env.local` to enable web source discovery.
          </p>
        ) : null}
        <DocumentList documents={documents} notebookId={notebookId} />
      </CardContent>
    </Card>
  );
};

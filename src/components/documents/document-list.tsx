"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import type { Document } from "@/lib/db/queries/documents";

import { DocumentListItem } from "./document-list-item";

type DocumentListProps = {
  documents: Document[];
  notebookId: string;
};

export const DocumentList = ({ documents, notebookId }: DocumentListProps) => {
  const router = useRouter();
  const hasActiveJobs = documents.some(
    ({ status }) => status === "pending" || status === "processing",
  );

  useEffect(() => {
    if (!hasActiveJobs) {
      return;
    }

    const intervalId = window.setInterval(() => {
      router.refresh();
    }, 2000);

    return () => window.clearInterval(intervalId);
  }, [hasActiveJobs, router]);

  if (documents.length === 0) {
    return (
      <div
        className="
          border-border
          text-muted-foreground
          rounded-xl
          border
          border-dashed
          p-6
          text-center
          text-sm
        "
      >
        No sources yet. Upload a document to start building this notebook.
      </div>
    );
  }

  return (
    <ul
      className="
        flex
        flex-col
        gap-3
      "
    >
      {documents.map((document) => (
        <DocumentListItem
          key={document.id}
          document={document}
          notebookId={notebookId}
        />
      ))}
    </ul>
  );
};

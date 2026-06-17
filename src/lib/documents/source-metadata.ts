import type { Document } from "@/lib/db/queries/documents";
import { normalizeSourceUrl } from "@/lib/rag/url-utils";

export const getDocumentSourceUrl = (document: Document) => {
  if (
    typeof document.metadata === "object" &&
    document.metadata !== null &&
    "source_url" in document.metadata &&
    typeof document.metadata.source_url === "string"
  ) {
    return document.metadata.source_url;
  }

  return null;
};

export const getExistingSourceUrlSet = (documents: Document[]) =>
  new Set(
    documents
      .map(getDocumentSourceUrl)
      .filter((url): url is string => Boolean(url))
      .map(normalizeSourceUrl),
  );

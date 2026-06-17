import type { Citation } from "@/lib/schemas";

export type ParsedDiscoverCandidate = {
  title: string;
  url: string;
  snippet: string;
  relevanceScore: number;
};

export const parseDiscoverCandidates = (citations: Citation[]): ParsedDiscoverCandidate[] =>
  citations.flatMap((citation) => {
    try {
      const parsed = JSON.parse(citation.content) as {
        discover?: boolean;
        url?: string;
        snippet?: string;
        relevanceScore?: number;
      };

      if (!parsed.discover || !parsed.url) {
        return [];
      }

      return [
        {
          title: citation.documentName,
          url: parsed.url,
          snippet: parsed.snippet ?? "",
          relevanceScore:
            typeof parsed.relevanceScore === "number" ? parsed.relevanceScore : 0.5,
        },
      ];
    } catch {
      return [];
    }
  });

export const splitGroundedCitations = (citations: Citation[]) => ({
  groundedCitations: citations.filter((citation) => {
    try {
      const parsed = JSON.parse(citation.content) as { discover?: boolean };

      return !parsed.discover;
    } catch {
      return true;
    }
  }),
  discoverCandidates: parseDiscoverCandidates(citations),
});

const CITATION_PATTERN = /\[source:\s*([^#\]]+)#(\d+)\]/g;

export const renderMessageWithCitations = (content: string) => {
  const parts: Array<{ type: "text" | "citation"; value: string }> = [];
  let lastIndex = 0;

  for (const match of content.matchAll(CITATION_PATTERN)) {
    const [fullMatch, documentName, chunkIndex] = match;
    const matchIndex = match.index ?? 0;

    if (matchIndex > lastIndex) {
      parts.push({
        type: "text",
        value: content.slice(lastIndex, matchIndex),
      });
    }

    parts.push({
      type: "citation",
      value: `${documentName}#${chunkIndex}`,
    });
    lastIndex = matchIndex + fullMatch.length;
  }

  if (lastIndex < content.length) {
    parts.push({
      type: "text",
      value: content.slice(lastIndex),
    });
  }

  return parts.length > 0 ? parts : [{ type: "text" as const, value: content }];
};

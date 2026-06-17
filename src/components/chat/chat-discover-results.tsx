"use client";

import { Check, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { addSourceFromUrl } from "@/app/notebooks/[notebookId]/actions";
import type { ParsedDiscoverCandidate } from "@/lib/chat/message-utils";
import { normalizeSourceUrl } from "@/lib/rag/url-utils";

type ItemImportState =
  | { status: "idle" }
  | { status: "importing" }
  | { status: "success" }
  | { status: "error"; error: string };

type ChatDiscoverResultsProps = {
  notebookId: string;
  candidates: ParsedDiscoverCandidate[];
};

export const ChatDiscoverResults = ({
  notebookId,
  candidates,
}: ChatDiscoverResultsProps) => {
  const [importStates, setImportStates] = useState<Record<string, ItemImportState>>({});
  const [, startTransition] = useTransition();

  const handleImportUrl = (candidate: ParsedDiscoverCandidate) => {
    const normalizedUrl = normalizeSourceUrl(candidate.url);

    setImportStates((current) => ({
      ...current,
      [normalizedUrl]: { status: "importing" },
    }));

    startTransition(async () => {
      const formData = new FormData();
      formData.set("url", candidate.url);
      formData.set("origin", "discover");

      const result = await addSourceFromUrl(
        notebookId,
        { error: undefined, success: undefined },
        formData,
      );

      setImportStates((current) => ({
        ...current,
        [normalizedUrl]: result.error
          ? { status: "error", error: result.error }
          : { status: "success" },
      }));

      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Source added to notebook.");
      }
    });
  };

  if (candidates.length === 0) {
    return null;
  }

  return (
    <ul
      className="
        mt-3
        flex
        flex-col
        gap-3
      "
    >
      {candidates.map((candidate) => {
        const normalizedUrl = normalizeSourceUrl(candidate.url);
        const importState = importStates[normalizedUrl] ?? { status: "idle" };
        const isLocked =
          importState.status === "success" || importState.status === "importing";

        return (
          <li
            key={normalizedUrl}
            className="
              border-border
              rounded-xl
              border
              p-4
            "
          >
            <div
              className="
                flex
                items-start
                gap-3
              "
            >
              <div
                className="
                  mt-0.5
                  flex
                  size-5
                  shrink-0
                  items-center
                  justify-center
                "
              >
                {importState.status === "success" ? (
                  <Check className="size-5 text-emerald-600" />
                ) : importState.status === "importing" ? (
                  <Loader2 className="text-muted-foreground size-5 animate-spin" />
                ) : (
                  <input
                    type="checkbox"
                    checked={false}
                    disabled={isLocked}
                    onChange={(event) => {
                      if (event.target.checked) {
                        handleImportUrl(candidate);
                      }
                    }}
                    className="size-4"
                  />
                )}
              </div>
              <div
                className="
                  flex
                  min-w-0
                  flex-1
                  flex-col
                  gap-1
                "
              >
                <span className="font-medium">{candidate.title}</span>
                <a
                  href={candidate.url}
                  target="_blank"
                  rel="noreferrer"
                  className="
                    text-primary
                    truncate
                    text-xs
                    underline
                  "
                >
                  {candidate.url}
                </a>
                <span className="text-muted-foreground text-sm">{candidate.snippet}</span>
                <span className="text-muted-foreground text-xs">
                  Relevance: {Math.round(candidate.relevanceScore * 100)}%
                </span>
                {importState.status === "error" ? (
                  <p className="text-destructive text-sm">{importState.error}</p>
                ) : null}
                {importState.status === "success" ? (
                  <p className="text-sm text-emerald-600">Added to notebook.</p>
                ) : null}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
};

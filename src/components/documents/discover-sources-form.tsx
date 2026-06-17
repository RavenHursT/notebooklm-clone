"use client";

import { useActionState, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingEllipsis } from "@/components/ui/loading-ellipsis";

import {
  discoverSources,
  importDiscoveredSources,
  type DiscoverActionState,
} from "@/app/notebooks/[notebookId]/actions";
import type { DiscoveredSourceCandidate } from "@/lib/schemas";
import { normalizeSourceUrl } from "@/lib/rag/url-utils";

import { DiscoveredSourceList } from "./discovered-source-list";

type DiscoverSourcesFormProps = {
  notebookId: string;
  existingSourceUrls: string[];
};

type ItemImportState =
  | { status: "idle" }
  | { status: "importing" }
  | { status: "success" }
  | { status: "error"; error: string };

const discoverInitialState: DiscoverActionState = {};

export const DiscoverSourcesForm = ({
  notebookId,
  existingSourceUrls,
}: DiscoverSourcesFormProps) => {
  const router = useRouter();
  const discoverAction = discoverSources.bind(null, notebookId);
  const [discoverState, discoverFormAction, isDiscovering] = useActionState(
    discoverAction,
    discoverInitialState,
  );
  const [importStates, setImportStates] = useState<Record<string, ItemImportState>>({});

  const existingSourceUrlSet = useMemo(
    () => new Set(existingSourceUrls),
    [existingSourceUrls],
  );

  const visibleCandidates = useMemo(() => {
    if (!discoverState.candidates) {
      return [];
    }

    return discoverState.candidates.filter(
      (candidate) => !existingSourceUrlSet.has(normalizeSourceUrl(candidate.url)),
    );
  }, [discoverState.candidates, existingSourceUrlSet]);

  const importUrl = (candidate: DiscoveredSourceCandidate) => {
    const normalizedUrl = normalizeSourceUrl(candidate.url);
    const currentState = importStates[normalizedUrl];

    if (currentState?.status === "success" || currentState?.status === "importing") {
      return;
    }

    setImportStates((current) => ({
      ...current,
      [normalizedUrl]: { status: "importing" },
    }));

    void importDiscoveredSources(notebookId, {
      urls: [candidate.url],
      discoverQuery: discoverState.query,
      fallbackByUrl: {
        [normalizedUrl]: {
          title: candidate.title,
          snippet: candidate.snippet,
        },
      },
    }).then((results) => {
      const result = results[0];

      setImportStates((current) => ({
        ...current,
        [normalizedUrl]: result?.success
          ? { status: "success" }
          : { status: "error", error: result?.error ?? "Failed to import source." },
      }));

      router.refresh();
    });
  };

  const allVisibleAdded = visibleCandidates.every((candidate) => {
    const state = importStates[normalizeSourceUrl(candidate.url)];
    return state?.status === "success";
  });

  return (
    <div
      className="
        flex
        flex-col
        gap-4
      "
    >
      <form
        action={async (formData) => {
          setImportStates({});
          await discoverFormAction(formData);
        }}
        className="
          flex
          flex-col
          gap-3
        "
      >
        <Input
          name="query"
          placeholder="Find sources about the American Revolution"
          required
          disabled={isDiscovering}
        />
        <div
          className="
            flex
            justify-end
          "
        >
          <Button type="submit" disabled={isDiscovering}>
            {isDiscovering ? (
              <>
                Searching
                <LoadingEllipsis />
              </>
            ) : (
              "Find sources"
            )}
          </Button>
        </div>
        {discoverState.error ? (
          <p className="text-destructive text-sm">{discoverState.error}</p>
        ) : null}
      </form>

      {visibleCandidates.length > 0 ? (
        <div
          className="
            flex
            flex-col
            gap-3
          "
        >
          <DiscoveredSourceList
            candidates={visibleCandidates}
            importStates={importStates}
            onImportUrl={importUrl}
          />
          {allVisibleAdded ? (
            <p className="text-muted-foreground text-sm">
              All visible sources have been added to this notebook.
            </p>
          ) : null}
        </div>
      ) : discoverState.candidates && discoverState.candidates.length > 0 ? (
        <p className="text-muted-foreground text-sm">
          All discovered sources are already in this notebook.
        </p>
      ) : null}
    </div>
  );
};

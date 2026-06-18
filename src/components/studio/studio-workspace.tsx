"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import {
  deleteNotebookArtifact,
} from "@/app/notebooks/[notebookId]/studio-actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { LoadingEllipsis } from "@/components/ui/loading-ellipsis";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Artifact, ArtifactType } from "@/lib/db/queries/artifacts";
import { getMissingEnvVarMessage } from "@/lib/env-setup";
import { createClient } from "@/lib/supabase/client";

import {
  ArtifactStatusBadge,
  getArtifactStatusLabel,
  isActiveArtifact,
  mergeArtifactLists,
  mergeArtifactUpdate,
} from "./artifact-status-badge";
import { ArtifactView } from "./artifact-view";

type StudioWorkspaceProps = {
  notebookId: string;
  initialArtifacts: Artifact[];
  openRouterConfigured: boolean;
};

const artifactLabels: Record<ArtifactType, string> = {
  summary: "Summary",
  mindmap: "Mind map",
  quiz: "Quiz",
  flashcards: "Flashcards",
  report: "Report",
};

const formatArtifactLabel = (artifact: Artifact) => {
  const date = new Date(artifact.created_at).toLocaleString();

  return `${artifactLabels[artifact.type]} · ${date}`;
};

const POLL_INTERVAL_MS = 4000;

type ArtifactListItemProps = {
  artifact: Artifact;
  notebookId: string;
  isSelected: boolean;
  onSelect: () => void;
  onDeleted: (artifactId: string) => void;
};

const ArtifactListItem = ({
  artifact,
  notebookId,
  isSelected,
  onSelect,
  onDeleted,
}: ArtifactListItemProps) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | undefined>();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setIsDeleting(true);
    setDeleteError(undefined);

    const result = await deleteNotebookArtifact({}, formData);

    setIsDeleting(false);

    if (result.success) {
      onDeleted(artifact.id);
      setOpen(false);
      toast.success(`${artifactLabels[artifact.type]} deleted.`);
      router.refresh();
      return;
    }

    setDeleteError(result.error);
  };

  return (
    <div
      className={`
        flex
        items-start
        gap-1
        rounded-lg
        ${isSelected ? "bg-muted" : "hover:bg-muted/60"}
      `}
    >
      <button
        type="button"
        onClick={onSelect}
        className="
          min-w-0
          flex-1
          px-3
          py-2
          text-left
          text-sm
        "
      >
        <div className="font-medium">{artifactLabels[artifact.type]}</div>
        <div className="text-muted-foreground truncate text-xs">
          {formatArtifactLabel(artifact)}
        </div>
        <ArtifactStatusBadge artifact={artifact} />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Delete ${artifactLabels[artifact.type]}`}
              className="mt-1 shrink-0"
            />
          }
        >
          <Trash2 className="size-4" />
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete artifact</DialogTitle>
            <DialogDescription>
              Remove this {artifactLabels[artifact.type].toLowerCase()} from the notebook?
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleDeleteSubmit}>
            <input type="hidden" name="artifactId" value={artifact.id} />
            <input type="hidden" name="notebookId" value={notebookId} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={isDeleting}>
                {isDeleting ? "Deleting..." : "Delete"}
              </Button>
            </DialogFooter>
            {deleteError ? (
              <p className="text-destructive mt-3 text-sm">{deleteError}</p>
            ) : null}
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export const StudioWorkspace = ({
  notebookId,
  initialArtifacts,
  openRouterConfigured,
}: StudioWorkspaceProps) => {
  const [artifacts, setArtifacts] = useState(initialArtifacts);
  const [prevInitialArtifacts, setPrevInitialArtifacts] = useState(initialArtifacts);
  const [selectedArtifactId, setSelectedArtifactId] = useState(
    initialArtifacts[0]?.id ?? null,
  );
  const [generatingType, setGeneratingType] = useState<ArtifactType | null>(null);
  const notifiedTerminalArtifactIds = useRef(new Set<string>());

  if (initialArtifacts !== prevInitialArtifacts) {
    setPrevInitialArtifacts(initialArtifacts);
    setArtifacts((current) => mergeArtifactLists(current, initialArtifacts));
  }

  const selectedArtifact = useMemo(
    () => artifacts.find((artifact) => artifact.id === selectedArtifactId) ?? null,
    [artifacts, selectedArtifactId],
  );

  const activeArtifact = useMemo(
    () => artifacts.find((artifact) => isActiveArtifact(artifact)) ?? null,
    [artifacts],
  );

  const upsertArtifact = useCallback((artifact: Artifact) => {
    setArtifacts((current) => {
      const existing = current.find((item) => item.id === artifact.id);

      if (!existing) {
        return [artifact, ...current];
      }

      const merged = mergeArtifactUpdate(existing, artifact);

      if (
        merged.status === existing.status &&
        JSON.stringify(merged.payload) === JSON.stringify(existing.payload)
      ) {
        return current;
      }

      return current.map((item) => (item.id === artifact.id ? merged : item));
    });
  }, []);

  const handleArtifactDeleted = useCallback((artifactId: string) => {
    setArtifacts((current) => {
      const next = current.filter((item) => item.id !== artifactId);

      setSelectedArtifactId((selectedId) => {
        if (selectedId !== artifactId) {
          return selectedId;
        }

        return next[0]?.id ?? null;
      });

      return next;
    });
  }, []);

  const handleTerminalArtifact = useCallback(
    (artifact: Artifact) => {
      if (notifiedTerminalArtifactIds.current.has(artifact.id)) {
        return;
      }

      notifiedTerminalArtifactIds.current.add(artifact.id);

      if (artifact.status === "ready") {
        toast.success(`${artifactLabels[artifact.type]} is ready.`);
      }

      if (artifact.status === "failed") {
        const { payload } = artifact;
        const message =
          typeof payload === "object" &&
          payload !== null &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "Artifact generation failed.";

        toast.error(message);
      }

      setGeneratingType(null);
    },
    [],
  );

  const activeArtifactIdsKey = useMemo(
    () =>
      artifacts
        .filter(isActiveArtifact)
        .map((artifact) => artifact.id)
        .sort()
        .join("|"),
    [artifacts],
  );

  const upsertArtifactRef = useRef(upsertArtifact);
  const handleTerminalArtifactRef = useRef(handleTerminalArtifact);

  useEffect(() => {
    upsertArtifactRef.current = upsertArtifact;
    handleTerminalArtifactRef.current = handleTerminalArtifact;
  });

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`artifacts:${notebookId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "nlm",
          table: "artifacts",
          filter: `notebook_id=eq.${notebookId}`,
        },
        (payload) => {
          const artifact = payload.new as Artifact;

          upsertArtifact(artifact);

          if (artifact.status === "ready" || artifact.status === "failed") {
            handleTerminalArtifact(artifact);
          }
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [handleTerminalArtifact, notebookId, upsertArtifact]);

  useEffect(() => {
    if (!activeArtifactIdsKey) {
      return;
    }

    const artifactIds = activeArtifactIdsKey.split("|");

    const pollActiveArtifacts = async () => {
      await Promise.all(
        artifactIds.map(async (artifactId) => {
          try {
            const response = await fetch(`/api/studio/${artifactId}`, {
              cache: "no-store",
            });

            if (!response.ok) {
              return;
            }

            const artifact = (await response.json()) as Artifact;

            upsertArtifactRef.current(artifact);

            if (artifact.status === "ready" || artifact.status === "failed") {
              handleTerminalArtifactRef.current(artifact);
            }
          } catch {
            return;
          }
        }),
      );
    };

    void pollActiveArtifacts();

    const intervalId = window.setInterval(() => {
      void pollActiveArtifacts();
    }, POLL_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState !== "visible") {
        return;
      }

      void pollActiveArtifacts();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [activeArtifactIdsKey]);

  const handleGenerate = async (type: ArtifactType) => {
    if (!openRouterConfigured || generatingType) {
      return;
    }

    setGeneratingType(type);

    try {
      const response = await fetch("/api/studio/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notebookId, type }),
      });
      const payload = (await response.json()) as {
        artifactId?: string;
        type?: ArtifactType;
        status?: Artifact["status"];
        error?: string;
      };

      if (!response.ok || !payload.artifactId || !payload.type || !payload.status) {
        toast.error(payload.error ?? "Could not start artifact generation.");
        setGeneratingType(null);
        return;
      }

      setSelectedArtifactId(payload.artifactId);
      upsertArtifact({
        id: payload.artifactId,
        notebook_id: notebookId,
        type: payload.type,
        status: payload.status,
        payload: {},
        created_at: new Date().toISOString(),
      });
    } catch {
      toast.error("Could not start artifact generation.");
      setGeneratingType(null);
    }
  };

  const progressLabel = activeArtifact
    ? getArtifactStatusLabel(activeArtifact)
    : "Starting";

  return (
    <div
      className="
        flex
        flex-col
        gap-6
      "
    >
      {!openRouterConfigured ? (
        <p
          className="
            border-amber-200
            bg-amber-50
            text-amber-900
            rounded-lg
            border
            px-3
            py-2
            text-sm
          "
        >
          {getMissingEnvVarMessage("OPENROUTER_API_KEY")}
        </p>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>Generate</CardTitle>
          <CardDescription>
            Create grounded artifacts from your notebook sources.
          </CardDescription>
        </CardHeader>
        <CardContent
          className="
            flex
            flex-col
            gap-3
          "
        >
          <div
            className="
              flex
              flex-wrap
              gap-2
            "
          >
            {(Object.keys(artifactLabels) as ArtifactType[]).map((type) => (
              <Button
                key={type}
                type="button"
                variant="outline"
                disabled={!openRouterConfigured || generatingType !== null}
                onClick={() => handleGenerate(type)}
              >
                {generatingType === type ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : null}
                {artifactLabels[type]}
              </Button>
            ))}
          </div>
          {generatingType ? (
            <p
              aria-live="polite"
              className="text-muted-foreground text-sm"
            >
              {progressLabel}
              <LoadingEllipsis />
            </p>
          ) : null}
        </CardContent>
      </Card>
      <div
        className="
          grid
          gap-4
          md:grid-cols-[240px_minmax(0,1fr)]
        "
      >
        <Card
          className="
            min-h-[320px]
          "
        >
          <CardHeader>
            <CardTitle className="text-base">Artifacts</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[280px]">
              <div
                className="
                  flex
                  flex-col
                  gap-1
                  p-3
                "
              >
                {artifacts.length === 0 ? (
                  <p className="text-muted-foreground px-2 py-3 text-sm">
                    No artifacts yet.
                  </p>
                ) : (
                  artifacts.map((artifact) => (
                    <ArtifactListItem
                      key={artifact.id}
                      artifact={artifact}
                      notebookId={notebookId}
                      isSelected={artifact.id === selectedArtifactId}
                      onSelect={() => setSelectedArtifactId(artifact.id)}
                      onDeleted={handleArtifactDeleted}
                    />
                  ))
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
        <Card
          className="
            min-h-[320px]
          "
        >
          <CardContent>
            {selectedArtifact ? (
              <ArtifactView artifact={selectedArtifact} />
            ) : (
              <p className="text-muted-foreground text-sm">
                Generate an artifact or select one from history.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

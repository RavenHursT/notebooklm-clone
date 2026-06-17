"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RotateCw, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { LoadingEllipsis } from "@/components/ui/loading-ellipsis";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import {
  deleteDocument,
  retryDocumentIngest,
  type DocumentActionState,
} from "@/app/notebooks/[notebookId]/actions";
import type { Document } from "@/lib/db/queries/documents";
import type { SourceOrigin } from "@/lib/schemas";
import { getDocumentSourceUrl } from "@/lib/documents/source-metadata";

type DocumentListItemProps = {
  document: Document;
  notebookId: string;
};

const initialState: DocumentActionState = {};

const statusStyles: Record<Document["status"], string> = {
  pending: "bg-amber-100 text-amber-800",
  processing: "bg-blue-100 text-blue-800",
  ready: "bg-emerald-100 text-emerald-800",
  failed: "bg-red-100 text-red-800",
};

const statusLabels: Record<Document["status"], string> = {
  pending: "Pending",
  processing: "Processing",
  ready: "Ready",
  failed: "Failed",
};

const originStyles: Record<SourceOrigin, string> = {
  upload: "bg-slate-100 text-slate-800",
  url: "bg-indigo-100 text-indigo-800",
  discovered: "bg-violet-100 text-violet-800",
};

const originLabels: Record<SourceOrigin, string> = {
  upload: "Upload",
  url: "URL",
  discovered: "Discovered",
};

const getDocumentOrigin = (document: Document): SourceOrigin => {
  if (
    typeof document.metadata === "object" &&
    document.metadata !== null &&
    "origin" in document.metadata &&
    (document.metadata.origin === "upload" ||
      document.metadata.origin === "url" ||
      document.metadata.origin === "discovered")
  ) {
    return document.metadata.origin;
  }

  return "upload";
};

const getDocumentError = (document: Document) => {
  if (
    typeof document.metadata === "object" &&
    document.metadata !== null &&
    "error" in document.metadata &&
    typeof document.metadata.error === "string"
  ) {
    return document.metadata.error;
  }

  return null;
};

export const DocumentListItem = ({ document, notebookId }: DocumentListItemProps) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deleteState, deleteAction, isDeleting] = useActionState(deleteDocument, initialState);
  const [retryState, retryAction, isRetrying] = useActionState(retryDocumentIngest, initialState);
  const errorMessage = getDocumentError(document);
  const origin = getDocumentOrigin(document);
  const sourceUrl = getDocumentSourceUrl(document);

  return (
    <li
      className="
        border-border
        flex
        flex-col
        gap-3
        rounded-xl
        border
        p-4
      "
    >
      <div
        className="
          flex
          items-start
          justify-between
          gap-3
        "
      >
        <div
          className="
            flex
            min-w-0
            flex-1
            flex-col
            gap-2
          "
        >
          <div
            className="
              flex
              flex-wrap
              items-center
              gap-2
            "
          >
            <p className="truncate font-medium">{document.name}</p>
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
                ${originStyles[origin]}
              `}
            >
              {originLabels[origin]}
            </span>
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
                ${statusStyles[document.status]}
              `}
            >
              {document.status === "processing" ? (
                <Loader2 className="size-3 animate-spin" />
              ) : null}
              {statusLabels[document.status]}
            </span>
          </div>
          {sourceUrl ? (
            <a
              href={sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="
                text-primary
                truncate
                text-xs
                underline
              "
            >
              {sourceUrl}
            </a>
          ) : null}
          {document.summary ? (
            <p className="text-muted-foreground text-sm">{document.summary}</p>
          ) : null}
          {errorMessage ? (
            <p className="text-destructive text-sm">{errorMessage}</p>
          ) : null}
        </div>

        <div
          className="
            flex
            shrink-0
            items-start
            gap-1
          "
        >
          {document.status === "failed" ? (
            <form
              action={async (formData) => {
                await retryAction(formData);
                router.refresh();
              }}
            >
              <input type="hidden" name="documentId" value={document.id} />
              <input type="hidden" name="notebookId" value={notebookId} />
              <Button
                type="submit"
                variant="outline"
                size="sm"
                disabled={isRetrying}
              >
                <RotateCw
                  className={isRetrying ? "size-4 animate-spin" : "size-4"}
                />
                {isRetrying ? (
                  <>
                    Retrying
                    <LoadingEllipsis />
                  </>
                ) : (
                  "Retry"
                )}
              </Button>
            </form>
          ) : null}
          <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Delete ${document.name}`}
              />
            }
          >
            <Trash2 className="size-4" />
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete source</DialogTitle>
              <DialogDescription>
                Remove {document.name} from this notebook? Stored chunks and the uploaded file
                will be deleted.
              </DialogDescription>
            </DialogHeader>
            <form
              action={async (formData) => {
                await deleteAction(formData);
                setOpen(false);
              }}
            >
              <input type="hidden" name="documentId" value={document.id} />
              <input type="hidden" name="notebookId" value={notebookId} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="destructive" disabled={isDeleting}>
                  {isDeleting ? "Deleting..." : "Delete"}
                </Button>
              </DialogFooter>
              {deleteState.error ? (
                <p className="text-destructive mt-3 text-sm">{deleteState.error}</p>
              ) : null}
            </form>
          </DialogContent>
        </Dialog>
        </div>
      </div>
      {retryState.error ? (
        <p className="text-destructive text-sm">{retryState.error}</p>
      ) : null}
    </li>
  );
};

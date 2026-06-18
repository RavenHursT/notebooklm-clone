"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  deleteNotebook,
  renameNotebook,
} from "@/app/notebooks/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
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
import { Input } from "@/components/ui/input";
import type { Notebook } from "@/lib/supabase/database.types";
import { getNotebookWorkspacePath } from "@/lib/notebooks/paths";

type NotebookListItemProps = {
  notebook: Notebook;
};

export const NotebookListItem = ({ notebook }: NotebookListItemProps) => {
  const router = useRouter();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [title, setTitle] = useState(notebook.title);
  const [renameError, setRenameError] = useState<string | undefined>();
  const [deleteError, setDeleteError] = useState<string | undefined>();
  const [isRenaming, setIsRenaming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleRenameOpenChange = (open: boolean) => {
    setRenameOpen(open);
    if (open) {
      setTitle(notebook.title);
      setRenameError(undefined);
    }
  };

  const handleDeleteOpenChange = (open: boolean) => {
    setDeleteOpen(open);
    if (open) {
      setDeleteError(undefined);
    }
  };

  const handleRenameSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setIsRenaming(true);
    setRenameError(undefined);

    const result = await renameNotebook({}, formData);

    setIsRenaming(false);

    if (result.success) {
      setRenameOpen(false);
      toast.success("Notebook renamed.");
      router.refresh();
      return;
    }

    setRenameError(result.error);
  };

  const handleDeleteSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setIsDeleting(true);
    setDeleteError(undefined);

    const result = await deleteNotebook({}, formData);

    setIsDeleting(false);

    if (result.success) {
      setDeleteOpen(false);
      toast.success("Notebook deleted.");
      router.refresh();
      return;
    }

    setDeleteError(result.error);
  };

  return (
    <Card
      className="
        transition-colors
        hover:bg-muted/40
      "
    >
      <CardHeader
        className="
          flex
          flex-row
          items-start
          justify-between
          gap-3
        "
      >
        <Link
          href={getNotebookWorkspacePath(notebook.id)}
          className="
            min-w-0
            flex-1
          "
        >
          <CardTitle className="text-lg">{notebook.title}</CardTitle>
          <CardDescription>
            Created {new Date(notebook.created_at).toLocaleDateString()}
          </CardDescription>
        </Link>
        <div
          className="
            flex
            shrink-0
            items-center
            gap-1
          "
        >
          <Dialog open={renameOpen} onOpenChange={handleRenameOpenChange}>
            <DialogTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Rename ${notebook.title}`}
                />
              }
            >
              <Pencil className="size-4" />
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Rename notebook</DialogTitle>
                <DialogDescription>
                  Update the title for this notebook.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleRenameSubmit}>
                <input type="hidden" name="notebookId" value={notebook.id} />
                <Input
                  name="title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  required
                  maxLength={120}
                  className="mb-4"
                />
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleRenameOpenChange(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isRenaming}>
                    {isRenaming ? "Saving..." : "Save"}
                  </Button>
                </DialogFooter>
                {renameError ? (
                  <p className="text-destructive mt-3 text-sm">{renameError}</p>
                ) : null}
              </form>
            </DialogContent>
          </Dialog>
          <Dialog open={deleteOpen} onOpenChange={handleDeleteOpenChange}>
            <DialogTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Delete ${notebook.title}`}
                />
              }
            >
              <Trash2 className="size-4" />
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete notebook</DialogTitle>
                <DialogDescription>
                  Delete {notebook.title}? All sources, chat threads, and artifacts
                  in this notebook will be permanently removed.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleDeleteSubmit}>
                <input type="hidden" name="notebookId" value={notebook.id} />
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleDeleteOpenChange(false)}
                  >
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
      </CardHeader>
    </Card>
  );
};

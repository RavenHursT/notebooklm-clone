"use client";

import { useActionState, useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  addSourceFromUrl,
  type DocumentActionState,
} from "@/app/notebooks/[notebookId]/actions";

type AddUrlFormProps = {
  notebookId: string;
};

const initialState: DocumentActionState = {};

export const AddUrlForm = ({ notebookId }: AddUrlFormProps) => {
  const addUrlAction = addSourceFromUrl.bind(null, notebookId);
  const [state, formAction, isPending] = useActionState(addUrlAction, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
    }
  }, [state.success]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="
        flex
        flex-col
        gap-3
      "
    >
      <input type="hidden" name="origin" value="url" />
      <Input
        name="url"
        type="url"
        placeholder="https://example.com/article"
        required
        disabled={isPending}
      />
      <div
        className="
          flex
          items-center
          justify-between
          gap-3
        "
      >
        <p className="text-muted-foreground text-xs">
          Paste a public URL to fetch and ingest as a source.
        </p>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Importing..." : "Add source"}
        </Button>
      </div>
      {state.error ? (
        <p className="text-destructive text-sm">{state.error}</p>
      ) : null}
      {state.success ? (
        <p className="text-sm text-emerald-600">URL import started. Processing will begin shortly.</p>
      ) : null}
    </form>
  );
};

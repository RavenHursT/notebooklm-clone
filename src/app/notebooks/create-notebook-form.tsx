"use client";

import { useActionState, useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  createNotebook,
  type NotebookActionState,
} from "@/app/notebooks/actions";

const initialState: NotebookActionState = {};

export const CreateNotebookForm = () => {
  const [state, formAction, isPending] = useActionState(
    createNotebook,
    initialState,
  );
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
        sm:flex-row
      "
    >
      <Input
        name="title"
        placeholder="Notebook title"
        required
        maxLength={120}
        className="flex-1"
      />
      <Button type="submit" disabled={isPending}>
        {isPending ? "Creating..." : "Create notebook"}
      </Button>
      {state.error ? (
        <p className="text-destructive w-full text-sm sm:order-last">{state.error}</p>
      ) : null}
    </form>
  );
};

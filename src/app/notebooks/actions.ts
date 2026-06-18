"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import {
  createNotebookInputSchema,
  deleteNotebookInputSchema,
  updateNotebookInputSchema,
} from "@/lib/schemas";
import {
  deleteNotebookForUser,
  updateNotebookForUser,
} from "@/lib/db/queries/notebooks";

export type NotebookActionState = {
  error?: string;
  success?: boolean;
};

export const createNotebook = async (
  _prevState: NotebookActionState,
  formData: FormData,
): Promise<NotebookActionState> => {
  const parsed = createNotebookInputSchema.safeParse({
    title: formData.get("title"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be logged in to create a notebook." };
  }

  const { error } = await supabase.from("notebooks").insert({
    title: parsed.data.title,
    user_id: user.id,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/notebooks");
  return { success: true };
};

export const renameNotebook = async (
  _prevState: NotebookActionState,
  formData: FormData,
): Promise<NotebookActionState> => {
  const parsed = updateNotebookInputSchema.safeParse({
    notebookId: formData.get("notebookId"),
    title: formData.get("title"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  try {
    await updateNotebookForUser(parsed.data.notebookId, parsed.data.title);
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Failed to rename notebook.",
    };
  }

  revalidatePath("/notebooks");
  return { success: true };
};

export const deleteNotebook = async (
  _prevState: NotebookActionState,
  formData: FormData,
): Promise<NotebookActionState> => {
  const parsed = deleteNotebookInputSchema.safeParse({
    notebookId: formData.get("notebookId"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  try {
    await deleteNotebookForUser(parsed.data.notebookId);
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Failed to delete notebook.",
    };
  }

  revalidatePath("/notebooks");
  return { success: true };
};

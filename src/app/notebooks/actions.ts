"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { createNotebookInputSchema } from "@/lib/schemas";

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

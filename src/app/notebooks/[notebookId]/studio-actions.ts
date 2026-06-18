"use server";

import { deleteArtifact, getArtifactById } from "@/lib/db/queries/artifacts";
import { getNotebookById } from "@/lib/db/queries/notebooks";
import { revalidateNotebookWorkspace } from "@/lib/notebooks/revalidate";
import { deleteArtifactInputSchema } from "@/lib/schemas/studio";
import { createClient } from "@/lib/supabase/server";

export type StudioActionState = {
  error?: string;
  success?: boolean;
};

export const deleteNotebookArtifact = async (
  _prevState: StudioActionState,
  formData: FormData,
): Promise<StudioActionState> => {
  const parsed = deleteArtifactInputSchema.safeParse({
    artifactId: formData.get("artifactId"),
    notebookId: formData.get("notebookId"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const { artifactId, notebookId } = parsed.data;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be logged in to delete artifacts." };
  }

  const notebook = await getNotebookById(notebookId);

  if (!notebook || notebook.user_id !== user.id) {
    return { error: "Notebook not found." };
  }

  const artifact = await getArtifactById(artifactId);

  if (!artifact || artifact.notebook_id !== notebookId) {
    return { error: "Artifact not found." };
  }

  try {
    await deleteArtifact(artifactId, notebookId);
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Could not delete artifact.",
    };
  }

  revalidateNotebookWorkspace(notebookId);

  return { success: true };
};

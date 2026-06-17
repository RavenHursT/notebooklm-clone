import { revalidatePath } from "next/cache";

export const revalidateNotebookWorkspace = (notebookId: string) => {
  revalidatePath(`/notebooks/${notebookId}`, "layout");
};

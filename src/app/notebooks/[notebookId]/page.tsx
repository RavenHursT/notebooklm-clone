import { redirect } from "next/navigation";

import { getNotebookWorkspacePath } from "@/lib/notebooks/paths";
import { getNotebookById } from "@/lib/db/queries/notebooks";

type NotebookIndexPageProps = {
  params: Promise<{ notebookId: string }>;
};

const NotebookIndexPage = async ({ params }: NotebookIndexPageProps) => {
  const { notebookId } = await params;
  const notebook = await getNotebookById(notebookId);

  if (!notebook) {
    redirect("/notebooks");
  }

  redirect(getNotebookWorkspacePath(notebookId));
};

export default NotebookIndexPage;

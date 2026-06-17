import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { NotebookWorkspaceNav } from "@/components/notebooks/notebook-workspace-nav";
import { buttonVariants } from "@/components/ui/button";

import { getNotebookById } from "@/lib/db/queries/notebooks";

type NotebookLayoutProps = {
  children: React.ReactNode;
  params: Promise<{ notebookId: string }>;
};

const NotebookLayout = async ({ children, params }: NotebookLayoutProps) => {
  const { notebookId } = await params;
  const notebook = await getNotebookById(notebookId);

  if (!notebook) {
    notFound();
  }

  return (
    <main
      className="
        mx-auto
        flex
        w-full
        max-w-5xl
        flex-1
        flex-col
        gap-6
        px-6
        py-10
      "
    >
      <div
        className="
          flex
          items-center
          gap-3
        "
      >
        <Link
          href="/notebooks"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          <ArrowLeft className="size-4" />
          Notebooks
        </Link>
      </div>

      <div
        className="
          flex
          flex-col
          gap-2
        "
      >
        <h1 className="text-2xl font-semibold tracking-tight">{notebook.title}</h1>
        <p className="text-muted-foreground text-sm">
          Manage sources, chat with grounded answers, and generate studio artifacts in Phase 5.
        </p>
      </div>

      <NotebookWorkspaceNav notebookId={notebookId} />

      <div
        className="
          flex
          w-full
          flex-col
          gap-4
        "
      >
        {children}
      </div>
    </main>
  );
};

export default NotebookLayout;

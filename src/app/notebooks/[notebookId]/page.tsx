import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { getNotebookById } from "@/lib/db/queries/notebooks";

type NotebookPageProps = {
  params: Promise<{ notebookId: string }>;
};

const NotebookPage = async ({ params }: NotebookPageProps) => {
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
        max-w-4xl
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

      <Card>
        <CardHeader>
          <CardTitle>{notebook.title}</CardTitle>
          <CardDescription>
            Workspace shell for sources, chat, and studio — wired up in Phases 3–5.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            Document upload, RAG chat, and artifact generation will appear here in upcoming phases.
          </p>
        </CardContent>
      </Card>
    </main>
  );
};

export default NotebookPage;

import Link from "next/link";
import { BookOpen, LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { signOut } from "@/app/(auth)/actions";
import { CreateNotebookForm } from "@/app/notebooks/create-notebook-form";
import { getNotebookWorkspacePath } from "@/lib/notebooks/paths";
import { listNotebooksForUser } from "@/lib/db/queries/notebooks";

const NotebooksPage = async () => {
  const notebooks = await listNotebooksForUser();

  return (
    <main
      className="
        mx-auto
        flex
        w-full
        max-w-3xl
        flex-1
        flex-col
        gap-8
        px-6
        py-10
      "
    >
      <div
        className="
          flex
          items-start
          justify-between
          gap-4
        "
      >
        <div
          className="
            flex
            flex-col
            gap-1
          "
        >
          <Link
            href="/"
            className="
              text-muted-foreground
              text-sm
              hover:text-foreground
            "
          >
            NotebookLM Clone
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">Your notebooks</h1>
          <p className="text-muted-foreground text-sm">
            Create a notebook to organize sources, chat, and studio artifacts.
          </p>
        </div>
        <form action={signOut}>
          <Button type="submit" variant="outline" size="sm">
            <LogOut className="size-4" />
            Sign out
          </Button>
        </form>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>New notebook</CardTitle>
          <CardDescription>
            Each notebook keeps its own documents, chat threads, and generated artifacts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CreateNotebookForm />
        </CardContent>
      </Card>

      {notebooks.length === 0 ? (
        <Card>
          <CardContent
            className="
              flex
              flex-col
              items-center
              gap-3
              py-10
              text-center
            "
          >
            <BookOpen className="text-muted-foreground size-10" />
            <p className="text-muted-foreground text-sm">
              No notebooks yet. Create one above to get started.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ul
          className="
            grid
            gap-3
          "
        >
          {notebooks.map((notebook) => (
            <li key={notebook.id}>
              <Link href={getNotebookWorkspacePath(notebook.id)}>
                <Card
                  className="
                    transition-colors
                    hover:bg-muted/40
                  "
                >
                  <CardHeader>
                    <CardTitle className="text-lg">{notebook.title}</CardTitle>
                    <CardDescription>
                      Created {new Date(notebook.created_at).toLocaleDateString()}
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
};

export default NotebooksPage;

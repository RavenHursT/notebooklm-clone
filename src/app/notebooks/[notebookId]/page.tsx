import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { SourcesPanel } from "@/components/documents/sources-panel";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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
          Manage sources here. Chat and Studio arrive in Phases 4 and 5.
        </p>
      </div>

      <Tabs
        defaultValue="sources"
        className="
          flex
          w-full
          flex-col
          gap-4
        "
      >
        <TabsList
          variant="line"
          className="
            h-auto
            w-full
            justify-start
            gap-6
            border-b
            pb-0
          "
        >
          <TabsTrigger value="sources">Sources</TabsTrigger>
          <TabsTrigger value="chat" disabled>
            Chat
          </TabsTrigger>
          <TabsTrigger value="studio" disabled>
            Studio
          </TabsTrigger>
        </TabsList>
        <TabsContent value="sources">
          <SourcesPanel notebookId={notebookId} />
        </TabsContent>
        <TabsContent value="chat">
          <Card>
            <CardHeader>
              <CardTitle>Chat</CardTitle>
              <CardDescription>Grounded RAG chat lands in Phase 4.</CardDescription>
            </CardHeader>
            <CardContent />
          </Card>
        </TabsContent>
        <TabsContent value="studio">
          <Card>
            <CardHeader>
              <CardTitle>Studio</CardTitle>
              <CardDescription>Artifact generation lands in Phase 5.</CardDescription>
            </CardHeader>
            <CardContent />
          </Card>
        </TabsContent>
      </Tabs>
    </main>
  );
};

export default NotebookPage;

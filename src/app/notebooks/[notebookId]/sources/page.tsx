import { SourcesPanel } from "@/components/documents/sources-panel";

type NotebookSourcesPageProps = {
  params: Promise<{ notebookId: string }>;
};

const NotebookSourcesPage = async ({ params }: NotebookSourcesPageProps) => {
  const { notebookId } = await params;

  return <SourcesPanel notebookId={notebookId} />;
};

export default NotebookSourcesPage;

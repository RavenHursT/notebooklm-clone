import { StudioPanel } from "@/components/studio/studio-panel";

export const dynamic = "force-dynamic";

type NotebookStudioPageProps = {
  params: Promise<{ notebookId: string }>;
};

const NotebookStudioPage = async ({ params }: NotebookStudioPageProps) => {
  const { notebookId } = await params;

  return <StudioPanel notebookId={notebookId} />;
};

export default NotebookStudioPage;

import { ChatPanel } from "@/components/chat/chat-panel";

type NotebookChatPageProps = {
  params: Promise<{ notebookId: string }>;
};

const NotebookChatPage = async ({ params }: NotebookChatPageProps) => {
  const { notebookId } = await params;

  return <ChatPanel notebookId={notebookId} />;
};

export default NotebookChatPage;

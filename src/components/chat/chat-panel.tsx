import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { hasOpenRouterEnv } from "@/lib/ai/models";
import {
  createChatThread,
  listChatMessagesForThread,
  listChatThreadsForNotebook,
} from "@/lib/db/queries/chat";

import { ChatWorkspace } from "./chat-workspace";

type ChatPanelProps = {
  notebookId: string;
};

export const ChatPanel = async ({ notebookId }: ChatPanelProps) => {
  let threads = await listChatThreadsForNotebook(notebookId);

  if (threads.length === 0) {
    const thread = await createChatThread(notebookId);
    threads = [thread];
  }

  const initialThreadId = threads[0]?.id ?? null;
  const initialMessages = initialThreadId
    ? await listChatMessagesForThread(initialThreadId)
    : [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Chat</CardTitle>
        <CardDescription>
          Ask grounded questions about your sources with inline citations and thread history.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChatWorkspace
          notebookId={notebookId}
          initialThreads={threads}
          initialThreadId={initialThreadId}
          initialMessages={initialMessages}
          openRouterConfigured={hasOpenRouterEnv()}
        />
      </CardContent>
    </Card>
  );
};

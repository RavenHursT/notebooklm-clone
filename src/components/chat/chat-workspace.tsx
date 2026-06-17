"use client";

import { DefaultChatTransport, type UIMessage } from "ai";
import { useChat } from "@ai-sdk/react";
import { PanelLeftOpen } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";

import {
  createNotebookChatThread,
  deleteNotebookChatThread,
  loadNotebookChatMessages,
} from "@/app/notebooks/[notebookId]/chat-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { StoredChatMessage } from "@/lib/db/queries/chat";
import { getMissingEnvVarMessage } from "@/lib/env-setup";
import type { Citation } from "@/lib/schemas";
import type { ChatThread } from "@/lib/supabase/database.types";

import { ChatMessageList } from "./chat-message-list";
import { ChatThreadList } from "./chat-thread-list";

type ChatWorkspaceProps = {
  notebookId: string;
  initialThreads: ChatThread[];
  initialThreadId: string | null;
  initialMessages: StoredChatMessage[];
  openRouterConfigured: boolean;
};

const MOBILE_THREAD_QUERY = "(max-width: 767px)";

const toUiMessages = (messages: StoredChatMessage[]): UIMessage[] =>
  messages
    .filter((message) => message.role === "user" || message.role === "assistant")
    .map((message) => ({
      id: message.id,
      role: message.role,
      parts: [{ type: "text", text: message.content }],
    }));

const buildStoredCitationMap = (messages: StoredChatMessage[]) =>
  messages.reduce<Record<string, Citation[]>>((accumulator, message) => {
    if (message.citations.length > 0) {
      accumulator[message.id] = message.citations;
    }

    return accumulator;
  }, {});

export const ChatWorkspace = ({
  notebookId,
  initialThreads,
  initialThreadId,
  initialMessages,
  openRouterConfigured,
}: ChatWorkspaceProps) => {
  const router = useRouter();
  const [threads, setThreads] = useState(initialThreads);
  const [selectedThreadId, setSelectedThreadId] = useState(initialThreadId);
  const [storedMessages, setStoredMessages] = useState(initialMessages);
  const [storedCitationsByMessageId, setStoredCitationsByMessageId] = useState(
    buildStoredCitationMap(initialMessages),
  );
  const [input, setInput] = useState("");
  const [threadsExpanded, setThreadsExpanded] = useState(false);
  const [isThreadPending, startThreadTransition] = useTransition();

  useEffect(() => {
    const mediaQuery = window.matchMedia(MOBILE_THREAD_QUERY);
    const syncThreadsExpanded = () => {
      setThreadsExpanded(!mediaQuery.matches);
    };

    syncThreadsExpanded();
    mediaQuery.addEventListener("change", syncThreadsExpanded);

    return () => {
      mediaQuery.removeEventListener("change", syncThreadsExpanded);
    };
  }, []);

  const collapseThreadsOnMobile = () => {
    if (window.matchMedia(MOBILE_THREAD_QUERY).matches) {
      setThreadsExpanded(false);
    }
  };

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: {
          notebookId,
          threadId: selectedThreadId ?? undefined,
        },
      }),
    [notebookId, selectedThreadId],
  );

  const { messages, sendMessage, status, setMessages } = useChat({
    id: selectedThreadId ?? "new-chat",
    messages: toUiMessages(storedMessages),
    transport,
    onFinish: () => {
      void (async () => {
        if (!selectedThreadId) {
          router.refresh();
          return;
        }

        const refreshedMessages = await loadNotebookChatMessages(
          selectedThreadId,
          notebookId,
        );

        setStoredMessages(refreshedMessages);
        setStoredCitationsByMessageId(buildStoredCitationMap(refreshedMessages));
        setMessages(toUiMessages(refreshedMessages));
        router.refresh();
      })();
    },
  });

  const handleSelectThread = (threadId: string) => {
    startThreadTransition(async () => {
      const nextMessages = await loadNotebookChatMessages(threadId, notebookId);

      setSelectedThreadId(threadId);
      setStoredMessages(nextMessages);
      setStoredCitationsByMessageId(buildStoredCitationMap(nextMessages));
      setMessages(toUiMessages(nextMessages));
      collapseThreadsOnMobile();
    });
  };

  const handleCreateThread = () => {
    startThreadTransition(async () => {
      const thread = await createNotebookChatThread(notebookId);

      setThreads((current) => [thread, ...current]);
      setSelectedThreadId(thread.id);
      setStoredMessages([]);
      setStoredCitationsByMessageId({});
      setMessages([]);
      collapseThreadsOnMobile();
      router.refresh();
    });
  };

  const handleDeleteThread = (threadId: string) => {
    startThreadTransition(async () => {
      await deleteNotebookChatThread(threadId, notebookId);

      const nextThreads = threads.filter((thread) => thread.id !== threadId);
      const nextThreadId = nextThreads[0]?.id ?? null;

      setThreads(nextThreads);
      setSelectedThreadId(nextThreadId);

      if (nextThreadId) {
        const nextMessages = await loadNotebookChatMessages(nextThreadId, notebookId);
        setStoredMessages(nextMessages);
        setStoredCitationsByMessageId(buildStoredCitationMap(nextMessages));
        setMessages(toUiMessages(nextMessages));
      } else {
        setStoredMessages([]);
        setStoredCitationsByMessageId({});
        setMessages([]);
      }

      router.refresh();
    });
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedInput = input.trim();

    if (!trimmedInput || !openRouterConfigured || status === "streaming") {
      return;
    }

    setInput("");

    void sendMessage({
      role: "user",
      parts: [{ type: "text", text: trimmedInput }],
    });
  };

  const selectedThread = threads.find((thread) => thread.id === selectedThreadId);

  return (
    <div
      className="
        border-border
        flex
        h-[min(70vh,720px)]
        min-h-[420px]
        flex-col
        overflow-hidden
        rounded-xl
        border
        md:flex-row
      "
    >
      <ChatThreadList
        threads={threads}
        selectedThreadId={selectedThreadId}
        expanded={threadsExpanded}
        onToggleExpanded={() => setThreadsExpanded((current) => !current)}
        onSelectThread={handleSelectThread}
        onCreateThread={handleCreateThread}
        onDeleteThread={handleDeleteThread}
      />
      <div
        className="
          flex
          min-h-0
          min-w-0
          flex-1
          flex-col
        "
      >
        {!threadsExpanded ? (
          <div
            className="
              border-border
              hidden
              shrink-0
              items-center
              gap-2
              border-b
              px-3
              py-2
              md:flex
            "
          >
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setThreadsExpanded(true)}
              aria-label="Show threads"
            >
              <PanelLeftOpen className="size-4" />
            </Button>
            <span
              className="
                text-muted-foreground
                truncate
                text-sm
              "
            >
              {selectedThread?.title ?? "Chat"}
            </span>
          </div>
        ) : null}
        {!openRouterConfigured ? (
          <div
            className="
              border-amber-200
              bg-amber-50
              text-amber-900
              shrink-0
              border-b
              px-4
              py-3
              text-sm
            "
          >
            {getMissingEnvVarMessage("OPENROUTER_API_KEY")}
          </div>
        ) : null}
        <ScrollArea
          className="
            min-h-0
            flex-1
          "
        >
          <ChatMessageList
            notebookId={notebookId}
            messages={messages}
            storedCitationsByMessageId={storedCitationsByMessageId}
            isStreaming={status === "streaming"}
          />
        </ScrollArea>
        <form
          onSubmit={handleSubmit}
          className="
            border-border
            flex
            shrink-0
            gap-2
            border-t
            p-4
          "
        >
          <Input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask about your sources or try find sources about …"
            disabled={!openRouterConfigured || isThreadPending || status === "streaming"}
          />
          <Button
            type="submit"
            disabled={
              !openRouterConfigured ||
              !input.trim() ||
              isThreadPending ||
              status === "streaming"
            }
          >
            Send
          </Button>
        </form>
      </div>
    </div>
  );
};

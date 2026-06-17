"use client";

import type { UIMessage } from "ai";

import { LoadingEllipsis } from "@/components/ui/loading-ellipsis";
import type { Citation } from "@/lib/schemas";
import {
  renderMessageWithCitations,
  splitGroundedCitations,
} from "@/lib/chat/message-utils";

import { ChatDiscoverResults } from "./chat-discover-results";

type ChatMessageListProps = {
  notebookId: string;
  messages: UIMessage[];
  storedCitationsByMessageId: Record<string, Citation[]>;
  isStreaming: boolean;
};

const getMessageText = (message: UIMessage) =>
  message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("");

export const ChatMessageList = ({
  notebookId,
  messages,
  storedCitationsByMessageId,
  isStreaming,
}: ChatMessageListProps) => {
  const visibleMessages = messages.filter((message) => message.role !== "system");

  if (visibleMessages.length === 0) {
    return (
      <div
        className="
          text-muted-foreground
          flex
          min-h-48
          items-center
          justify-center
          px-6
          text-center
          text-sm
        "
      >
        Ask a question grounded in your notebook sources, or try &quot;find sources about
        …&quot; to discover links on the web.
      </div>
    );
  }

  return (
    <div
      className="
        flex
        flex-col
        gap-4
        px-4
        py-4
      "
    >
      {visibleMessages.map((message) => {
        const text = getMessageText(message);
        const storedCitations = storedCitationsByMessageId[message.id] ?? [];
        const { groundedCitations, discoverCandidates } =
          splitGroundedCitations(storedCitations);
        const parts = renderMessageWithCitations(text);
        const isAssistant = message.role === "assistant";
        const isEmptyStreamingAssistant =
          isAssistant && isStreaming && !text.trim() && message.id === visibleMessages.at(-1)?.id;

        return (
          <div
            key={message.id}
            className={`
              flex
              ${isAssistant ? "justify-start" : "justify-end"}
            `}
          >
            <div
              className={`
                max-w-[85%]
                rounded-2xl
                px-4
                py-3
                text-sm
                leading-6
                ${isAssistant ? "bg-muted text-foreground" : "bg-primary text-primary-foreground"}
              `}
            >
              {isEmptyStreamingAssistant ? (
                <LoadingEllipsis />
              ) : (
                <div
                  className="
                    whitespace-pre-wrap
                  "
                >
                  {parts.map((part, index) =>
                    part.type === "citation" ? (
                      <span
                        key={`${message.id}-citation-${index}`}
                        className="
                          bg-background/70
                          text-foreground
                          mx-0.5
                          inline-flex
                          rounded-md
                          px-1.5
                          py-0.5
                          text-xs
                          font-medium
                        "
                      >
                        {part.value}
                      </span>
                    ) : (
                      <span key={`${message.id}-text-${index}`}>{part.value}</span>
                    ),
                  )}
                </div>
              )}
              {discoverCandidates.length > 0 ? (
                <ChatDiscoverResults
                  notebookId={notebookId}
                  candidates={discoverCandidates}
                />
              ) : null}
              {groundedCitations.length > 0 ? (
                <div
                  className="
                    mt-3
                    flex
                    flex-col
                    gap-2
                    border-t
                    border-black/10
                    pt-3
                  "
                >
                  <span className="text-xs font-medium uppercase tracking-wide opacity-70">
                    Sources
                  </span>
                  {groundedCitations.map((citation) => (
                    <div
                      key={citation.chunkId}
                      className="
                        bg-background/60
                        rounded-lg
                        px-3
                        py-2
                        text-xs
                      "
                    >
                      <div className="font-medium">{citation.documentName}</div>
                      <p
                        className="
                          text-muted-foreground
                          mt-1
                          line-clamp-3
                        "
                      >
                        {citation.content}
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};

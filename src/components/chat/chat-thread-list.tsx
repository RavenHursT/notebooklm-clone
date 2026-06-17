"use client";

import { ChevronDown, ChevronLeft, Plus, Trash2 } from "lucide-react";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { ChatThread } from "@/lib/supabase/database.types";

type ChatThreadListProps = {
  threads: ChatThread[];
  selectedThreadId: string | null;
  expanded: boolean;
  onToggleExpanded: () => void;
  onSelectThread: (threadId: string) => void;
  onCreateThread: () => void;
  onDeleteThread: (threadId: string) => void;
};

export const ChatThreadList = ({
  threads,
  selectedThreadId,
  expanded,
  onToggleExpanded,
  onSelectThread,
  onCreateThread,
  onDeleteThread,
}: ChatThreadListProps) => {
  const [isPending, startTransition] = useTransition();
  const selectedThread = threads.find((thread) => thread.id === selectedThreadId);

  return (
    <div
      className={`
        border-border
        flex
        shrink-0
        flex-col
        border-b
        transition-[width,max-height]
        duration-200
        md:h-full
        md:border-b-0
        md:border-r
        ${expanded ? "md:w-64" : "md:w-0 md:overflow-hidden md:border-r-0"}
      `}
    >
      <div
        className={`
          flex
          items-center
          justify-between
          gap-2
          border-b
          px-3
          py-3
          ${expanded ? "" : "md:hidden"}
        `}
      >
        <div
          className="
            flex
            min-w-0
            flex-1
            items-center
            gap-2
          "
        >
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onToggleExpanded}
            aria-expanded={expanded}
            aria-label={expanded ? "Collapse threads" : "Expand threads"}
          >
            <ChevronDown
              className={`
                size-4
                transition-transform
                md:hidden
                ${expanded ? "rotate-180" : ""}
              `}
            />
            <ChevronLeft className="hidden size-4 md:block" />
          </Button>
          <div
            className="
              flex
              min-w-0
              flex-col
            "
          >
            <span className="text-sm font-medium">Threads</span>
            {!expanded && selectedThread ? (
              <span
                className="
                  text-muted-foreground
                  truncate
                  text-xs
                  md:hidden
                "
              >
                {selectedThread.title}
              </span>
            ) : null}
          </div>
        </div>
        {expanded ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onCreateThread}
            disabled={isPending}
            aria-label="New chat thread"
          >
            <Plus className="size-4" />
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onCreateThread}
            disabled={isPending}
            aria-label="New chat thread"
            className="md:hidden"
          >
            <Plus className="size-4" />
          </Button>
        )}
      </div>
      {expanded ? (
        <ScrollArea
          className="
            max-h-40
            min-h-0
            md:max-h-none
            md:flex-1
          "
        >
          <div
            className="
              flex
              flex-col
              gap-1
              p-2
            "
          >
            {threads.length === 0 ? (
              <p
                className="
                  text-muted-foreground
                  px-2
                  py-3
                  text-sm
                "
              >
                No chats yet.
              </p>
            ) : (
              threads.map((thread) => {
                const isSelected = thread.id === selectedThreadId;

                return (
                  <div
                    key={thread.id}
                    className={`
                      group
                      flex
                      items-center
                      gap-1
                      rounded-lg
                      px-2
                      py-1
                      ${isSelected ? "bg-muted" : "hover:bg-muted/60"}
                    `}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectThread(thread.id)}
                      className="
                        min-w-0
                        flex-1
                        truncate
                        px-1
                        py-2
                        text-left
                        text-sm
                      "
                    >
                      {thread.title}
                    </button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="
                        opacity-0
                        group-hover:opacity-100
                      "
                      onClick={() => {
                        startTransition(() => {
                          onDeleteThread(thread.id);
                        });
                      }}
                      aria-label={`Delete ${thread.title}`}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                );
              })
            )}
          </div>
        </ScrollArea>
      ) : null}
    </div>
  );
};

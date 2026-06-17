import { createClient } from "@/lib/supabase/server";
import type { Citation } from "@/lib/schemas";
import type { ChatMessage, ChatThread } from "@/lib/supabase/database.types";

export type StoredChatMessage = ChatMessage & {
  citations: Citation[];
};

const parseCitations = (value: unknown): Citation[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(
    (item): item is Citation =>
      Boolean(item) &&
      typeof item === "object" &&
      "chunkId" in item &&
      "documentId" in item &&
      "documentName" in item &&
      "content" in item,
  );
};

export const listChatThreadsForNotebook = async (
  notebookId: string,
): Promise<ChatThread[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("chat_threads")
    .select("*")
    .eq("notebook_id", notebookId)
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return data ?? [];
};

export const listChatMessagesForThread = async (
  threadId: string,
): Promise<StoredChatMessage[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("chat_messages")
    .select("*")
    .eq("thread_id", threadId)
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []).map((message) => ({
    ...message,
    citations: parseCitations(message.citations),
  }));
};

export const createChatThread = async (notebookId: string, title = "New chat") => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("chat_threads")
    .insert({ notebook_id: notebookId, title })
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return data;
};

export const updateChatThreadTitle = async (threadId: string, title: string) => {
  const supabase = await createClient();
  const { error } = await supabase
    .from("chat_threads")
    .update({ title })
    .eq("id", threadId);

  if (error) {
    throw error;
  }
};

export const insertChatMessage = async (input: {
  threadId: string;
  role: "user" | "assistant" | "system";
  content: string;
  citations?: Citation[];
}) => {
  const { threadId, role, content, citations = [] } = input;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("chat_messages")
    .insert({
      thread_id: threadId,
      role,
      content,
      citations,
    })
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return {
    ...data,
    citations: parseCitations(data.citations),
  };
};

export const getChatThreadById = async (threadId: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("chat_threads")
    .select("*")
    .eq("id", threadId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
};

export const buildThreadTitle = (message: string) => {
  const trimmed = message.trim();

  return trimmed.length <= 60 ? trimmed : `${trimmed.slice(0, 57)}...`;
};

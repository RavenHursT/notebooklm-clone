"use server";

import {
  createChatThread,
  getChatThreadById,
  listChatMessagesForThread,
} from "@/lib/db/queries/chat";
import { getNotebookById } from "@/lib/db/queries/notebooks";
import { revalidateNotebookWorkspace } from "@/lib/notebooks/revalidate";
import { createClient } from "@/lib/supabase/server";

const revalidateNotebookChat = (notebookId: string) => {
  revalidateNotebookWorkspace(notebookId);
};

const assertNotebookAccess = async (notebookId: string) => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized.");
  }

  const notebook = await getNotebookById(notebookId);

  if (!notebook || notebook.user_id !== user.id) {
    throw new Error("Notebook not found.");
  }

  return notebook;
};

export const createNotebookChatThread = async (notebookId: string) => {
  await assertNotebookAccess(notebookId);
  const thread = await createChatThread(notebookId);
  revalidateNotebookChat(notebookId);

  return thread;
};

export const loadNotebookChatMessages = async (threadId: string, notebookId: string) => {
  await assertNotebookAccess(notebookId);
  const thread = await getChatThreadById(threadId);

  if (!thread || thread.notebook_id !== notebookId) {
    throw new Error("Chat thread not found.");
  }

  return listChatMessagesForThread(threadId);
};

export const deleteNotebookChatThread = async (threadId: string, notebookId: string) => {
  await assertNotebookAccess(notebookId);
  const thread = await getChatThreadById(threadId);

  if (!thread || thread.notebook_id !== notebookId) {
    throw new Error("Chat thread not found.");
  }

  const supabase = await createClient();
  const { error } = await supabase.from("chat_threads").delete().eq("id", threadId);

  if (error) {
    throw error;
  }

  revalidateNotebookChat(notebookId);
};

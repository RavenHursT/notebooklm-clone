import { createClient } from "@/lib/supabase/server";
import type { Notebook } from "@/lib/supabase/database.types";

export const listNotebooksForUser = async (): Promise<Notebook[]> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return [];
  }

  const { data, error } = await supabase
    .from("notebooks")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return data ?? [];
};

export const getNotebookById = async (notebookId: string) => {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("notebooks")
    .select("*")
    .eq("id", notebookId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
};

export const updateNotebookForUser = async (
  notebookId: string,
  title: string,
) => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("You must be logged in to update a notebook.");
  }

  const { data, error } = await supabase
    .from("notebooks")
    .update({ title })
    .eq("id", notebookId)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return data;
};

export const deleteNotebookForUser = async (notebookId: string) => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("You must be logged in to delete a notebook.");
  }

  const { error } = await supabase
    .from("notebooks")
    .delete()
    .eq("id", notebookId)
    .eq("user_id", user.id);

  if (error) {
    throw error;
  }
};

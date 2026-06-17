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

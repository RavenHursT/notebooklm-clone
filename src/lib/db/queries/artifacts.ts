import type { Json } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type Artifact = {
  id: string;
  notebook_id: string;
  type: "summary" | "mindmap" | "quiz" | "flashcards" | "report";
  status: "pending" | "processing" | "ready" | "failed";
  payload: Json;
  created_at: string;
};

export type ArtifactType = Artifact["type"];

export const listArtifactsForNotebook = async (notebookId: string): Promise<Artifact[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("artifacts")
    .select("*")
    .eq("notebook_id", notebookId)
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as Artifact[];
};

export const getArtifactById = async (artifactId: string): Promise<Artifact | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("artifacts")
    .select("*")
    .eq("id", artifactId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (data as Artifact | null) ?? null;
};

export const createArtifactJob = async (input: {
  notebookId: string;
  type: ArtifactType;
}) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("artifacts")
    .insert({
      notebook_id: input.notebookId,
      type: input.type,
      status: "processing",
      payload: {},
    })
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return data as Artifact;
};

export const markArtifactReady = async (artifactId: string, payload: Json) => {
  const { markArtifactJobReady } = await import("@/lib/db/queries/artifact-jobs");

  return markArtifactJobReady(artifactId, payload);
};

export const markArtifactFailed = async (artifactId: string, errorMessage: string) => {
  const { markArtifactJobFailed } = await import("@/lib/db/queries/artifact-jobs");

  return markArtifactJobFailed(artifactId, errorMessage);
};

export const updateArtifactProgress = async (artifactId: string, stage: string) => {
  const { updateArtifactJobProgress } = await import("@/lib/db/queries/artifact-jobs");

  return updateArtifactJobProgress(artifactId, stage);
};

export const deleteArtifact = async (artifactId: string, notebookId: string) => {
  const supabase = await createClient();
  const { error } = await supabase
    .from("artifacts")
    .delete()
    .eq("id", artifactId)
    .eq("notebook_id", notebookId);

  if (error) {
    throw error;
  }
};

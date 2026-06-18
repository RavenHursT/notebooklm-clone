import type { Json } from "@/lib/supabase/database.types";
import { createServiceClient } from "@/lib/supabase/service";

import type { Artifact } from "./artifacts";

export const getArtifactJobById = async (artifactId: string): Promise<Artifact | null> => {
  const supabase = createServiceClient();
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

export const updateArtifactJobProgress = async (artifactId: string, stage: string) => {
  const supabase = createServiceClient();
  const { error } = await supabase
    .from("artifacts")
    .update({
      payload: { stage },
    })
    .eq("id", artifactId)
    .eq("status", "processing");

  if (error) {
    throw error;
  }
};

export const markArtifactJobReady = async (artifactId: string, payload: Json) => {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("artifacts")
    .update({
      status: "ready",
      payload,
    })
    .eq("id", artifactId)
    .select("*")
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (data as Artifact | null) ?? null;
};

export const markArtifactJobFailed = async (artifactId: string, errorMessage: string) => {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("artifacts")
    .update({
      status: "failed",
      payload: { error: errorMessage },
    })
    .eq("id", artifactId)
    .select("*")
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (data as Artifact | null) ?? null;
};

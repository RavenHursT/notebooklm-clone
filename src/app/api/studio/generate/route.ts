import { start } from "workflow/api";

import { createArtifactJob } from "@/lib/db/queries/artifacts";
import { getNotebookById } from "@/lib/db/queries/notebooks";
import { hasOpenRouterEnv } from "@/lib/ai/models";
import { revalidateNotebookWorkspace } from "@/lib/notebooks/revalidate";
import { studioGenerateRequestSchema } from "@/lib/schemas/studio";
import { createClient } from "@/lib/supabase/server";
import { processArtifactWorkflow } from "@/workflows/process-artifact";

export const dynamic = "force-dynamic";

export const POST = async (request: Request) => {
  const body = await request.json();
  const parsed = studioGenerateRequestSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid studio request." }, { status: 400 });
  }

  if (!hasOpenRouterEnv()) {
    return Response.json(
      { error: "OPENROUTER_API_KEY is not configured." },
      { status: 503 },
    );
  }

  const { notebookId, type } = parsed.data;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const notebook = await getNotebookById(notebookId);

  if (!notebook || notebook.user_id !== user.id) {
    return Response.json({ error: "Notebook not found." }, { status: 404 });
  }

  const artifact = await createArtifactJob({ notebookId, type });

  await start(processArtifactWorkflow, [
    {
      artifactId: artifact.id,
      notebookId,
      notebookTitle: notebook.title,
      artifactType: type,
    },
  ]);

  revalidateNotebookWorkspace(notebookId);

  return Response.json({
    artifactId: artifact.id,
    type: artifact.type,
    status: artifact.status,
  });
};

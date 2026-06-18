import { getArtifactById } from "@/lib/db/queries/artifacts";
import { getNotebookById } from "@/lib/db/queries/notebooks";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type ArtifactRouteProps = {
  params: Promise<{ artifactId: string }>;
};

export const GET = async (_request: Request, { params }: ArtifactRouteProps) => {
  const { artifactId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const artifact = await getArtifactById(artifactId);

  if (!artifact) {
    return Response.json({ error: "Artifact not found." }, { status: 404 });
  }

  const notebook = await getNotebookById(artifact.notebook_id);

  if (!notebook || notebook.user_id !== user.id) {
    return Response.json({ error: "Artifact not found." }, { status: 404 });
  }

  return Response.json(artifact);
};

import { z } from "zod";

export {
  createNotebookInputSchema,
  updateNotebookInputSchema,
  deleteNotebookInputSchema,
  uploadDocumentInputSchema,
  registerUploadedDocumentInputSchema,
  deleteDocumentInputSchema,
  retryDocumentInputSchema,
  addSourceFromUrlInputSchema,
  discoverSourcesInputSchema,
  discoveredSourceCandidateSchema,
  discoverSourcesResultSchema,
  sourceOriginSchema,
} from "./notebook";
export type {
  CreateNotebookInput,
  UpdateNotebookInput,
  DeleteNotebookInput,
  UploadDocumentInput,
  RegisterUploadedDocumentInput,
  DeleteDocumentInput,
  RetryDocumentInput,
  AddSourceFromUrlInput,
  DiscoverSourcesInput,
  DiscoveredSourceCandidate,
  DiscoverSourcesResult,
  SourceOrigin,
} from "./notebook";

export { chatRequestSchema, chatApiRequestSchema, citationSchema, chatDiscoverPayloadSchema } from "./chat";
export type { ChatRequest, ChatApiRequest, Citation, ChatDiscoverPayload } from "./chat";

export {
  artifactTypeSchema,
  studioGenerateRequestSchema,
  summaryArtifactSchema,
  mindMapArtifactSchema,
  quizArtifactSchema,
  flashcardsArtifactSchema,
  reportArtifactSchema,
} from "./studio";
export type { StudioGenerateRequest } from "./studio";

export const signInInputSchema = z.object({
  email: z.email(),
  password: z.string().min(6),
});

export const signUpInputSchema = z.object({
  email: z.email(),
  password: z.string().min(6),
});

export type SignInInput = z.infer<typeof signInInputSchema>;
export type SignUpInput = z.infer<typeof signUpInputSchema>;

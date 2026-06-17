import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  streamText,
  type UIMessage,
} from "ai";

import { runChatAgent } from "@/lib/agents/chat-agent";
import { runDiscoverSources } from "@/lib/agents/discover-sources";
import { getChatModel, getChatFallbackModel } from "@/lib/ai/openrouter-provider";
import { isRateLimitError } from "@/lib/ai/openrouter-client";
import { hasOpenRouterEnv, hasTavilyEnv } from "@/lib/ai/models";
import {
  buildThreadTitle,
  createChatThread,
  getChatThreadById,
  insertChatMessage,
  updateChatThreadTitle,
} from "@/lib/db/queries/chat";
import { getNotebookById } from "@/lib/db/queries/notebooks";
import { chatApiRequestSchema, type Citation } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

type ChatMessagePart = {
  type: string;
  text?: string;
};

type IncomingMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  parts: ChatMessagePart[];
};

const getTextFromMessage = (message: IncomingMessage) =>
  message.parts
    .filter((part) => part.type === "text" && part.text)
    .map((part) => part.text)
    .join("");

const buildDiscoverContent = (query: string, candidateCount: number) =>
  candidateCount > 0
    ? `I found ${candidateCount} source${candidateCount === 1 ? "" : "s"} about "${query}". Select links below to add them to your notebook.`
    : `I couldn't find web sources about "${query}". Try rephrasing your search.`;

const buildDiscoverCitations = (
  query: string,
  candidates: Array<{
    title: string;
    url: string;
    snippet: string;
    relevanceScore: number;
  }>,
): Citation[] =>
  candidates.map((candidate) => ({
    chunkId: crypto.randomUUID(),
    documentId: crypto.randomUUID(),
    documentName: candidate.title,
    content: JSON.stringify({
      discover: true,
      query,
      url: candidate.url,
      snippet: candidate.snippet,
      relevanceScore: candidate.relevanceScore,
    }),
  }));

const ensureThread = async (notebookId: string, threadId: string | undefined, title: string) => {
  if (threadId) {
    const existingThread = await getChatThreadById(threadId);

    if (existingThread?.notebook_id === notebookId) {
      return existingThread;
    }
  }

  return createChatThread(notebookId, title);
};

const persistAssistantMessage = async (input: {
  threadId: string;
  content: string;
  citations?: Citation[];
}) => {
  const { threadId, content, citations = [] } = input;

  if (!content.trim()) {
    return;
  }

  await insertChatMessage({
    threadId,
    role: "assistant",
    content,
    citations,
  });
};

const streamAssistantText = async (input: {
  messages: IncomingMessage[];
  systemPrompt: string;
  threadId: string;
  citations: Citation[];
}) => {
  const { messages, systemPrompt, threadId, citations } = input;
  const modelMessages = await convertToModelMessages(
    messages.filter((message) => message.role !== "system") as UIMessage[],
  );

  const runStream = (useFallback: boolean) =>
    streamText({
      model: useFallback ? getChatFallbackModel() : getChatModel(),
      system: systemPrompt,
      messages: modelMessages,
    });

  let result;

  try {
    result = runStream(false);
  } catch (error) {
    if (!isRateLimitError(error)) {
      throw error;
    }

    result = runStream(true);
  }

  return result.toUIMessageStreamResponse({
    originalMessages: messages as UIMessage[],
    headers: {
      "X-Thread-Id": threadId,
    },
    onFinish: async ({ responseMessage }) => {
      const content = getTextFromMessage(responseMessage as IncomingMessage);

      await persistAssistantMessage({
        threadId,
        content,
        citations,
      });
    },
  });
};

const streamDiscoverResponse = async (input: {
  messages: IncomingMessage[];
  threadId: string;
  query: string;
  content: string;
  citations: Citation[];
}) => {
  const { messages, threadId, content, citations } = input;

  const stream = createUIMessageStream({
    originalMessages: messages as UIMessage[],
    execute: ({ writer }) => {
      const id = crypto.randomUUID();

      writer.write({ type: "text-start", id });
      writer.write({ type: "text-delta", id, delta: content });
      writer.write({ type: "text-end", id });
    },
    onFinish: async () => {
      await persistAssistantMessage({
        threadId,
        content,
        citations,
      });
    },
  });

  return createUIMessageStreamResponse({
    stream,
    headers: {
      "X-Thread-Id": threadId,
    },
  });
};

export const POST = async (request: Request) => {
  const body = await request.json();
  const parsed = chatApiRequestSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid chat request." }, { status: 400 });
  }

  const { notebookId, threadId, messages } = parsed.data;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (!hasOpenRouterEnv()) {
    return Response.json(
      { error: "OPENROUTER_API_KEY is not configured." },
      { status: 503 },
    );
  }

  const notebook = await getNotebookById(notebookId);

  if (!notebook || notebook.user_id !== user.id) {
    return Response.json({ error: "Notebook not found." }, { status: 404 });
  }

  const lastUserMessage = [...messages].reverse().find((message) => message.role === "user");

  if (!lastUserMessage) {
    return Response.json({ error: "Missing user message." }, { status: 400 });
  }

  const question = getTextFromMessage(lastUserMessage);

  if (!question.trim()) {
    return Response.json({ error: "Message cannot be empty." }, { status: 400 });
  }

  const thread = await ensureThread(
    notebookId,
    threadId,
    buildThreadTitle(question),
  );
  const resolvedThreadId = thread.id;

  if (thread.title === "New chat") {
    await updateChatThreadTitle(resolvedThreadId, buildThreadTitle(question));
  }

  await insertChatMessage({
    threadId: resolvedThreadId,
    role: "user",
    content: question,
  });

  const agentResult = await runChatAgent({
    notebookId,
    question,
    notebookTitle: notebook.title,
  });

  if (agentResult.kind === "discover") {
    if (!hasTavilyEnv()) {
      const content = "TAVILY_API_KEY is not configured, so source discovery is unavailable.";

      return streamDiscoverResponse({
        messages,
        threadId: resolvedThreadId,
        query: agentResult.query,
        content,
        citations: [],
      });
    }

    const discoverResult = await runDiscoverSources({
      query: agentResult.query,
      notebookTitle: notebook.title,
    });
    const content = buildDiscoverContent(
      discoverResult.query,
      discoverResult.candidates.length,
    );
    const citations = buildDiscoverCitations(
      discoverResult.query,
      discoverResult.candidates,
    );

    return streamDiscoverResponse({
      messages,
      threadId: resolvedThreadId,
      query: discoverResult.query,
      content,
      citations,
    });
  }

  return streamAssistantText({
    messages,
    systemPrompt: agentResult.systemPrompt,
    threadId: resolvedThreadId,
    citations: agentResult.citations,
  });
};

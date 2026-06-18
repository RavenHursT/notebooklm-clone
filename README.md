# NotebookLM Clone

A NotebookLM-style app: upload documents, chat with grounded RAG answers, and generate studio artifacts (summaries, mind maps, quizzes, and more).

## Stack

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS 4 + shadcn/ui
- Supabase (`nlm` schema, Auth, Storage, pgvector)
- OpenRouter + Vercel AI SDK — Phase 4 chat streaming
- LangGraph agent orchestration — Phases 3–5

## Auth (Phase 2)

- Email/password sign-up and login (email confirmation disabled in Supabase)
- Google OAuth via **Continue with Google** on `/login` and `/signup`
- Set `NEXT_PUBLIC_SITE_URL` in production (e.g. `https://notebooklm-clone-dun.vercel.app`) so OAuth redirects return to the deployed app
- Configure Google provider in [Supabase Auth](https://supabase.com/dashboard/project/btkosmrvhzsjewpjgjfi/auth/providers)
- In Supabase **URL Configuration**, set Site URL to your production URL and add redirect URLs:
  - `http://localhost:3000/auth/callback`
  - `https://notebooklm-clone-dun.vercel.app/auth/callback`

## Chat (Phase 4)

- Grounded RAG chat with streaming responses via OpenRouter and the Vercel AI SDK
- Inline citations like `[source: documentName#chunkIndex]` plus source excerpts
- Thread sidebar with persisted history in `nlm.chat_threads` and `nlm.chat_messages`
- Ask `find sources about …` in chat to run Tavily discovery and add links to the notebook
- Requires `OPENROUTER_API_KEY` for chat and embeddings; `TAVILY_API_KEY` for chat-triggered discovery

## Studio (Phase 5.5)

- Generate summary, mind map, quiz, flashcards, and report artifacts from notebook sources
- Vercel Workflow pipeline with mandatory step-split: load summaries → retrieve chunks → assemble context → generate (report uses outline + body steps) → validate → critique → persist
- POST `/api/studio/generate` returns immediately; each step runs as its own durable invocation (≤300s on Hobby)
- Supabase Realtime push updates on `nlm.artifacts` for progress stages and completion toasts
- Delete artifacts from the Studio history list (including in-flight jobs)
- Requires `OPENROUTER_API_KEY` and `SUPABASE_SECRET_KEY` (service role for workflow DB writes)
- Inspect workflow runs locally with `npx workflow inspect runs` or `npx workflow web`

## Documents (Phase 3)

- Upload `.txt`, `.md`, `.pdf`, or `.docx` sources (max 20 MB) from a notebook workspace
- Paste a public URL or use **Discover** (Tavily web search) to find sources, then confirm which links to add
- Background ingest: parse → LangChain chunk (800 / 150 overlap) → OpenRouter Nemotron embeddings → auto-summary
- Requires `OPENROUTER_API_KEY` in `.env.local` for embedding and summary generation
- Requires `TAVILY_API_KEY` in `.env.local` for web source discovery

## Local development

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start dev server |
| `pnpm build` | Production build |
| `pnpm typecheck` | TypeScript check |
| `pnpm lint` | ESLint |

## Deployment

- **CI:** GitHub Actions runs `typecheck`, `lint`, and `build` on push/PR to `main`.
- **Vercel:** Import this repo and deploy; production shows a "Connected to Vercel" badge when `VERCEL=1`.

## Product requirements

See [PRODUCT-REQUIREMENTS-DOCUMENT.md](./PRODUCT-REQUIREMENTS-DOCUMENT.md).

# NotebookLM Clone

A NotebookLM-style app: upload documents, chat with grounded RAG answers, and generate studio artifacts (summaries, mind maps, quizzes, and more).

## Stack

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS 4 + shadcn/ui
- Supabase (Postgres + Auth + Storage + pgvector) — Phase 2+
- OpenRouter + Vercel AI SDK — Phase 3+
- LangGraph agent orchestration — Phase 4+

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

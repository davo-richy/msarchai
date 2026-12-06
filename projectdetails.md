# MS Arch

An AI-powered system architecture generator — describe your app idea in plain English and get production-grade architecture diagrams, database schemas, API contracts, security reviews, deployment plans, READMEs, and master AI prompts.

## Run & Operate

- `pnpm install` — install every workspace package
- `pnpm --filter @workspace/ms-arch run dev` — run the frontend (port 21230)
- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages

The frontend proxies `/api/*` to `http://127.0.0.1:8080` in dev (override with `API_PROXY_TARGET`). `VITE_PREVIEW_HOST` adds an extra allowed host for remote preview browsers.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite 7 + Tailwind CSS 4 (`artifacts/ms-arch`)
- API: Express 5 (`api-server` artifact) + Vercel serverless function (`api/run-agent.ts`)
- AI: Azure AI Foundry (Azure OpenAI)
- Build: esbuild (ESM bundle for the API), Vite (frontend)

## Where things live

- `artifacts/ms-arch/` — React frontend (workspace, history, theme toggle)
- `artifacts/ms-arch/src/lib/agents.ts` — agent catalogue used by the UI
- `artifacts/api-server/src/lib/agents.ts` — prompts, validation, retries and the Azure client (shared by both runtimes)
- `artifacts/api-server/src/routes/agent.ts` — Express route for local dev
- `api/run-agent.ts` — Vercel serverless function; imports the shared agent module
- `vercel.json` — Vercel deployment config (builds ms-arch, routes `/api/*` to the serverless function, 60s function budget)

## Architecture decisions

- Dual API setup: `api/run-agent.ts` for Vercel production, `artifacts/api-server` for local dev, both importing `artifacts/api-server/src/lib/agents.ts`
- Azure AI Foundry: auto-detects `.openai.azure.com` vs Foundry project vs serverless endpoints
- API version defaults to `2025-01-01-preview` (overridable via `AZURE_FOUNDRY_API_VERSION`)
- Agent calls retry 429/5xx twice with exponential backoff and abort after 90s
- Input is validated server-side (concept 10–6000 chars, stack ≤ 240 chars, known agent id)

## Product

- Workspace page: describe an app concept, pick a tech stack, choose specialists, run them in parallel
- Seven outputs: ASCII architecture diagram, PostgreSQL schema, OpenAPI 3.1 contract, STRIDE threat model, deployment plan, beginner README, master AI prompt
- Per-section status, timing, word count, copy, download and regenerate
- Whole-blueprint Markdown export/copy, share links that prefill the workspace, `⌘/Ctrl + Enter` to run
- History page: search, reopen, copy, export, delete (localStorage, max 50)
- Dark/light mode toggle with localStorage persistence

## Vercel Deployment

Required environment variables in Vercel:
- `AZURE_FOUNDRY_ENDPOINT` — your Azure endpoint URL
- `AZURE_FOUNDRY_API_KEY` — your Azure API key
- `AZURE_FOUNDRY_DEPLOYMENT` — your model deployment name
- `AZURE_FOUNDRY_API_VERSION` — (optional) defaults to `2025-01-01-preview`

## Gotchas

- The API version `2024-05-01-preview` was retired by Azure — the fix uses `2025-01-01-preview`
- For `.openai.azure.com` endpoints: URL includes api-version query param and uses `api-key` header
- For Azure AI Foundry serverless endpoints (non-OpenAI): URL has no `api-version`, uses `Authorization: Bearer` header
- Always check your Azure portal for the exact supported API versions for your deployment
- `artifacts/mockup-sandbox` is an incomplete upload (no `src/lib`, generated component manifest, Vite config or tsconfig) and still fails the root typecheck; it is unrelated to the product app

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

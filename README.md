# MS Arch

An AI-powered system architecture generator — describe your app idea in plain English and get production-grade architecture diagrams, database schemas, API contracts, threat models, deployment plans, READMEs, and master AI prompts.

Live: https://msarch-ai.vercel.app

## Run & Operate

- `pnpm install` — install every workspace package
- `pnpm --filter @workspace/ms-arch run dev` — run the frontend (port 21230)
- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages

The frontend proxies `/api/*` to `http://127.0.0.1:8080` in dev (override with `API_PROXY_TARGET`).

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite 7 + Tailwind CSS 4 (`artifacts/ms-arch`)
- API: Express 5 (`api-server` artifact) + Vercel serverless function (`api/run-agent.ts`)
- AI: Azure AI Foundry (Azure OpenAI)
- Build: esbuild (CJS bundle for API), Vite (frontend)

## Where things live

- `artifacts/ms-arch/` — React frontend (workspace, history, theme toggle)
- `artifacts/ms-arch/src/lib/agents.ts` — agent catalogue shown in the UI
- `artifacts/api-server/src/lib/agents.ts` — prompts, validation and the Azure client (single source of truth for both runtimes)
- `artifacts/api-server/src/routes/agent.ts` — Express route for local dev
- `api/run-agent.ts` — Vercel serverless function (used in production on Vercel); imports the same agent module
- `vercel.json` — Vercel deployment config (builds ms-arch, routes `/api/*` to the serverless function)

## Product

Seven specialists run in parallel:

| Agent | Output |
| --- | --- |
| Architecture | ASCII system diagram |
| Database schema | PostgreSQL DDL with keys, indexes and RLS hints |
| API contract | OpenAPI 3.1 YAML |
| Security review | STRIDE threat model and hardening checklist |
| Deployment plan | Environments, CI/CD, scaling thresholds, cost tiers |
| README | Beginner-friendly guide |
| Master prompt | One build brief another model can follow |

Workspace features:

- Plain-English concept + stack presets (or a custom stack) and an optional project name
- Pick which specialists to run; **Deep think** adds scale tiers, reliability and cost reasoning
- Per-section status, timing and word count, with copy / download / regenerate on every card
- Export the whole blueprint as one Markdown file, or copy it to the clipboard
- Share links (`?concept=…&stack=…&deep=1`) that prefill the workspace
- `⌘/Ctrl + Enter` to run; the draft is kept in `localStorage`
- History page: search, reopen, copy, export and delete past blueprints (browser-local, max 50)
- Dark/light theme with `localStorage` persistence

## API

`POST /api/run-agent`

```json
{ "agentId": "architecture", "concept": "…", "stack": "Next.js + Postgres", "deepThink": false }
```

Response: `{ "agentId", "text", "error", "elapsedMs" }`. Invalid input returns `400` with `{ error }`; AI failures return `500` with `{ agentId, text, error: true, message }`.

`GET /api/run-agent` (Vercel) and `GET /api/agents` (Express) return the available agent ids.

The client retries rate limits and 5xx responses with exponential backoff, times out after 90s, and keeps auth/deployment errors distinct.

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

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

This project is already deployed at https://msarch-ai.vercel.app

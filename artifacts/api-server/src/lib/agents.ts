/**
 * Agent catalogue + Azure AI Foundry client.
 *
 * Kept dependency-free so the same source can be bundled by esbuild (local
 * Express server) and by the Vercel function in `api/run-agent.ts`.
 */

export const AGENT_IDS = [
  "architecture",
  "schema",
  "readme",
  "prompt",
  "security",
  "api",
  "infra",
] as const;

export type AgentId = (typeof AGENT_IDS)[number];

export const MAX_CONCEPT_CHARS = 6000;
export const MAX_STACK_CHARS = 240;
const REQUEST_TIMEOUT_MS = 90_000;
const RETRY_ATTEMPTS = 2;

const TRUTH_RULES = `
ACCURACY RULES (must follow):
- Do not invent libraries, APIs, versions, or services. Use only widely-known, stable conventions.
- If a detail is not given, state your assumption explicitly at the top.
- Prefer plain, conventional patterns over clever or obscure ones.
- Do not mention which AI model or provider produced this output.
- No filler, no apologies, no meta commentary.
`.trim();

const DEEP_BRIEF = `
REFERENCE PRINCIPLES (apply silently when in deep mode):
- Classify scale tier first: T1 0-1K / T2 1K-100K / T3 100K-1M / T4 1M+.
- Security: TLS, JWT (RS256), bcrypt cost>=12, RBAC + RLS, input validation, rate limits, secrets vault, audit logs.
- Data: relational by default; index FKs; read replicas at T3; Redis for hot reads; queues for heavy writes.
- Reliability: idempotent writes, retries + backoff + DLQ, health checks, graceful shutdown, circuit breakers.
- Observability: structured logs + traces (OTel) + metrics (RED/USE) + alerts on SLOs.
- Cost: managed services first; serverless for spiky load; autoscale on real signals.
`.trim();

interface AgentDefinition {
  system: (deep: boolean) => string;
  user: (concept: string, stack: string) => string;
}

const withRules = (base: string, deep: boolean, extra?: string): string =>
  `${base}\n\n${TRUTH_RULES}${deep ? `\n\n${DEEP_BRIEF}` : ""}${deep && extra ? `\n\n${extra}` : ""}`;

export const AGENTS: Record<AgentId, AgentDefinition> = {
  architecture: {
    system: (deep) =>
      withRules(
        "You are a senior systems architect. Produce a clear ASCII system architecture diagram (boxes + arrows) showing client, API, services, data layer, auth, cache, queues, and storage as appropriate. Output ONLY the diagram inside a single fenced code block, no prose.",
        deep,
      ),
    user: (concept, stack) =>
      `Concept:\n${concept}\n\nTarget stack: ${stack}\n\nDraw the production architecture.`,
  },
  schema: {
    system: (deep) =>
      withRules(
        "You are a senior database engineer. Produce a normalized PostgreSQL schema (CREATE TABLE with PKs, FKs, indexes, sensible types, and RLS hints as SQL comments). Output ONLY SQL in a single fenced code block, no prose.",
        deep,
      ),
    user: (concept, stack) =>
      `Concept:\n${concept}\n\nTarget stack: ${stack}\n\nDesign the schema.`,
  },
  readme: {
    system: (deep) =>
      withRules(
        'You are writing a README.md for a beginner ("vibe coder") who has never studied system design. Use plain English, short sentences, friendly tone, analogies. Explain WHY each piece exists. Define jargon inline. Sections: What this app does, How it works, The pieces, Getting started (copy-paste commands), Where things live, Common questions. Output ONLY the README markdown.',
        deep,
        'Add a short "Going to production" section (backups, monitoring, secrets, rate limits).',
      ),
    user: (concept, stack) =>
      `Concept:\n${concept}\n\nTarget stack: ${stack}\n\nWrite a beginner-friendly README.md.`,
  },
  prompt: {
    system: (deep) =>
      withRules(
        "You are a prompt engineer. Produce one comprehensive master prompt another LLM could use to build the described system end-to-end. Sections: Assumptions, Logic Workflow, Data Handling Structure, Application Screen Map, API Contract, Implementation Order. Output ONLY the prompt as plain markdown.",
        deep,
      ),
    user: (concept, stack) =>
      `Concept:\n${concept}\n\nTarget stack: ${stack}\n\nWrite the master build prompt.`,
  },
  security: {
    system: (deep) =>
      withRules(
        "You are an application security engineer performing a design review. Produce a threat model and hardening plan as markdown with these sections: Assumptions, Assets and trust boundaries, Threats (grouped by STRIDE with impact and likelihood), Controls (authentication, authorization, input handling, data protection, secrets), Rate limiting and abuse, Logging and monitoring, Pre-launch security checklist. Be specific and actionable; reference concrete headers, token lifetimes, storage rules and validation rules. Output ONLY the markdown, no prose outside it.",
        deep,
      ),
    user: (concept, stack) =>
      `Concept:\n${concept}\n\nTarget stack: ${stack}\n\nReview the security design and produce the hardening plan.`,
  },
  api: {
    system: (deep) =>
      withRules(
        "You are a backend API designer. Produce an OpenAPI 3.1 contract as YAML covering the core resources of the described system: info, servers, security, paths with request/response bodies and status codes, reusable components/schemas, pagination, filtering and a consistent error envelope. Use kebab-case paths and plural resources. Output ONLY the YAML inside a single fenced yaml code block, no prose.",
        deep,
      ),
    user: (concept, stack) =>
      `Concept:\n${concept}\n\nTarget stack: ${stack}\n\nDesign the REST API contract.`,
  },
  infra: {
    system: (deep) =>
      withRules(
        "You are a cloud platform engineer. Produce a deployment and infrastructure plan as markdown with these sections: Assumptions, Environments, Runtime topology, CI/CD pipeline steps, Environment variables (as a table), Scaling thresholds and what to do at each, Backups and disaster recovery (with RTO/RPO), Observability and alerting, Cost estimate for small/medium/large tiers, Go-live checklist. Prefer managed services. Output ONLY the markdown, no prose outside it.",
        deep,
      ),
    user: (concept, stack) =>
      `Concept:\n${concept}\n\nTarget stack: ${stack}\n\nWrite the infrastructure and deployment plan.`,
  },
};

export function isAgentId(value: unknown): value is AgentId {
  return typeof value === "string" && (AGENT_IDS as readonly string[]).includes(value);
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export interface AgentRunResult {
  text: string;
  elapsedMs: number;
}

class FoundryConfigError extends Error {}

function foundryRequest(system: string, user: string, deep: boolean) {
  const endpoint = process.env["AZURE_FOUNDRY_ENDPOINT"];
  const apiKey = process.env["AZURE_FOUNDRY_API_KEY"];
  const deployment = process.env["AZURE_FOUNDRY_DEPLOYMENT"];
  const apiVersion = process.env["AZURE_FOUNDRY_API_VERSION"] ?? "2025-01-01-preview";

  if (!endpoint || !apiKey || !deployment) {
    throw new FoundryConfigError(
      "AI is not configured. Set AZURE_FOUNDRY_ENDPOINT, AZURE_FOUNDRY_API_KEY and AZURE_FOUNDRY_DEPLOYMENT in the server environment.",
    );
  }

  const base = endpoint.replace(/\/+$/, "");

  // Three endpoint flavours:
  // 1. Azure OpenAI (.openai.azure.com) — /openai/deployments/{model}/chat/completions + api-key
  // 2. Azure AI Foundry project (.services.ai.azure.com) — /chat/completions?api-version + api-key
  // 3. Serverless inference (e.g. *.models.ai.azure.com) — /chat/completions, no api-version, Bearer auth
  const isOpenAI = base.includes(".openai.azure.com");
  const isFoundryProject = base.includes(".services.ai.azure.com");

  let url: string;
  if (isOpenAI) {
    url = `${base}/openai/deployments/${deployment}/chat/completions?api-version=${apiVersion}`;
  } else if (isFoundryProject) {
    url = `${base}/chat/completions?api-version=${apiVersion}`;
  } else {
    url = `${base}/chat/completions`;
  }

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (isOpenAI || isFoundryProject) {
    headers["api-key"] = apiKey;
  } else {
    headers["Authorization"] = `Bearer ${apiKey}`;
  }

  const init: RequestInit = {
    method: "POST",
    headers,
    body: JSON.stringify({
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      temperature: deep ? 0.3 : 0.6,
      max_tokens: deep ? 3000 : 1800,
    }),
  };

  return { url, init };
}

function describeHttpError(status: number, body: string): string {
  const detail = body.slice(0, 300).replace(/\s+/g, " ").trim();
  switch (status) {
    case 401:
    case 403:
      return `The AI service rejected the credentials (${status}). Check AZURE_FOUNDRY_API_KEY and the deployment name.`;
    case 404:
      return `The AI deployment was not found (404). Check AZURE_FOUNDRY_DEPLOYMENT and AZURE_FOUNDRY_ENDPOINT.`;
    case 429:
      return "The AI service is rate limiting requests (429). Wait a moment and retry this section.";
    default:
      return `The AI service failed (${status})${detail ? `: ${detail}` : "."}`;
  }
}

export async function runAgent(
  agentId: AgentId,
  concept: string,
  stack: string,
  deep: boolean,
): Promise<AgentRunResult> {
  const startedAt = Date.now();
  const { url, init } = foundryRequest(
    AGENTS[agentId].system(deep),
    AGENTS[agentId].user(concept, stack),
    deep,
  );

  let lastError: unknown = null;

  for (let attempt = 0; attempt <= RETRY_ATTEMPTS; attempt++) {
    try {
      const res = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      if (res.ok) {
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const text = json.choices?.[0]?.message?.content?.trim() ?? "";
        return { text, elapsedMs: Date.now() - startedAt };
      }

      const body = await res.text().catch(() => "");

      if ((res.status === 429 || res.status >= 500) && attempt < RETRY_ATTEMPTS) {
        lastError = new Error(describeHttpError(res.status, body));
        await sleep(700 * 2 ** attempt);
        continue;
      }

      throw new Error(describeHttpError(res.status, body));
    } catch (err) {
      lastError = err;
      const retryable =
        attempt < RETRY_ATTEMPTS &&
        !(err instanceof FoundryConfigError) &&
        !(err instanceof Error && /^The AI service (rejected|failed|is rate)/.test(err.message));
      if (!retryable) break;
      await sleep(700 * 2 ** attempt);
    }
  }

  if (lastError instanceof FoundryConfigError) throw lastError;
  if (lastError instanceof Error) {
    const timedOut = lastError.name === "TimeoutError" || lastError.name === "AbortError";
    throw new Error(
      timedOut
        ? "The AI service took too long to respond. Try a shorter concept or retry this section."
        : lastError.message,
    );
  }
  throw new Error("The AI service failed for an unknown reason.");
}

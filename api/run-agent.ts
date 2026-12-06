import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  AGENT_IDS,
  MAX_CONCEPT_CHARS,
  MAX_STACK_CHARS,
  isAgentId,
  runAgent,
} from "../artifacts/api-server/src/lib/agents";

/**
 * Vercel serverless entry point. The prompts and Azure client live in
 * `artifacts/api-server/src/lib/agents.ts` so local dev and production can
 * never drift apart.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === "GET") {
    res.status(200).json({ agents: AGENT_IDS });
    return;
  }

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const concept = typeof body["concept"] === "string" ? body["concept"].trim() : "";
  const stack = typeof body["stack"] === "string" ? body["stack"].trim() : "";
  const deepThink = body["deepThink"] === true;

  if (!isAgentId(body["agentId"])) {
    res.status(400).json({ error: "Unknown agentId." });
    return;
  }

  if (concept.length < 10) {
    res.status(400).json({ error: "Describe the concept in at least 10 characters." });
    return;
  }

  if (concept.length > MAX_CONCEPT_CHARS) {
    res.status(400).json({ error: `Keep the concept under ${MAX_CONCEPT_CHARS} characters.` });
    return;
  }

  if (!stack || stack.length > MAX_STACK_CHARS) {
    res.status(400).json({ error: `Pick a tech stack (up to ${MAX_STACK_CHARS} characters).` });
    return;
  }

  const agentId = body["agentId"];

  try {
    const { text, elapsedMs } = await runAgent(agentId, concept, stack, deepThink);

    res.status(200).json({
      agentId,
      text: text || "> ⚠️ Empty response from the AI service.",
      error: !text,
      elapsedMs,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({
      agentId,
      text: `> ⚠️ This section could not be generated.\n>\n> ${msg}`,
      error: true,
      message: msg,
    });
  }
}

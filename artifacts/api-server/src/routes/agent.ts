import { Router, type IRouter } from "express";
import { logger } from "../lib/logger";
import {
  AGENT_IDS,
  MAX_CONCEPT_CHARS,
  MAX_STACK_CHARS,
  isAgentId,
  runAgent,
} from "../lib/agents";

const router: IRouter = Router();

router.get("/agents", (_req, res) => {
  res.json({ agents: AGENT_IDS });
});

router.post("/run-agent", async (req, res): Promise<void> => {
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
    res.status(400).json({
      error: `Keep the concept under ${MAX_CONCEPT_CHARS} characters.`,
    });
    return;
  }

  if (!stack || stack.length > MAX_STACK_CHARS) {
    res.status(400).json({
      error: `Pick a tech stack (up to ${MAX_STACK_CHARS} characters).`,
    });
    return;
  }

  const agentId = body["agentId"];

  try {
    const { text, elapsedMs } = await runAgent(agentId, concept, stack, deepThink);

    res.json({
      agentId,
      text: text || "> ⚠️ Empty response from the AI service.",
      error: !text,
      elapsedMs,
    });
  } catch (err) {
    logger.error({ err, agentId }, "Agent call failed");
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({
      agentId,
      text: `> ⚠️ This section could not be generated.\n>\n> ${msg}`,
      error: true,
      message: msg,
    });
  }
});

export default router;

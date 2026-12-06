import { AGENTS, AGENTS_BY_ID, type OutputLanguage } from "./agents";
import type { StoredSection } from "./types";

const FENCE_LANGUAGE: Record<OutputLanguage, string> = {
  text: "text",
  sql: "sql",
  markdown: "md",
  yaml: "yaml",
};

export function stripCodeFence(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/^```[a-zA-Z0-9_-]*\s*\n([\s\S]*?)\n?```$/);
  return match?.[1] !== undefined ? match[1].trim() : trimmed;
}

export function extensionFor(language: OutputLanguage): string {
  switch (language) {
    case "sql":
      return "sql";
    case "yaml":
      return "yaml";
    case "markdown":
      return "md";
    default:
      return "txt";
  }
}

export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "blueprint"
  );
}

export interface BlueprintLike {
  title: string;
  concept: string;
  stack: string;
  deepThink: boolean;
  createdAt: string;
  sections: Record<string, StoredSection>;
}

export function buildMarkdown(blueprint: BlueprintLike): string {
  const lines: string[] = [
    `# ${blueprint.title}`,
    "",
    `> Generated with MS Arch on ${formatDateTime(blueprint.createdAt)}`,
    "",
    "**Concept**",
    "",
    blueprint.concept.trim(),
    "",
    `**Stack** — ${blueprint.stack}`,
    "",
    `**Mode** — ${blueprint.deepThink ? "Deep think" : "Standard"}`,
    "",
  ];

  let written = 0;
  for (const agent of AGENTS) {
    const section = blueprint.sections[agent.id];
    if (!section?.text?.trim()) continue;
    written += 1;
    lines.push("---", "", `## ${agent.name}`, "");
    if (agent.language === "markdown" && agent.id !== "schema") {
      lines.push(stripCodeFence(section.text), "");
    } else {
      lines.push(
        "```" + FENCE_LANGUAGE[agent.language],
        stripCodeFence(section.text),
        "```",
        "",
      );
    }
  }

  if (written === 0) {
    lines.push("_No sections were generated._", "");
  }

  return lines.join("\n");
}

export function downloadFile(filename: string, content: string, mime = "text/plain"): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSection(blueprintTitle: string, sectionId: string, text: string): string {
  const agent = AGENTS_BY_ID[sectionId as keyof typeof AGENTS_BY_ID];
  if (!agent) return "";
  const ext = extensionFor(agent.language);
  const body = agent.language === "markdown" ? text : "```" + FENCE_LANGUAGE[agent.language] + "\n" + stripCodeFence(text) + "\n```\n";
  const filename = `${slugify(blueprintTitle)}-${agent.file}.${ext}`;
  downloadFile(filename, body);
  return filename;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRelative(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 60 * 60 * 24 * 365],
    ["month", 60 * 60 * 24 * 30],
    ["day", 60 * 60 * 24],
    ["hour", 60 * 60],
    ["minute", 60],
  ];
  const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  for (const [unit, seconds] of units) {
    if (Math.abs(diffSeconds) >= seconds) {
      return formatter.format(Math.round(diffSeconds / seconds), unit);
    }
  }
  return "just now";
}

export function formatDuration(ms?: number): string {
  if (!ms || ms < 0) return "";
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function countWords(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

export function blueprintTitle(
  explicitTitle: string,
  concept: string,
): string {
  const cleaned = explicitTitle.trim();
  if (cleaned) return cleaned.slice(0, 90);
  const firstLine = concept.trim().split(/\n/)[0] ?? "";
  if (!firstLine) return "Untitled blueprint";
  return firstLine.length > 70 ? `${firstLine.slice(0, 67).trimEnd()}…` : firstLine;
}

export function sharedUrl(draft: {
  concept: string;
  stack: string;
  title: string;
  deepThink: boolean;
}): string {
  const params = new URLSearchParams();
  if (draft.concept.trim()) params.set("concept", draft.concept.trim());
  if (draft.stack.trim()) params.set("stack", draft.stack.trim());
  if (draft.title.trim()) params.set("title", draft.title.trim());
  if (draft.deepThink) params.set("deep", "1");
  const query = params.toString();
  return `${window.location.origin}${window.location.pathname}${query ? `?${query}` : ""}`;
}

export interface SharedDraft {
  concept: string;
  stack: string;
  title: string;
  deepThink: boolean;
}

export function readSharedDraft(): SharedDraft | null {
  const params = new URLSearchParams(window.location.search);
  const concept = params.get("concept");
  if (!concept) return null;
  return {
    concept,
    stack: params.get("stack") ?? "",
    title: params.get("title") ?? "",
    deepThink: params.get("deep") === "1",
  };
}

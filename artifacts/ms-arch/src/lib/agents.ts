import {
  BookOpen,
  Braces,
  Database,
  Network,
  Server,
  ShieldCheck,
  Wand2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export const AGENT_IDS = [
  "architecture",
  "schema",
  "api",
  "security",
  "infra",
  "readme",
  "prompt",
] as const;

export type AgentId = (typeof AGENT_IDS)[number];

export type OutputLanguage = "text" | "sql" | "markdown" | "yaml";

export interface AgentMeta {
  id: AgentId;
  name: string;
  kind: string;
  description: string;
  icon: LucideIcon;
  file: string;
  language: OutputLanguage;
  accent: string;
  /** Tailwind gradient stops used for the card's top hairline. */
  bar: string;
}

export const AGENTS: AgentMeta[] = [
  {
    id: "architecture",
    name: "Architecture",
    kind: "System diagram",
    description: "Clients, services, data and queues drawn as an ASCII map.",
    icon: Network,
    file: "architecture",
    language: "text",
    accent: "bg-sky-500/10 text-sky-600 dark:text-sky-300",
    bar: "from-sky-400 to-cyan-300",
  },
  {
    id: "schema",
    name: "Database schema",
    kind: "PostgreSQL DDL",
    description: "Normalized tables with keys, indexes and row-level security.",
    icon: Database,
    file: "schema",
    language: "sql",
    accent: "bg-violet-500/10 text-violet-600 dark:text-violet-300",
    bar: "from-violet-400 to-fuchsia-300",
  },
  {
    id: "api",
    name: "API contract",
    kind: "OpenAPI 3.1",
    description: "Resources, payloads, status codes and a shared error envelope.",
    icon: Braces,
    file: "openapi",
    language: "yaml",
    accent: "bg-amber-500/10 text-amber-600 dark:text-amber-300",
    bar: "from-amber-400 to-orange-300",
  },
  {
    id: "security",
    name: "Security review",
    kind: "Threat model",
    description: "STRIDE threats, auth rules, secrets and a launch checklist.",
    icon: ShieldCheck,
    file: "security",
    language: "markdown",
    accent: "bg-rose-500/10 text-rose-600 dark:text-rose-300",
    bar: "from-rose-400 to-pink-300",
  },
  {
    id: "infra",
    name: "Deployment plan",
    kind: "Infrastructure",
    description: "Environments, CI/CD, scaling thresholds and cost tiers.",
    icon: Server,
    file: "deployment",
    language: "markdown",
    accent: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
    bar: "from-emerald-400 to-teal-300",
  },
  {
    id: "readme",
    name: "README",
    kind: "Beginner guide",
    description: "Plain-English explanation of how the whole thing fits together.",
    icon: BookOpen,
    file: "README",
    language: "markdown",
    accent: "bg-teal-500/10 text-teal-600 dark:text-teal-300",
    bar: "from-teal-400 to-emerald-300",
  },
  {
    id: "prompt",
    name: "Master prompt",
    kind: "Build brief",
    description: "One prompt another model can follow to build the product.",
    icon: Wand2,
    file: "master-prompt",
    language: "markdown",
    accent: "bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-300",
    bar: "from-fuchsia-400 to-violet-300",
  },
];

export const AGENTS_BY_ID: Record<AgentId, AgentMeta> = AGENTS.reduce(
  (acc, agent) => {
    acc[agent.id] = agent;
    return acc;
  },
  {} as Record<AgentId, AgentMeta>,
);

export function isAgentId(value: string): value is AgentId {
  return (AGENT_IDS as readonly string[]).includes(value);
}

export const STACK_PRESETS: { label: string; value: string }[] = [
  {
    label: "Next.js + Postgres",
    value: "Next.js 15 + TypeScript + Tailwind + PostgreSQL + Drizzle + Vercel",
  },
  {
    label: "React + Express",
    value: "React + Vite + Express + TypeScript + PostgreSQL + Drizzle",
  },
  {
    label: "React Native + Supabase",
    value: "React Native + Expo + Supabase (PostgreSQL + Auth + Storage)",
  },
  {
    label: "Python + FastAPI",
    value: "Python + FastAPI + PostgreSQL + SQLAlchemy + Redis + Celery",
  },
  {
    label: "Astro + Workers",
    value: "Astro + Tailwind + Cloudflare Workers + D1 + R2",
  },
  {
    label: "Go + HTMX",
    value: "Go + HTMX + SQLite + Fly.io",
  },
];

export const EXAMPLE_CONCEPTS: { title: string; concept: string; stack: string }[] = [
  {
    title: "Farmers market boxes",
    concept:
      "A marketplace where local farmers sell weekly produce boxes. Customers subscribe to a farm, choose a weekly box size, pay monthly, and pick up at a neighborhood hub. Farmers see what to harvest each week.",
    stack: STACK_PRESETS[0]!.value,
  },
  {
    title: "Team habit streaks",
    concept:
      "A habit tracker for small teams. Everyone picks three daily habits, ticks them off in under five seconds, sees a shared streak, and gets a Slack nudge at a chosen time if the team is about to break the streak.",
    stack: STACK_PRESETS[1]!.value,
  },
  {
    title: "Street art collector",
    concept:
      "A mobile game where people scan real murals and street art, collect them into a personal gallery, and trade discoveries with friends. Artists verify their work and get credit when someone collects it.",
    stack: STACK_PRESETS[2]!.value,
  },
];

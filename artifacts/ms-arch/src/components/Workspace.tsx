import {
  Copy,
  Download,
  History,
  Loader2,
  Share2,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import type { KeyboardEvent } from "react";
import { AGENTS, EXAMPLE_CONCEPTS, STACK_PRESETS, type AgentId } from "../lib/agents";
import type { SectionMap } from "../lib/types";
import { blueprintTitle, countWords, formatDuration } from "../lib/format";
import { cx } from "../lib/cx";
import { SectionCard } from "./SectionCard";

const MAX_CONCEPT = 6000;
const MIN_CONCEPT = 10;

interface WorkspaceProps {
  concept: string;
  stack: string;
  title: string;
  deepThink: boolean;
  selected: AgentId[];
  sections: SectionMap;
  running: boolean;
  savedCount: number;
  onConcept: (value: string) => void;
  onStack: (value: string) => void;
  onTitle: (value: string) => void;
  onDeepThink: (value: boolean) => void;
  onToggleAgent: (id: AgentId) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onRun: () => void;
  onRegenerate: (id: AgentId) => void;
  onShare: () => void;
  onReset: () => void;
  onCopyAll: () => void;
  onExportAll: () => void;
  onCopySection: (id: AgentId) => void;
  onDownloadSection: (id: AgentId) => void;
  onOpenHistory: () => void;
}

const ASCII_WIREFRAME = `┌────────────┐      ┌────────────┐      ┌────────────┐
│   CLIENT   │─────▶│    API     │─────▶│  POSTGRES  │
└────────────┘      └─────┬──────┘      └────────────┘
                          │
                    ┌─────▼──────┐
                    │ 7 AGENTS   │
                    └────────────┘`;

function NumberedLabel({ index, children }: { index: string; children: React.ReactNode }) {
  return (
    <p className="label-mono flex items-center gap-2">
      <span className="grid size-[18px] place-items-center rounded-md border border-line bg-panel2 text-[9px] text-accent">
        {index}
      </span>
      {children}
    </p>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string | number;
  tone?: "ok" | "bad";
}) {
  return (
    <span className="flex items-baseline gap-1.5">
      <span
        className={cx(
          "font-mono text-[12px] font-semibold tabular-nums",
          tone === "ok" ? "text-ok" : tone === "bad" ? "text-bad" : "text-ink",
        )}
      >
        {value}
      </span>
      <span className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-muted">{label}</span>
    </span>
  );
}

export function Workspace(props: WorkspaceProps) {
  const {
    concept,
    stack,
    title,
    deepThink,
    selected,
    sections,
    running,
    savedCount,
    onConcept,
    onStack,
    onTitle,
    onDeepThink,
    onToggleAgent,
    onSelectAll,
    onClearSelection,
    onRun,
    onRegenerate,
    onShare,
    onReset,
    onCopyAll,
    onExportAll,
    onCopySection,
    onDownloadSection,
    onOpenHistory,
  } = props;

  const visibleAgents = AGENTS.filter((agent) => selected.includes(agent.id));
  const started = visibleAgents.some(
    (agent) => (sections[agent.id]?.status ?? "idle") !== "idle",
  );
  const readyCount = visibleAgents.filter((agent) => sections[agent.id]?.status === "done").length;
  const failedCount = visibleAgents.filter((agent) => sections[agent.id]?.status === "error").length;
  const hasAnyText = visibleAgents.some((agent) => (sections[agent.id]?.text ?? "").trim());
  const canRun = concept.trim().length >= MIN_CONCEPT && stack.trim().length > 0 && selected.length > 0;

  const totalWords = visibleAgents.reduce((sum, agent) => {
    const section = sections[agent.id];
    return sum + (section?.status === "done" ? countWords(section.text) : 0);
  }, 0);
  const totalMs = visibleAgents.reduce((sum, agent) => sum + (sections[agent.id]?.elapsedMs ?? 0), 0);
  const slowestMs = visibleAgents.reduce(
    (slowest, agent) => Math.max(slowest, sections[agent.id]?.elapsedMs ?? 0),
    0,
  );

  const heading = title.trim() || (concept.trim() ? blueprintTitle("", concept) : "Your blueprint");
  const progress = visibleAgents.length ? Math.round((readyCount / visibleAgents.length) * 100) : 0;
  const allSelected = selected.length === AGENTS.length;

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && canRun && !running) {
      event.preventDefault();
      onRun();
    }
  };

  const applyExample = (example: (typeof EXAMPLE_CONCEPTS)[number]) => {
    onConcept(example.concept);
    onStack(example.stack);
  };

  return (
    <div className="mx-auto w-full max-w-[1560px] px-4 pb-20 pt-6 sm:px-6 lg:px-8">
      <section className="relative overflow-hidden rounded-[22px] border border-line bg-panel shadow-[var(--shadow)]">
        <div className="bp-grid bp-grid-fade pointer-events-none absolute inset-0 opacity-80" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -right-24 -top-32 size-[380px] rounded-full bg-accent/10 blur-[90px]"
          aria-hidden="true"
        />
        <div className="relative flex flex-col gap-7 px-5 pb-6 pt-8 sm:px-8 sm:pb-7 sm:pt-10">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="max-w-2xl">
              <p className="label-mono flex items-center gap-2">
                <span className="relative flex size-1.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-ok/50" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-ok" />
                </span>
                Blueprint engine · 7 specialists
              </p>
              <h1 className="mt-3.5 text-[27px] font-semibold leading-[1.1] tracking-[-0.02em] sm:text-[38px]">
                Describe the idea.
                <br className="hidden sm:block" /> Ship the{" "}
                <span className="text-gradient">blueprint</span>.
              </h1>
              <p className="mt-3.5 max-w-xl text-[13.5px] leading-relaxed text-muted">
                Architecture, schema, API contract, security model, deployment plan, README and a
                master build prompt — drafted in parallel from one paragraph.
              </p>
            </div>

            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <button type="button" className="btn btn-ghost" onClick={onShare}>
                <Share2 size={14} />
                Share link
              </button>
              <button type="button" className="btn btn-ghost" onClick={onOpenHistory}>
                <History size={14} />
                History
                {savedCount > 0 ? (
                  <span className="ml-0.5 rounded-full bg-accentsoft px-1.5 py-0.5 font-mono text-[10px] leading-none text-accent">
                    {savedCount}
                  </span>
                ) : null}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line/70 pt-5">
            <span className="label-mono">Pipeline</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {AGENTS.map((agent) => {
                const Icon = agent.icon;
                const on = selected.includes(agent.id);
                return (
                  <span
                    key={agent.id}
                    title={`${agent.name} — ${agent.kind}`}
                    className={cx(
                      "flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10.5px] transition-opacity",
                      agent.accent,
                      on ? "border-line" : "border-line opacity-45",
                    )}
                  >
                    <Icon size={11} strokeWidth={2} />
                    <span className="hidden sm:inline">{agent.name}</span>
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(320px,392px)_minmax(0,1fr)]">
        <aside className="card p-5 lg:sticky lg:top-[84px]">
          <div className="space-y-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <NumberedLabel index="1">The idea</NumberedLabel>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-[11px] text-muted underline-offset-2 transition-colors hover:text-accent hover:underline"
                  onClick={() => {
                    const pick = EXAMPLE_CONCEPTS[Math.floor(Math.random() * EXAMPLE_CONCEPTS.length)];
                    if (pick) applyExample(pick);
                  }}
                >
                  <Wand2 size={11} />
                  Surprise me
                </button>
              </div>
              <textarea
                value={concept}
                onChange={(event) => onConcept(event.target.value.slice(0, MAX_CONCEPT))}
                onKeyDown={handleKeyDown}
                rows={6}
                placeholder="A marketplace where local farmers sell weekly produce boxes…"
                className="field mt-2.5 min-h-[132px] resize-y leading-relaxed"
                aria-label="App concept"
              />
              <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-muted">
                <span>
                  {concept.trim().length < MIN_CONCEPT
                    ? `at least ${MIN_CONCEPT} characters`
                    : "plain English works fine"}
                </span>
                <span className="tabular-nums">
                  {concept.length}/{MAX_CONCEPT}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="text-[10.5px] text-muted">Try:</span>
                {EXAMPLE_CONCEPTS.map((example) => (
                  <button
                    key={example.title}
                    type="button"
                    className="chip"
                    onClick={() => applyExample(example)}
                  >
                    {example.title}
                  </button>
                ))}
              </div>
            </div>

            <div className="hairline" />

            <div>
              <NumberedLabel index="2">Tech stack</NumberedLabel>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {STACK_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    data-on={stack === preset.value}
                    className="chip"
                    onClick={() => onStack(preset.value)}
                    title={preset.value}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <input
                value={stack}
                onChange={(event) => onStack(event.target.value.slice(0, 240))}
                placeholder="Or type a custom stack…"
                className="field mt-2.5"
                aria-label="Tech stack"
              />
            </div>

            <div className="hairline" />

            <div>
              <NumberedLabel index="3">Options</NumberedLabel>
              <input
                value={title}
                onChange={(event) => onTitle(event.target.value.slice(0, 90))}
                placeholder="Project name (optional)"
                className="field mt-2.5"
                aria-label="Project name"
              />
              <div
                className={cx(
                  "mt-2.5 flex items-start justify-between gap-3 rounded-xl border px-3 py-2.5 transition-colors",
                  deepThink ? "border-accent/35 bg-accentsoft" : "border-line bg-panel2",
                )}
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[12.5px] font-semibold leading-tight">
                    <Sparkles size={12} className="text-accent" />
                    Deep think
                  </p>
                  <p className="mt-1 text-[10.5px] leading-snug text-muted">
                    Adds scale tiers, reliability and cost reasoning. Slower, longer output.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={deepThink}
                  aria-label="Deep think"
                  onClick={() => onDeepThink(!deepThink)}
                  className={cx(
                    "relative mt-0.5 h-5 w-9 shrink-0 rounded-full border transition-colors",
                    deepThink ? "border-accent bg-accent" : "border-linestrong bg-panel",
                  )}
                >
                  <span
                    className={cx(
                      "absolute top-0.5 size-3.5 rounded-full bg-white shadow-sm transition-all",
                      deepThink ? "left-[18px]" : "left-0.5",
                    )}
                  />
                </button>
              </div>
            </div>

            <div className="hairline" />

            <div>
              <div className="flex items-center justify-between gap-2">
                <NumberedLabel index="4">Specialists</NumberedLabel>
                <button
                  type="button"
                  className="rounded-md px-1 py-0.5 text-[11px] text-muted underline-offset-2 transition-colors hover:text-accent hover:underline"
                  onClick={allSelected ? onClearSelection : onSelectAll}
                >
                  {allSelected ? "Clear all" : "Select all"}
                </button>
              </div>
              <div className="mt-2.5 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {AGENTS.map((agent) => {
                  const on = selected.includes(agent.id);
                  const Icon = agent.icon;
                  return (
                    <button
                      key={agent.id}
                      type="button"
                      data-on={on}
                      aria-pressed={on}
                      className="tile"
                      onClick={() => onToggleAgent(agent.id)}
                      title={`${agent.name} — ${agent.description}`}
                    >
                      <span
                        className={cx(
                          "grid size-6 shrink-0 place-items-center rounded-md",
                          agent.accent,
                        )}
                      >
                        <Icon size={13} strokeWidth={2} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11.5px] font-semibold leading-tight">
                          {agent.name}
                        </span>
                        <span className="mt-0.5 block truncate font-mono text-[8.5px] uppercase tracking-[0.1em] text-muted">
                          {agent.kind}
                        </span>
                      </span>
                      <span className="tile-check" aria-hidden="true">
                        <svg viewBox="0 0 12 12" width="9" height="9" fill="none">
                          <path
                            d="M2 6.3 4.6 9 10 3.4"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                    </button>
                  );
                })}
              </div>
              {selected.length === 0 ? (
                <p className="mt-2 flex items-center gap-1 text-[10.5px] text-bad">
                  <X size={11} /> Pick at least one specialist.
                </p>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary mt-5 w-full py-2.5 text-[13px]"
            disabled={!canRun || running}
            onClick={onRun}
          >
            {running ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Generating {readyCount}/{visibleAgents.length || selected.length}
              </>
            ) : (
              <>
                <Sparkles size={15} />
                Generate blueprint
              </>
            )}
          </button>
          <div className="mt-2.5 flex items-center justify-between text-[10.5px] text-muted">
            <span className="flex items-center gap-1">
              {canRun ? (
                <>
                  <kbd className="kbd">
                    {typeof navigator !== "undefined" && /Mac/i.test(navigator.platform)
                      ? "⌘"
                      : "Ctrl"}
                  </kbd>
                  <kbd className="kbd">↵</kbd>
                  <span className="ml-0.5">to run</span>
                </>
              ) : (
                "Add an idea and a stack to start"
              )}
            </span>
            <button
              type="button"
              className="rounded-md px-1 py-0.5 transition-colors hover:text-ink"
              onClick={onReset}
            >
              Reset
            </button>
          </div>
        </aside>

        <section className="min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="label-mono">Blueprint</p>
              <h2 className="mt-1.5 truncate text-[18px] font-semibold tracking-[-0.01em]">
                {heading}
              </h2>
              <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-muted">
                {started
                  ? stack.trim() || "Blueprint draft"
                  : "Run the specialists to fill this panel."}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button type="button" className="btn btn-ghost" disabled={!hasAnyText} onClick={onCopyAll}>
                <Copy size={13} />
                Copy
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={!hasAnyText}
                onClick={onExportAll}
              >
                <Download size={13} />
                Export .md
              </button>
            </div>
          </div>

          {started ? (
            <div className="sticky top-[76px] z-20 mt-4 rounded-xl border border-line bg-panel/85 px-3.5 py-2.5 shadow-[var(--shadow-sm)] backdrop-blur-lg">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  <Stat label="ready" value={`${readyCount}/${visibleAgents.length}`} tone="ok" />
                  {failedCount > 0 ? <Stat label="failed" value={failedCount} tone="bad" /> : null}
                  <Stat label="words" value={totalWords.toLocaleString()} />
                  {totalMs > 0 ? <Stat label="total" value={formatDuration(totalMs)} /> : null}
                  {slowestMs > 0 ? (
                    <span className="hidden sm:block">
                      <Stat label="slowest" value={formatDuration(slowestMs)} />
                    </span>
                  ) : null}
                </div>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted tabular-nums">
                  {running ? "generating…" : `${progress}% complete`}
                </span>
              </div>
              <div
                className="mt-2 h-1 overflow-hidden rounded-full bg-line"
                role="progressbar"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Blueprint progress"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-accent to-accent2 transition-[width] duration-500"
                  style={{ width: `${Math.max(progress, visibleAgents.length ? 3 : 0)}%` }}
                />
              </div>
            </div>
          ) : null}

          {started ? (
            <div className="mt-4 grid gap-4 xl:grid-cols-2">
              {visibleAgents.map((agent) => (
                <SectionCard
                  key={agent.id}
                  agent={agent}
                  section={sections[agent.id] ?? { status: "idle", text: "" }}
                  onCopy={() => onCopySection(agent.id)}
                  onDownload={() => onDownloadSection(agent.id)}
                  onRegenerate={() => onRegenerate(agent.id)}
                />
              ))}
            </div>
          ) : (
            <div className="card mt-4 overflow-hidden">
              <div className="flex items-center gap-2 border-b border-line bg-panel2/60 px-4 py-2.5">
                <span className="flex gap-1.5" aria-hidden="true">
                  <span className="size-2 rounded-full bg-bad/50" />
                  <span className="size-2 rounded-full bg-amber-400/60" />
                  <span className="size-2 rounded-full bg-ok/50" />
                </span>
                <span className="ml-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                  ms-arch ~ blueprint.preview
                </span>
              </div>
              <div className="bp-grid-fade bp-grid relative px-6 py-9">
                <pre className="scroll-thin mx-auto max-w-full overflow-x-auto text-center font-mono text-[10px] leading-[1.6] text-muted opacity-90">
                  {ASCII_WIREFRAME}
                </pre>
              </div>
              <div className="border-t border-line px-6 py-8 text-center">
                <h3 className="text-[15px] font-semibold tracking-tight">Nothing drafted yet</h3>
                <p className="mx-auto mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-muted">
                  Describe your product, choose a stack, then hit{" "}
                  <span className="rounded bg-accentsoft px-1 py-0.5 font-mono text-[11px] text-accent">
                    Generate blueprint
                  </span>
                  . Sections appear here as each specialist finishes.
                </p>
                <div className="mx-auto mt-6 grid max-w-lg gap-2 text-left sm:grid-cols-3">
                  {[
                    ["01", "Describe", "One paragraph is plenty"],
                    ["02", "Pick a stack", "Preset or your own"],
                    ["03", "Generate", "All seven in parallel"],
                  ].map(([step, label, hint]) => (
                    <div
                      key={step}
                      className="rounded-xl border border-line bg-panel2/60 px-3 py-2.5"
                    >
                      <span className="font-mono text-[9.5px] text-accent">{step}</span>
                      <p className="mt-1 text-[12px] font-semibold leading-tight">{label}</p>
                      <p className="mt-0.5 text-[10.5px] leading-snug text-muted">{hint}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex flex-wrap justify-center gap-1.5">
                  {EXAMPLE_CONCEPTS.map((example) => (
                    <button
                      key={example.title}
                      type="button"
                      className="chip"
                      onClick={() => applyExample(example)}
                    >
                      <Wand2 size={11} />
                      {example.title}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

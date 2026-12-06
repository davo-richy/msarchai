import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Loader2,
  RefreshCw,
} from "lucide-react";
import type { AgentMeta } from "../lib/agents";
import type { SectionState } from "../lib/types";
import { countWords, formatDuration } from "../lib/format";
import { cx } from "../lib/cx";

interface SectionCardProps {
  agent: AgentMeta;
  section: SectionState;
  onCopy: () => void;
  onDownload: () => void;
  onRegenerate: () => void;
}

const EMPTY: SectionState = { status: "idle", text: "" };
const CLAMP_AT = 1400;

function StatusPill({ status }: { status: SectionState["status"] }) {
  if (status === "loading") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-accentsoft px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-accent">
        <Loader2 size={9} className="animate-spin" />
        running
      </span>
    );
  }
  if (status === "done") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-ok/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-ok">
        <Check size={9} />
        ready
      </span>
    );
  }
  if (status === "error") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-bad/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-bad">
        <AlertTriangle size={9} />
        failed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full border border-line px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
      idle
    </span>
  );
}

function Skeleton() {
  const widths = ["92%", "78%", "96%", "64%", "88%", "71%", "83%", "52%"];
  return (
    <div className="space-y-2.5 px-4 py-4" aria-hidden="true">
      {widths.map((width, index) => (
        <div
          key={index}
          className="skeleton h-2.5"
          style={{ width, animationDelay: `${index * 90}ms` }}
        />
      ))}
    </div>
  );
}

function LanguageBadge({ agent }: { agent: AgentMeta }) {
  const label =
    agent.language === "text"
      ? "diagram"
      : agent.language === "markdown"
        ? "md"
        : agent.language;
  return (
    <span className="rounded border border-line bg-panel2 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
      {label}
    </span>
  );
}

export function SectionCard({
  agent,
  section = EMPTY,
  onCopy,
  onDownload,
  onRegenerate,
}: SectionCardProps) {
  const { status, text, error, elapsedMs } = section;
  const Icon = agent.icon;
  const hasText = text.trim().length > 0;
  const isLong = text.length > CLAMP_AT;

  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    },
    [],
  );

  const handleCopy = () => {
    onCopy();
    setCopied(true);
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <article
      className={cx(
        "card card-lift rise group relative flex min-w-0 flex-col overflow-hidden",
        status === "error" && "border-bad/30",
      )}
    >
      <div
        className={cx(
          "absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r transition-opacity",
          agent.bar,
          hasText ? "opacity-90" : "opacity-25",
        )}
        aria-hidden="true"
      />

      <header className="flex items-start gap-3 border-b border-line bg-panel2/40 px-4 py-3">
        <span
          className={cx(
            "mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg ring-1 ring-line/70",
            agent.accent,
          )}
        >
          <Icon size={16} strokeWidth={1.9} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-[13.5px] font-semibold leading-tight">{agent.name}</h3>
            <LanguageBadge agent={agent} />
            <StatusPill status={status} />
          </div>
          <p className="mt-1 truncate text-[11.5px] text-muted">{agent.description}</p>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            className={cx("btn-icon", copied && "text-ok")}
            title="Copy section"
            aria-label={`Copy ${agent.name}`}
            disabled={!hasText}
            onClick={handleCopy}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
          </button>
          <button
            type="button"
            className="btn-icon"
            title="Download section"
            aria-label={`Download ${agent.name}`}
            disabled={!hasText}
            onClick={onDownload}
          >
            <Download size={14} />
          </button>
          <button
            type="button"
            className="btn-icon"
            title="Regenerate section"
            aria-label={`Regenerate ${agent.name}`}
            disabled={status === "loading"}
            onClick={onRegenerate}
          >
            <RefreshCw size={14} className={status === "loading" ? "animate-spin" : undefined} />
          </button>
        </div>
      </header>

      <div className="relative flex-1">
        {status === "loading" && !hasText ? <Skeleton /> : null}

        {status === "idle" && !hasText ? (
          <div className="flex h-full min-h-[160px] flex-col items-center justify-center gap-2 px-6 py-8 text-center">
            <p className="text-[12px] text-muted">Not generated yet.</p>
            <button type="button" className="btn btn-ghost" onClick={onRegenerate}>
              Generate this section
            </button>
          </div>
        ) : null}

        {status === "error" ? (
          <div className="m-3 rounded-xl border border-bad/30 bg-bad/5 px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-[12px] font-semibold text-bad">
              <AlertTriangle size={13} />
              Could not generate this section
            </p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{error}</p>
            <button type="button" className="btn btn-ghost mt-2.5" onClick={onRegenerate}>
              <RefreshCw size={12} />
              Retry
            </button>
          </div>
        ) : null}

        {hasText ? (
          <div className="relative">
            <pre
              className={cx(
                "scroll-thin overflow-auto whitespace-pre-wrap break-words px-4 py-3.5 font-mono text-[11.5px] leading-[1.75] text-ink",
                !expanded && "max-h-[360px]",
                status === "loading" && "opacity-50",
              )}
            >
              {text}
            </pre>
            {isLong && !expanded ? (
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-panel to-transparent"
                aria-hidden="true"
              />
            ) : null}
          </div>
        ) : null}

        {status === "loading" && hasText ? (
          <div className="absolute inset-x-0 top-0 h-0.5 overflow-hidden bg-line">
            <div className="skeleton h-full w-full rounded-none" />
          </div>
        ) : null}
      </div>

      <footer className="flex items-center justify-between gap-2 border-t border-line bg-panel2/30 px-4 py-2 text-[10.5px] text-muted">
        <span className="flex min-w-0 items-center gap-2">
          <span className="label-mono truncate">{agent.kind}</span>
          {isLong ? (
            <button
              type="button"
              onClick={() => setExpanded((value) => !value)}
              className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-muted transition-colors hover:text-ink"
              aria-expanded={expanded}
            >
              {expanded ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
              {expanded ? "collapse" : "expand"}
            </button>
          ) : null}
        </span>
        <span className="shrink-0 font-mono tabular-nums">
          {status === "done"
            ? [formatDuration(elapsedMs), `${countWords(text)} words`].filter(Boolean).join(" · ")
            : status === "loading"
              ? "generating…"
              : status === "error"
                ? "failed"
                : "waiting"}
        </span>
      </footer>
    </article>
  );
}

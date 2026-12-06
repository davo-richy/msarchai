import { useMemo, useState } from "react";
import { Copy, Download, FileClock, Search, Sparkles, Trash2, X } from "lucide-react";
import type { Blueprint } from "../lib/types";
import { AGENTS, AGENTS_BY_ID, isAgentId } from "../lib/agents";
import { formatDateTime, formatRelative } from "../lib/format";
import { cx } from "../lib/cx";

interface HistoryViewProps {
  blueprints: Blueprint[];
  onOpen: (blueprint: Blueprint) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
  onCopy: (blueprint: Blueprint) => void;
  onDownload: (blueprint: Blueprint) => void;
}

export function HistoryView({
  blueprints,
  onOpen,
  onDelete,
  onClear,
  onCopy,
  onDownload,
}: HistoryViewProps) {
  const [query, setQuery] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return blueprints;
    return blueprints.filter((blueprint) =>
      [blueprint.title, blueprint.concept, blueprint.stack].join(" ").toLowerCase().includes(needle),
    );
  }, [blueprints, query]);

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 pb-20 pt-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-mono">Archive</p>
          <h1 className="mt-2 flex items-center gap-2.5 text-[27px] font-semibold tracking-[-0.02em]">
            Saved blueprints
            {blueprints.length > 0 ? (
              <span className="rounded-full border border-line bg-panel px-2 py-0.5 font-mono text-[11px] font-normal text-muted">
                {blueprints.length}
              </span>
            ) : null}
          </h1>
          <p className="mt-1.5 text-[12.5px] text-muted">
            {blueprints.length === 0
              ? "Nothing saved yet — runs are stored in this browser automatically."
              : "Newest first. Reopen, re-export or delete anything you generated."}
          </p>
        </div>
        {blueprints.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search ideas, stacks…"
                aria-label="Search saved blueprints"
                className="field w-56 pl-8 pr-8 text-[12.5px]"
              />
              {query ? (
                <button
                  type="button"
                  className="btn-icon absolute right-1 top-1/2 size-6 -translate-y-1/2"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                >
                  <X size={12} />
                </button>
              ) : null}
            </div>
            {confirmClear ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  className="btn btn-ghost text-bad"
                  onClick={() => {
                    onClear();
                    setConfirmClear(false);
                  }}
                >
                  Confirm clear
                </button>
                <button
                  type="button"
                  className="btn-icon size-8 border border-line bg-panel"
                  aria-label="Cancel clear"
                  onClick={() => setConfirmClear(false)}
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmClear(true)}>
                <Trash2 size={13} />
                Clear all
              </button>
            )}
          </div>
        ) : null}
      </div>

      {blueprints.length === 0 ? (
        <div className="card mt-6 flex flex-col items-center px-6 py-16 text-center">
          <span className="grid size-12 place-items-center rounded-2xl border border-line bg-panel2 text-accent">
            <FileClock size={22} />
          </span>
          <h2 className="mt-4 text-[15px] font-semibold">No blueprints yet</h2>
          <p className="mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-muted">
            Every completed run lands here automatically, so you can reopen it, re-export it or
            regenerate a single section later.
          </p>
          <span className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
            <Sparkles size={11} className="text-accent" />
            Stored locally · max 50 runs
          </span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card mt-6 flex flex-col items-center gap-3 px-6 py-12 text-center">
          <p className="text-[12.5px] text-muted">
            Nothing matches <span className="font-medium text-ink">“{query}”</span>.
          </p>
          <button type="button" className="btn btn-ghost" onClick={() => setQuery("")}>
            Clear search
          </button>
        </div>
      ) : (
        <ul className="mt-5 space-y-2.5">
          {filtered.map((blueprint) => {
            const sectionIds = Object.keys(blueprint.sections).filter(isAgentId);
            const total = Object.keys(AGENTS_BY_ID).length;
            return (
              <li
                key={blueprint.id}
                className="card card-lift rise relative overflow-hidden p-4 pl-5"
              >
                <span
                  className="absolute inset-y-0 left-0 w-[3px] bg-gradient-to-b from-accent to-accent2 opacity-70"
                  aria-hidden="true"
                />
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpen(blueprint)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-[14px] font-semibold tracking-[-0.01em]">
                        {blueprint.title}
                      </h3>
                      {blueprint.deepThink ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-accentsoft px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-accent">
                          <Sparkles size={8} />
                          deep
                        </span>
                      ) : null}
                      <span className="rounded-full border border-line px-1.5 py-0.5 font-mono text-[9px] text-muted">
                        {sectionIds.length}/{total} sections
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-relaxed text-muted">
                      {blueprint.concept}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      {AGENTS.filter((agent) => sectionIds.includes(agent.id)).map((agent) => {
                        const Icon = agent.icon;
                        return (
                          <span
                            key={agent.id}
                            className={cx(
                              "inline-flex items-center gap-1 rounded-md border border-line px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em]",
                              agent.accent,
                            )}
                          >
                            <Icon size={9} />
                            {agent.name}
                          </span>
                        );
                      })}
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10px] text-muted">
                      <span>{formatDateTime(blueprint.createdAt)}</span>
                      <span className="opacity-50">·</span>
                      <span>{formatRelative(blueprint.updatedAt)}</span>
                    </div>
                  </button>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      className="btn-icon"
                      title="Copy as Markdown"
                      aria-label={`Copy ${blueprint.title}`}
                      onClick={() => onCopy(blueprint)}
                    >
                      <Copy size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon"
                      title="Download as Markdown"
                      aria-label={`Download ${blueprint.title}`}
                      onClick={() => onDownload(blueprint)}
                    >
                      <Download size={14} />
                    </button>
                    {pendingDelete === blueprint.id ? (
                      <button
                        type="button"
                        className="btn btn-ghost text-bad"
                        onClick={() => {
                          onDelete(blueprint.id);
                          setPendingDelete(null);
                        }}
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn-icon hover:text-bad"
                        title="Delete"
                        aria-label={`Delete ${blueprint.title}`}
                        onClick={() => setPendingDelete(blueprint.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

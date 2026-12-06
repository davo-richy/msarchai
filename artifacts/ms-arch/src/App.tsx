import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Header } from "./components/Header";
import { Workspace } from "./components/Workspace";
import { HistoryView } from "./components/HistoryView";
import { Toasts, type Toast } from "./components/Toasts";
import { AGENTS, AGENT_IDS, isAgentId, type AgentId } from "./lib/agents";
import type { Blueprint, Route, SectionMap, StoredSection } from "./lib/types";
import {
  blueprintTitle,
  buildMarkdown,
  copyToClipboard,
  downloadFile,
  downloadSection,
  readSharedDraft,
  sharedUrl,
  slugify,
} from "./lib/format";
import {
  clearBlueprints,
  deleteBlueprint,
  loadBlueprints,
  loadDraft,
  loadTheme,
  saveBlueprint,
  saveDraft,
  saveTheme,
  type Theme,
} from "./lib/storage";

interface RunResponse {
  agentId?: string;
  text?: string;
  error?: boolean;
  message?: string;
  elapsedMs?: number;
}

const emptySections = (): SectionMap =>
  Object.fromEntries(AGENT_IDS.map((id) => [id, { status: "idle", text: "" }]));

const newId = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function cleanErrorMessage(payload: RunResponse | null, status: number): string {
  if (payload?.message) return payload.message;
  if (payload?.text) {
    const text = payload.text
      .replace(/^>\s?/gm, "")
      .replace(/⚠️?\s*This section could not be generated\.?/i, "")
      .replace(/\s+/g, " ")
      .trim();
    if (text) return text;
  }
  return `The request failed (${status}).`;
}

export default function App() {
  const sharedRef = useRef(readSharedDraft());
  const draftRef = useRef(loadDraft());

  const [concept, setConcept] = useState(
    () => sharedRef.current?.concept ?? draftRef.current?.concept ?? "",
  );
  const [stack, setStack] = useState(
    () => sharedRef.current?.stack || draftRef.current?.stack || "",
  );
  const [title, setTitle] = useState(() => sharedRef.current?.title ?? draftRef.current?.title ?? "");
  const [deepThink, setDeepThink] = useState(
    () => sharedRef.current?.deepThink ?? draftRef.current?.deepThink ?? false,
  );

  const [selected, setSelected] = useState<AgentId[]>(() => [...AGENT_IDS]);
  const [sections, setSections] = useState<SectionMap>(emptySections);
  const [blueprintId, setBlueprintId] = useState(newId);
  const [createdAt, setCreatedAt] = useState(() => new Date().toISOString());
  const [history, setHistory] = useState<Blueprint[]>(() => loadBlueprints());
  const [route, setRoute] = useState<Route>(() =>
    window.location.hash === "#/history" ? "history" : "workspace",
  );
  const [theme, setTheme] = useState<Theme>(() => loadTheme());
  const [toasts, setToasts] = useState<Toast[]>([]);

  const runCounter = useRef(0);
  const metaRef = useRef({ title, concept, stack, deepThink, createdAt });
  metaRef.current = { title, concept, stack, deepThink, createdAt };

  const running = useMemo(
    () => Object.values(sections).some((section) => section.status === "loading"),
    [sections],
  );

  const pushToast = useCallback((message: string, tone: Toast["tone"] = "info") => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 3400);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveDraft({ concept, stack, title, deepThink });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [concept, stack, title, deepThink]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.hash === "#/history" ? "history" : "workspace");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const goTo = useCallback((next: Route) => {
    setRoute(next);
    const target = next === "history" ? "#/history" : "#/";
    if (window.location.hash !== target) {
      window.history.pushState(null, "", target);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const runOne = useCallback(
    async (agentId: AgentId, run: number): Promise<void> => {
      if (runCounter.current !== run) return;

      setSections((current) => ({
        ...current,
        [agentId]: { status: "loading", text: current[agentId]?.text ?? "" },
      }));

      const startedAt = performance.now();

      try {
        const response = await fetch("/api/run-agent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ agentId, concept, stack, deepThink }),
        });

        const payload = (await response.json().catch(() => null)) as RunResponse | null;

        if (runCounter.current !== run) return;

        if (!response.ok || !payload || payload.error) {
          throw new Error(cleanErrorMessage(payload, response.status));
        }

        const text = (payload.text ?? "").trim();
        if (!text) throw new Error("The AI returned an empty section. Try again.");

        setSections((current) => ({
          ...current,
          [agentId]: {
            status: "done",
            text,
            elapsedMs: payload.elapsedMs ?? Math.round(performance.now() - startedAt),
            updatedAt: new Date().toISOString(),
          },
        }));
      } catch (error) {
        if (runCounter.current !== run) return;
        setSections((current) => ({
          ...current,
          [agentId]: {
            status: "error",
            text: current[agentId]?.text ?? "",
            error:
              error instanceof Error
                ? error.message
                : "Something went wrong while calling the AI service.",
          },
        }));
      }
    },
    [concept, stack, deepThink],
  );

  const runMany = useCallback(
    async (ids: AgentId[]) => {
      const targets = ids.length ? ids : [...AGENT_IDS];
      if (concept.trim().length < 10 || !stack.trim() || targets.length === 0) return;

      const run = runCounter.current + 1;
      runCounter.current = run;
      setCreatedAt(new Date().toISOString());
      setBlueprintId(newId());
      goTo("workspace");

      await Promise.all(targets.map((id) => runOne(id, run)));
    },
    [concept, stack, goTo, runOne],
  );

  const regenerate = useCallback(
    (agentId: AgentId) => {
      if (concept.trim().length < 10 || !stack.trim()) {
        pushToast("Add an idea and a stack before regenerating.", "error");
        return;
      }
      if (sections[agentId]?.status === "loading") return;
      void runOne(agentId, runCounter.current);
    },
    [concept, stack, pushToast, runOne, sections],
  );

  // Persist completed runs (and regenerated sections) to browser history.
  useEffect(() => {
    if (running) return;
    const stored: Record<string, StoredSection> = {};
    for (const [id, section] of Object.entries(sections)) {
      if (section.status === "done" && section.text.trim()) {
        stored[id] = { text: section.text, elapsedMs: section.elapsedMs };
      }
    }
    if (Object.keys(stored).length === 0) return;

    const meta = metaRef.current;
    const blueprint: Blueprint = {
      id: blueprintId,
      title: blueprintTitle(meta.title, meta.concept),
      concept: meta.concept.trim(),
      stack: meta.stack.trim(),
      deepThink: meta.deepThink,
      createdAt: meta.createdAt,
      updatedAt: new Date().toISOString(),
      sections: stored,
    };
    setHistory(saveBlueprint(blueprint));
  }, [running, sections, blueprintId]);

  const toggleAgent = useCallback((id: AgentId) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return AGENT_IDS.filter((agentId) => next.has(agentId));
    });
  }, []);

  const currentStored = useCallback((): Record<string, StoredSection> => {
    const stored: Record<string, StoredSection> = {};
    for (const [id, section] of Object.entries(sections)) {
      if (section.status === "done" && section.text.trim()) {
        stored[id] = { text: section.text, elapsedMs: section.elapsedMs };
      }
    }
    return stored;
  }, [sections]);

  const currentBlueprint = useCallback(
    (): Blueprint => ({
      id: blueprintId,
      title: blueprintTitle(title, concept),
      concept: concept.trim(),
      stack: stack.trim(),
      deepThink,
      createdAt,
      updatedAt: new Date().toISOString(),
      sections: currentStored(),
    }),
    [blueprintId, title, concept, stack, deepThink, createdAt, currentStored],
  );

  const copyAll = useCallback(async () => {
    const blueprint = currentBlueprint();
    if (Object.keys(blueprint.sections).length === 0) {
      pushToast("Nothing to copy yet — generate a section first.", "error");
      return;
    }
    const ok = await copyToClipboard(buildMarkdown(blueprint));
    pushToast(ok ? "Blueprint copied as Markdown." : "Copy failed — your browser blocked the clipboard.", ok ? "ok" : "error");
  }, [currentBlueprint, pushToast]);

  const exportAll = useCallback(() => {
    const blueprint = currentBlueprint();
    if (Object.keys(blueprint.sections).length === 0) {
      pushToast("Nothing to export yet — generate a section first.", "error");
      return;
    }
    const filename = `${slugify(blueprint.title)}.md`;
    downloadFile(filename, buildMarkdown(blueprint), "text/markdown");
    pushToast(`Downloaded ${filename}`, "ok");
  }, [currentBlueprint, pushToast]);

  const copySection = useCallback(
    async (id: AgentId) => {
      const text = sections[id]?.text;
      if (!text) return;
      const ok = await copyToClipboard(text);
      pushToast(ok ? "Section copied." : "Copy failed — your browser blocked the clipboard.", ok ? "ok" : "error");
    },
    [sections, pushToast],
  );

  const downloadSectionFile = useCallback(
    (id: AgentId) => {
      const text = sections[id]?.text;
      if (!text) return;
      const blueprint = currentBlueprint();
      const filename = downloadSection(blueprint.title, id, text);
      if (filename) pushToast(`Downloaded ${filename}`, "ok");
    },
    [sections, currentBlueprint, pushToast],
  );

  const reset = useCallback(() => {
    runCounter.current += 1;
    setConcept("");
    setStack("");
    setTitle("");
    setDeepThink(false);
    setSections(emptySections());
    setSelected([...AGENT_IDS]);
    setBlueprintId(newId());
    setCreatedAt(new Date().toISOString());
    pushToast("Workspace cleared.");
  }, [pushToast]);

  const share = useCallback(async () => {
    if (!concept.trim()) {
      pushToast("Describe an idea first, then copy the share link.", "error");
      return;
    }
    const ok = await copyToClipboard(sharedUrl({ concept, stack, title, deepThink }));
    pushToast(
      ok ? "Share link copied — it prefills the idea and stack." : "Copy failed — your browser blocked the clipboard.",
      ok ? "ok" : "error",
    );
  }, [concept, stack, title, deepThink, pushToast]);

  const openBlueprint = useCallback(
    (blueprint: Blueprint) => {
      runCounter.current += 1;
      setConcept(blueprint.concept);
      setStack(blueprint.stack);
      setTitle(blueprint.title);
      setDeepThink(blueprint.deepThink);
      setCreatedAt(blueprint.createdAt);
      setBlueprintId(blueprint.id);

      setSections(() => {
        const next = emptySections();
        for (const id of AGENT_IDS) {
          const stored = blueprint.sections[id];
          if (stored?.text) {
            next[id] = {
              status: "done",
              text: stored.text,
              elapsedMs: stored.elapsedMs,
              updatedAt: blueprint.updatedAt,
            };
          }
        }
        return next;
      });

      const savedIds = Object.keys(blueprint.sections).filter(isAgentId);
      setSelected(savedIds.length ? savedIds : [...AGENT_IDS]);
      goTo("workspace");
      pushToast(`Opened “${blueprint.title}”.`, "ok");
    },
    [goTo, pushToast],
  );

  const removeFromHistory = useCallback((id: string) => {
    setHistory(deleteBlueprint(id));
  }, []);

  const clearHistory = useCallback(() => {
    setHistory(clearBlueprints());
  }, []);

  const copyHistoryItem = useCallback(
    async (blueprint: Blueprint) => {
      const ok = await copyToClipboard(buildMarkdown(blueprint));
      pushToast(ok ? "Blueprint copied as Markdown." : "Copy failed.", ok ? "ok" : "error");
    },
    [pushToast],
  );

  const downloadHistoryItem = useCallback(
    (blueprint: Blueprint) => {
      const filename = `${slugify(blueprint.title)}.md`;
      downloadFile(filename, buildMarkdown(blueprint), "text/markdown");
      pushToast(`Downloaded ${filename}`, "ok");
    },
    [pushToast],
  );

  return (
    <div className="flex min-h-screen flex-col text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:border focus:border-line focus:bg-panel focus:px-3 focus:py-2 focus:text-[12px] focus:font-semibold focus:shadow-[var(--shadow)]"
      >
        Skip to content
      </a>
      <Header
        route={route}
        savedCount={history.length}
        theme={theme}
        running={running}
        onNavigate={goTo}
        onToggleTheme={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}
      />

      <main id="main" className="flex-1">
        {route === "workspace" ? (
          <Workspace
            concept={concept}
            stack={stack}
            title={title}
            deepThink={deepThink}
            selected={selected}
            sections={sections}
            running={running}
            savedCount={history.length}
            onConcept={setConcept}
            onStack={setStack}
            onTitle={setTitle}
            onDeepThink={setDeepThink}
            onToggleAgent={toggleAgent}
            onSelectAll={() => setSelected([...AGENT_IDS])}
            onClearSelection={() => setSelected([])}
            onRun={() => void runMany(selected)}
            onRegenerate={regenerate}
            onShare={() => void share()}
            onReset={reset}
            onCopyAll={() => void copyAll()}
            onExportAll={exportAll}
            onCopySection={(id) => void copySection(id)}
            onDownloadSection={downloadSectionFile}
            onOpenHistory={() => goTo("history")}
          />
        ) : (
          <HistoryView
            blueprints={history}
            onOpen={openBlueprint}
            onDelete={removeFromHistory}
            onClear={clearHistory}
            onCopy={(blueprint) => void copyHistoryItem(blueprint)}
            onDownload={downloadHistoryItem}
          />
        )}
      </main>

      <footer className="mt-4 border-t border-line bg-panel/40 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-[1560px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="grid size-6 place-items-center rounded-md bg-gradient-to-br from-accent to-accent2 font-mono text-[9px] font-bold text-accentink">
              MS
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
              MS·ARCH — {AGENTS.length} specialists per run
            </span>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
            History stays in this browser
          </span>
        </div>
      </footer>

      <Toasts toasts={toasts} />
    </div>
  );
}

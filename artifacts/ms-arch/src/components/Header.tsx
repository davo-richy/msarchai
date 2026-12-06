import { History, LayoutGrid, Loader2, Moon, Sun } from "lucide-react";
import type { Route } from "../lib/types";
import type { Theme } from "../lib/storage";
import { cx } from "../lib/cx";

interface HeaderProps {
  route: Route;
  savedCount: number;
  theme: Theme;
  running: boolean;
  onNavigate: (route: Route) => void;
  onToggleTheme: () => void;
}

function NavButton({
  active,
  onClick,
  icon: Icon,
  children,
  count,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof LayoutGrid;
  children: React.ReactNode;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cx(
        "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium transition-all",
        active
          ? "bg-panel text-ink shadow-[var(--shadow-sm)] ring-1 ring-line"
          : "text-muted hover:bg-panel/60 hover:text-ink",
      )}
    >
      <Icon size={14} className={active ? "text-accent" : undefined} />
      {children}
      {count ? (
        <span className="rounded-full bg-accentsoft px-1.5 py-0.5 font-mono text-[10px] leading-none text-accent">
          {count}
        </span>
      ) : null}
    </button>
  );
}

export function Header({
  route,
  savedCount,
  theme,
  running,
  onNavigate,
  onToggleTheme,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-[1560px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onNavigate("workspace")}
          className="group flex items-center gap-2.5"
          aria-label="MS Arch home"
        >
          <span className="relative grid size-8 place-items-center overflow-hidden rounded-[10px] bg-gradient-to-br from-accent to-accent2 font-mono text-[11px] font-bold tracking-tight text-accentink shadow-[0_8px_18px_-10px_var(--accent)] transition-transform group-hover:-rotate-3">
            MS
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-mono text-[12.5px] font-semibold tracking-[0.16em]">MS·ARCH</span>
            <span className="mt-1 hidden font-mono text-[8.5px] uppercase tracking-[0.22em] text-muted sm:block">
              blueprint studio
            </span>
          </span>
        </button>

        <span className="mx-1 hidden h-6 w-px bg-line sm:block" />

        <nav className="flex items-center gap-1 rounded-xl border border-line bg-panel2 p-1">
          <NavButton
            active={route === "workspace"}
            onClick={() => onNavigate("workspace")}
            icon={LayoutGrid}
          >
            Workspace
          </NavButton>
          <NavButton
            active={route === "history"}
            onClick={() => onNavigate("history")}
            icon={History}
            count={savedCount}
          >
            History
          </NavButton>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <span
            className={cx(
              "hidden items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors md:flex",
              running
                ? "border-accent/40 bg-accentsoft text-accent"
                : "border-line text-muted",
            )}
            aria-live="polite"
          >
            {running ? (
              <Loader2 size={10} className="animate-spin" />
            ) : (
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-ok/60" />
                <span className="relative inline-flex size-1.5 rounded-full bg-ok" />
              </span>
            )}
            {running ? "Generating" : "7 specialists"}
          </span>
          <button
            type="button"
            onClick={onToggleTheme}
            className="btn-icon size-8 border border-line bg-panel"
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </div>
    </header>
  );
}

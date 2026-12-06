import { AlertTriangle, Check, Info } from "lucide-react";
import { cx } from "../lib/cx";

export interface Toast {
  id: number;
  message: string;
  tone: "ok" | "error" | "info";
}

const ICONS = {
  ok: Check,
  error: AlertTriangle,
  info: Info,
} as const;

export function Toasts({ toasts }: { toasts: Toast[] }) {
  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[min(92vw,360px)] flex-col gap-2"
    >
      {toasts.map((toast) => {
        const Icon = ICONS[toast.tone];
        return (
          <div
            key={toast.id}
            className="toast-in card relative flex items-start gap-2.5 overflow-hidden px-3.5 py-2.5 pl-4 text-[12px] leading-snug"
          >
            <span
              className={cx(
                "absolute inset-y-0 left-0 w-[3px]",
                toast.tone === "ok" && "bg-ok",
                toast.tone === "error" && "bg-bad",
                toast.tone === "info" && "bg-accent",
              )}
              aria-hidden="true"
            />
            <Icon
              size={14}
              className={cx(
                "mt-0.5 shrink-0",
                toast.tone === "ok" && "text-ok",
                toast.tone === "error" && "text-bad",
                toast.tone === "info" && "text-accent",
              )}
            />
            <span className="text-ink">{toast.message}</span>
          </div>
        );
      })}
    </div>
  );
}

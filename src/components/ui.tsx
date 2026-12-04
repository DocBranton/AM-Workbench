import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { Project } from "@/lib/cad/types";

export function Button({
  children,
  onClick,
  type = "button",
  tone = "primary",
  disabled,
  className,
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  tone?: "primary" | "quiet" | "line" | "danger";
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-40",
        tone === "primary" && "bg-primary text-primary-ink hover:brightness-110",
        tone === "quiet" && "bg-surface-2 text-fg hover:bg-line",
        tone === "line" && "border border-line bg-surface text-fg hover:border-primary",
        tone === "danger" && "bg-danger text-primary-ink",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-display text-xs tracking-widest text-muted uppercase">{label}</span>
      {children}
    </label>
  );
}

export const inputClass =
  "min-h-11 w-full rounded-md border border-line bg-bg-deep px-3 text-base text-fg outline-none focus:border-primary";

export function Pill({ children, tone = "line" }: { children: ReactNode; tone?: "line" | "ok" | "warn" | "danger" | "wing" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm px-2 py-1 font-display text-xs tracking-wide uppercase",
        tone === "line" && "border border-line text-muted",
        tone === "ok" && "bg-surface-2 text-ok",
        tone === "warn" && "bg-surface-2 text-warn",
        tone === "danger" && "bg-surface-2 text-danger",
        tone === "wing" && "bg-wing-dim text-wing",
      )}
    >
      {children}
    </span>
  );
}

export function statusTone(status: string): "ok" | "warn" | "danger" | "wing" | "line" {
  if (status === "confirmed") return "ok";
  if (status === "to-confirm") return "warn";
  if (status === "review") return "danger";
  if (status === "guessed") return "wing";
  return "line";
}

export function statusText(status: string) {
  if (status === "to-confirm") return "To confirm";
  if (status === "review") return "Review";
  if (status === "guessed") return "Not on drawing — guessed";
  if (status === "confirmed") return "Confirmed";
  return status;
}

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 40" className={className} aria-hidden>
      <path fill="currentColor" d="M32 8 36 18 32 16 28 18 32 8Z" />
      <path fill="currentColor" d="M6 24 22 20 32 22 42 20 58 24 50 22 32 26 14 22 6 24Z" />
      <path fill="currentColor" d="M8 28 24 24 32 30 40 24 56 28 46 26 32 34 18 26 8 28Z" opacity="0.7" />
    </svg>
  );
}

export function ProjectLink({ project, children }: { project: Project; children: ReactNode }) {
  return (
    <Link to="/project/$id" params={{ id: project.id }} className="block min-w-0">
      {children}
    </Link>
  );
}

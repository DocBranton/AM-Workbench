import { Link, useRouterState } from "@tanstack/react-router";
import { FolderOpen, Home, Library, Factory, Handshake, PenTool, Printer, ShieldCheck, Users, X } from "lucide-react";
import type { ReactNode } from "react";
import { LIBRARY_ID } from "@/lib/components/register";
import { cn } from "@/lib/cn";

const workspace = [
  { to: "/", label: "Home", icon: Home },
  { to: "/community", label: "Community", icon: Users },
  { to: "/work", label: "My Work", icon: FolderOpen },
  { to: "/enterprise-capability", label: "Enterprise Capability View", icon: Factory },
  { to: "/manufacturing-assistance", label: "Manufacturing Assistance", icon: Handshake },
] as const;

const tools = [
  { to: "/studio", label: "Design Studio", icon: PenTool },
  { to: "/validate", label: "Feature Validation", icon: ShieldCheck },
  { to: "/print-prep", label: "Print Prep", icon: Printer },
] as const;

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <>
      {open && <button type="button" className="fixed inset-0 z-40 bg-bg-deep/70 md:hidden" aria-label="Close navigation" onClick={onClose} />}
      <nav
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-surface pt-2 transition-transform duration-200 md:static md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between px-3 md:hidden">
          <p className="font-display tracking-widest text-muted uppercase">Navigate</p>
          <button type="button" className="grid size-11 place-items-center" onClick={onClose} aria-label="Close">
            <X className="size-5" />
          </button>
        </div>
        <Group label="Workspace">
          {workspace.map((item) => (
            <Item key={item.to} to={item.to} label={item.label} icon={item.icon} active={path === item.to} onClose={onClose} />
          ))}
        </Group>
        <Group label="Tools">
          <Link to="/project/$id" params={{ id: LIBRARY_ID }} onClick={onClose} className={cn("flex min-h-11 items-center gap-3 rounded-md px-3 text-sm", path === "/project/" + LIBRARY_ID ? "bg-surface-2 text-primary" : "text-fg hover:bg-surface-2")}><Library className="size-4" /> Component Library</Link>
          {tools.map((item) => (
            <Item key={item.to} to={item.to} label={item.label} icon={item.icon} active={path === item.to} onClose={onClose} />
          ))}
        </Group>
        <p className="mt-auto px-4 py-4 text-xs tracking-wide text-muted uppercase">Innovation · Sustainment · Readiness</p>
      </nav>
    </>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mt-3 px-2">
      <p className="px-3 py-2 font-display text-xs tracking-widest text-muted uppercase">{label}</p>
      <div className="flex flex-col gap-1">{children}</div>
    </div>
  );
}

function Item({
  to,
  label,
  icon: Icon,
  active,
  onClose,
}: {
  to: "/" | "/community" | "/work" | "/studio" | "/validate" | "/print-prep" | "/enterprise-capability" | "/manufacturing-assistance";
  label: string;
  icon: typeof Home;
  active: boolean;
  onClose: () => void;
}) {
  return (
    <Link
      to={to}
      onClick={onClose}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-md px-3 text-sm",
        active ? "bg-surface-2 text-primary" : "text-fg hover:bg-surface-2",
      )}
    >
      <Icon className="size-4" />
      {label}
    </Link>
  );
}

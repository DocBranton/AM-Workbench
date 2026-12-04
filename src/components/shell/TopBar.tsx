import { Link, useRouterState } from "@tanstack/react-router";
import { Bell, Menu, Search } from "lucide-react";
import { useState } from "react";
import { formatStamp, initials, visibilityLabel } from "@/lib/cad/catalog";
import { useCad } from "@/lib/cad/store";
import type { Branch } from "@/lib/cad/types";
import { Mark } from "@/components/ui";
import { openWingman } from "./Wingman";

export function TopBar({ onMenu }: { onMenu: () => void }) {
  const operator = useCad((s) => s.operator);
  const setOperator = useCad((s) => s.setOperator);
  const notices = useCad((s) => s.notices);
  const markNotice = useCad((s) => s.markNotice);
  const markAll = useCad((s) => s.markAllNotices);
  const projects = useCad((s) => s.projects);
  const restore = useCad((s) => s.restoreSamples);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const project = projects.find((item) => path.startsWith(`/project/${item.id}`) || path.startsWith(`/gallery/${item.id}`));
  const unread = notices.filter((n) => !n.read).length;
  const [ask, setAsk] = useState("");
  const [bell, setBell] = useState(false);
  const [who, setWho] = useState(false);

  return (
    <header className="z-30 flex h-14 shrink-0 items-center gap-2 border-b border-line bg-surface px-2 md:gap-4 md:px-4">
      <button type="button" className="grid size-11 place-items-center text-fg md:hidden" onClick={onMenu} aria-label="Open navigation">
        <Menu className="size-5" />
      </button>
      <Link to="/" className="flex items-center gap-2 text-primary">
        <Mark className="h-6 w-10" />
        <span className="hidden font-display text-xl leading-none font-bold tracking-wide text-fg sm:inline">
          CAD <span className="text-primary">WORKBENCH</span>
        </span>
      </Link>
      {project && (
        <p className="hidden min-w-0 truncate text-sm text-muted lg:block">
          Projects / <span className="text-fg">{project.name}</span>
          <span className="ml-2 text-muted">{visibilityLabel(project.visibility)}</span>
        </p>
      )}
      <form
        className="mx-auto hidden min-w-0 max-w-md flex-1 items-center gap-2 rounded-md border border-line bg-bg-deep px-3 sm:flex"
        onSubmit={(event) => {
          event.preventDefault();
          const q = ask.trim();
          setAsk("");
          openWingman(q || undefined);
        }}
      >
        <Search className="size-4 shrink-0 text-muted" />
        <input
          value={ask}
          onChange={(event) => setAsk(event.target.value)}
          placeholder="Ask your Wingman"
          aria-label="Ask your Wingman"
          className="min-h-11 w-full bg-transparent text-base outline-none placeholder:text-muted"
        />
      </form>
      <button type="button" className="grid size-11 place-items-center text-wing sm:hidden" onClick={() => openWingman()} aria-label="Ask your Wingman">
        <Search className="size-5" />
      </button>
      <label className="hidden items-center gap-2 text-sm md:flex">
        <span className="sr-only">Branch</span>
        <select
          value={operator.branch}
          onChange={(event) => setOperator({ branch: event.target.value as Branch })}
          className="min-h-11 rounded-md border border-line bg-bg-deep px-2 text-fg"
        >
          <option>Air Force</option>
          <option>Army</option>
          <option>Navy</option>
        </select>
      </label>
      <div className="relative">
        <button type="button" className="relative grid size-11 place-items-center" onClick={() => { setBell((v) => !v); setWho(false); }} aria-label={`Notifications, ${unread} unread`}>
          <Bell className="size-5" />
          {unread > 0 && (
            <span className="absolute top-1 right-1 grid min-w-5 place-items-center rounded-sm bg-primary px-1 text-xs font-bold text-primary-ink tabular">
              {unread}
            </span>
          )}
        </button>
        {bell && (
          <div className="absolute right-0 z-50 mt-1 w-80 max-w-[80vw] rounded-md border border-line bg-surface p-2">
            <div className="mb-2 flex items-center justify-between px-2">
              <p className="font-display tracking-wide">Notifications</p>
              <button type="button" className="min-h-11 text-sm text-primary" onClick={markAll}>Mark read</button>
            </div>
            {notices.map((notice) => (
              <a
                key={notice.id}
                href={notice.href}
                onClick={() => { markNotice(notice.id); setBell(false); }}
                className="block rounded-md px-2 py-2 hover:bg-surface-2"
              >
                <p className={notice.read ? "text-muted" : "text-fg"}>{notice.title}</p>
                <p className="text-sm text-muted">{notice.body}</p>
              </a>
            ))}
          </div>
        )}
      </div>
      <div className="relative">
        <button type="button" className="flex items-center gap-2" onClick={() => { setWho((v) => !v); setBell(false); }} aria-label="Workstation identity">
          <span className="hidden text-right lg:block">
            <span className="block text-sm leading-tight">{operator.rank} {operator.name}</span>
            <span className="block text-xs text-muted">{operator.unit} · {formatStamp(operator.lastLogon)}</span>
          </span>
          <span className="grid size-11 place-items-center rounded-md border border-primary bg-surface-2 font-display text-lg text-primary">
            {initials(operator.name)}
          </span>
        </button>
        {who && (
          <form
            className="absolute right-0 z-50 mt-1 w-72 rounded-md border border-line bg-surface p-3"
            onSubmit={(event) => {
              event.preventDefault();
              setWho(false);
            }}
          >
            <p className="font-display text-lg">Workstation identity</p>
            <p className="mb-3 text-sm text-muted">On Databricks this is your single sign-on session. Wingman runs as you.</p>
            <label className="mb-2 block text-sm">Rank
              <input className="mt-1 min-h-11 w-full rounded-md border border-line bg-bg-deep px-2" value={operator.rank} onChange={(e) => setOperator({ rank: e.target.value })} />
            </label>
            <label className="mb-2 block text-sm">Name
              <input className="mt-1 min-h-11 w-full rounded-md border border-line bg-bg-deep px-2" value={operator.name} onChange={(e) => setOperator({ name: e.target.value })} />
            </label>
            <label className="mb-2 block text-sm">Unit
              <input className="mt-1 min-h-11 w-full rounded-md border border-line bg-bg-deep px-2" value={operator.unit} onChange={(e) => setOperator({ unit: e.target.value })} />
            </label>
            <label className="mb-3 block text-sm md:hidden">Branch
              <select className="mt-1 min-h-11 w-full rounded-md border border-line bg-bg-deep px-2" value={operator.branch} onChange={(e) => setOperator({ branch: e.target.value as Branch })}>
                <option>Air Force</option>
                <option>Army</option>
                <option>Navy</option>
              </select>
            </label>
            <p className="mb-3 text-xs text-muted">Last logon {formatStamp(operator.lastLogon)}</p>
            <button type="button" className="min-h-11 text-sm text-primary" onClick={() => { restore(); setWho(false); }}>
              Restore sample projects
            </button>
          </form>
        )}
      </div>
    </header>
  );
}

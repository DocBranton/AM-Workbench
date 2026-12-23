import { createFileRoute, Link } from "@tanstack/react-router";
import { formatStamp, statusLabel } from "@/lib/cad/catalog";
import { useCad } from "@/lib/cad/store";
import { EXPERIMENT_ID, EXPERIMENT_NAME } from "@/lib/components/register";
import { AppShell } from "@/components/shell/AppShell";

export const Route = createFileRoute("/work")({ component: WorkPage });

function WorkPage() {
  const projects = useCad((s) => s.projects).filter((p) => p.mine);
  return (
    <AppShell>
      <div className="space-y-4 p-3 md:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-4xl">My work</h1>
            <p className="text-muted">Resume where you left the part. The link opens the current step.</p>
          </div>
          <Link to="/studio" className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 font-semibold text-primary-ink">New project</Link>
        </div>
        
        <ul className="divide-y divide-line rounded-md border border-line">
          <li><Link to="/project/$id" params={{ id: EXPERIMENT_ID }} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-surface"><span><span className="block font-display text-xl">{EXPERIMENT_NAME}</span><span className="text-sm text-muted">Static concept · make vs. buy</span></span><span className="text-sm text-primary">Concept review</span></Link></li>
          {projects.map((project) => (
            <li key={project.id}>
              <Link to="/project/$id" params={{ id: project.id }} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-surface">
                <span>
                  <span className="block font-display text-xl">{project.name}</span>
                  <span className="text-sm text-muted">{project.sourceLabel} · {formatStamp(project.updatedAt)}</span>
                </span>
                <span className="text-sm text-primary">{statusLabel(project)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </AppShell>
  );
}

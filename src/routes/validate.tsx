import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { modelFlags } from "@/lib/cad/catalog";
import { jobEstimate } from "@/lib/cad/plan";
import { useCad } from "@/lib/cad/store";
import { AppShell } from "@/components/shell/AppShell";
import { inputClass, Pill } from "@/components/ui";

export const Route = createFileRoute("/validate")({ component: ValidatePage });

function ValidatePage() {
  const projects = useCad((s) => s.projects).filter((p) => p.mine);
  const [id, setId] = useState(projects[0]?.id ?? "");
  const project = projects.find((p) => p.id === id) ?? projects[0];
  const flags = project ? modelFlags(project) : [];
  const est = project ? jobEstimate(project) : null;
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-4 p-3 md:p-6">
        <h1 className="font-display text-4xl">Feature validation</h1>
        <p className="text-muted">Check the model against the drawing and against what a printer can actually hold.</p>
        <select className={inputClass} value={project?.id ?? ""} onChange={(e) => setId(e.target.value)}>
          {projects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        {project && est && (
          <ul className="space-y-3">
            <Check ok={project.modelReady} text={project.modelReady ? "Dimensions are confirmed and the solid exists." : "Dimensions are still open. The solid is locked."} />
            <Check ok={!flags.some((f) => f.id === "h7")} text={flags.find((f) => f.id === "h7")?.text ?? "No precision bore that a print cannot meet."} />
            <Check ok={est.fits || !project.orientation} text={project.orientation ? (est.fits ? "The oriented footprint fits the selected bed." : "The oriented part does not fit the bed.") : "Orientation not chosen yet."} />
            <Check ok text={`Material callout ${project.materialCallout}. Print profile ${est.mat.name}.`} />
            {flags.filter((f) => f.id !== "h7" && f.id !== "lock").map((flag) => (
              <li key={flag.id} className="rounded-md border border-line bg-surface p-3 text-sm">
                <Pill tone={flag.severity === "warn" ? "warn" : flag.severity === "block" ? "danger" : "line"}>{flag.severity}</Pill>
                <span className="ml-2">{flag.text}</span>
              </li>
            ))}
          </ul>
        )}
        {project && <Link to="/project/$id" params={{ id: project.id }} className="inline-flex min-h-11 items-center text-primary">Open the project</Link>}
      </div>
    </AppShell>
  );
}

function Check({ ok, text }: { ok: boolean; text: string }) {
  return (
    <li className="rounded-md border border-line bg-surface p-3 text-sm">
      <Pill tone={ok ? "ok" : "warn"}>{ok ? "Met" : "Look"}</Pill>
      <span className="ml-2">{text}</span>
    </li>
  );
}

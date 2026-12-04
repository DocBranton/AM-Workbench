import { Link } from "@tanstack/react-router";
import { openDims, statusLabel } from "@/lib/cad/catalog";
import { useCad } from "@/lib/cad/store";
import type { StepId } from "@/lib/cad/types";
import { cn } from "@/lib/cn";
import { Pill } from "@/components/ui";
import { ModelStep } from "./ModelStep";
import { PlanStep } from "./PlanStep";
import { PrintPanel } from "./PrintPanel";
import { SourceStep } from "./SourceStep";

const tabs: { id: StepId; label: string }[] = [
  { id: "source", label: "Source" },
  { id: "model", label: "Model" },
  { id: "plan", label: "Plan" },
  { id: "print", label: "Print" },
];

export function ProjectScreen({ id }: { id: string }) {
  const project = useCad((s) => s.projects.find((item) => item.id === id));
  const setStep = useCad((s) => s.setStep);
  const remove = useCad((s) => s.removeProject);
  if (!project) {
    return (
      <div className="p-6">
        <p className="font-display text-2xl">That project is not on this workstation.</p>
        <Link to="/work" className="mt-3 inline-flex min-h-11 items-center text-primary">Back to my work</Link>
      </div>
    );
  }
  return (
    <div className="space-y-4 p-3 md:p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-display text-xs tracking-widest text-muted uppercase">{project.category} · {project.sourceLabel}</p>
          <h1 className="font-display text-3xl font-bold">{project.name}</h1>
          <p className="text-sm text-muted">{project.summary}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone={project.printReady ? "ok" : "warn"}>{statusLabel(project)}</Pill>
          <Pill>{project.distribution}</Pill>
          {project.mine && (
            <button type="button" className="min-h-11 text-sm text-muted" onClick={() => remove(project.id)}>Remove</button>
          )}
        </div>
      </div>
      <div className="flex gap-2 overflow-x-auto border-b border-line">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStep(project.id, tab.id)}
            className={cn(
              "min-h-11 shrink-0 border-b-2 px-4 font-display text-lg tracking-wide",
              project.step === tab.id ? "border-primary text-primary" : "border-transparent text-muted",
            )}
          >
            {tab.label}
            {tab.id === "source" && openDims(project).length > 0 ? ` · ${openDims(project).length}` : ""}
          </button>
        ))}
      </div>
      {project.step === "source" && <SourceStep project={project} />}
      {project.step === "model" && <ModelStep project={project} />}
      {project.step === "plan" && <PlanStep project={project} />}
      {project.step === "print" && <PrintPanel project={project} />}
    </div>
  );
}

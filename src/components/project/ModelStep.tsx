import { toast } from "sonner";
import { modelFlags, paramsOf } from "@/lib/cad/catalog";
import { downloadStep, pdfReport } from "@/lib/cad/files";
import { useCad } from "@/lib/cad/store";
import type { Project } from "@/lib/cad/types";
import { Button, Pill } from "@/components/ui";
import { downloadLiveStl, ModelViewer } from "@/components/viewer/ModelViewer";

const tree = [
  { id: "upper", label: "Upper clamp", items: [
    { label: "Extrude", dim: "Height" },
    { label: "Fillet", dim: "Fillet" },
    { label: "Hole pattern", dim: "Hole spacing" },
  ]},
  { id: "lower", label: "Lower base", items: [
    { label: "Sketch", dim: "Length" },
    { label: "Extrude", dim: "Thickness" },
    { label: "Countersink", dim: "Countersink" },
    { label: "Width", dim: "Width" },
  ]},
];

export function ModelStep({ project }: { project: Project }) {
  const edit = useCad((s) => s.editDim);
  const focus = useCad((s) => s.focus);
  const share = useCad((s) => s.shareToGallery);
  const flags = modelFlags(project);
  const params = paramsOf(project);
  if (!project.modelReady) {
    return (
      <div className="rounded-md border border-line bg-surface p-6">
        <p className="font-display text-2xl">Model is locked</p>
        <p className="mt-2 max-w-xl text-muted">Wingman will not build geometry until you confirm every needed dimension on Source. A guess is not a confirmation.</p>
      </div>
    );
  }
  const fields: { label: string; name: string; value: number }[] = [
    { label: "Length", name: "Length", value: params.length },
    { label: "Width", name: "Width", value: params.width },
    { label: "Height", name: "Height", value: params.height },
    { label: "Hole diameter", name: "Hole diameter", value: params.hole },
    { label: "Hole spacing", name: "Hole spacing", value: params.spacing },
    { label: "Thickness", name: "Thickness", value: params.thickness },
  ];
  return (
    <div className="grid gap-4 xl:grid-cols-[220px_minmax(0,1fr)_280px]">
      <div className="rounded-md border border-line bg-surface p-3">
        <p className="font-display text-lg">Feature tree</p>
        <p className="mt-2 text-sm text-fg">{project.name}</p>
        {tree.map((branch) => (
          <div key={branch.id} className="mt-3">
            <p className="text-sm text-primary">{branch.label}</p>
            {branch.items.map((item) => (
              <button
                key={item.label}
                type="button"
                className="block min-h-11 w-full rounded-md px-2 text-left text-sm hover:bg-surface-2"
                onClick={() => {
                  const dim = project.dimensions.find((d) => d.name === item.dim);
                  if (dim) focus(project.id, dim.id);
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        ))}
      </div>
      <ModelViewer projectId={project.id} />
      <div className="space-y-3">
        <div className="rounded-md border border-line bg-surface p-3">
          <p className="font-display text-lg">Parameters</p>
          <p className="text-sm text-muted">Change one and the solid rebuilds. Material stays a callout until Print.</p>
          <div className="mt-3 space-y-2">
            {fields.map((field) => {
              const dim = project.dimensions.find((d) => d.name === field.name);
              return (
                <label key={field.name} className="flex items-center justify-between gap-2 text-sm">
                  <span>{field.label}</span>
                  <input
                    className="min-h-11 w-24 rounded-md border border-line bg-bg-deep px-2 text-right tabular"
                    key={`${field.name}-${dim?.value ?? field.value}`}
                    defaultValue={dim?.value ?? field.value}
                    inputMode="decimal"
                    onBlur={(event) => {
                      if (!dim) return;
                      const value = Number(event.target.value);
                      if (Number.isFinite(value)) edit(project.id, dim.id, value);
                    }}
                  />
                </label>
              );
            })}
            <p className="text-sm text-muted">Material · {project.materialCallout}</p>
          </div>
        </div>
        <div className="rounded-md border border-wing bg-wing-dim p-3 text-sm text-wing">
          <p className="font-display tracking-widest uppercase">Wingman assumptions</p>
          <ul className="mt-2 space-y-2 text-fg">
            {project.assumptions.map((item) => <li key={item.id}>{item.text}</li>)}
          </ul>
        </div>
        <div className="space-y-2">
          {flags.map((flag) => (
            <p key={flag.id} className="text-sm">
              <Pill tone={flag.severity === "block" ? "danger" : flag.severity === "warn" ? "warn" : "line"}>{flag.severity}</Pill>
              <span className="ml-2">{flag.text}</span>
            </p>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={async () => {
            const ok = await downloadLiveStl(`${project.name.replace(/\s+/g, "-").toLowerCase()}.stl`);
            toast(ok ? "STL downloaded" : "Open the model, then download again");
          }}>Download STL</Button>
          <Button tone="line" onClick={() => { downloadStep(project); toast("STEP envelope downloaded"); }}>STEP</Button>
          <Button tone="line" onClick={() => pdfReport(project)}>PDF</Button>
          <Button tone="quiet" onClick={() => { share(project.id); toast(project.distribution === "CUI" || project.distribution === "DIST D" ? "Shared with your community. CUI stays out of Idea Forge." : "Shared to the gallery"); }}>Share to gallery</Button>
        </div>
      </div>
    </div>
  );
}

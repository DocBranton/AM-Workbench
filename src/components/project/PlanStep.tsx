import { toast } from "sonner";
import { ORIENTATIONS } from "@/lib/cad/catalog";
import { downloadPlan3mf } from "@/lib/cad/files";
import { jobEstimate } from "@/lib/cad/plan";
import { useCad } from "@/lib/cad/store";
import type { Project } from "@/lib/cad/types";
import { Button } from "@/components/ui";

export function PlanStep({ project }: { project: Project }) {
  const setOrientation = useCad((s) => s.setOrientation);
  const setQty = useCad((s) => s.setPartQty);
  const toggle = useCad((s) => s.togglePart);
  const addPart = useCad((s) => s.addPart);
  const addPlate = useCad((s) => s.addPlate);
  const setClearance = useCad((s) => s.setClearance);
  const est = jobEstimate(project);
  if (!project.modelReady) {
    return <div className="rounded-md border border-line bg-surface p-6 text-muted">Plan opens after the model is built.</div>;
  }
  return (
    <div className="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)_300px]">
      <div className="rounded-md border border-line bg-surface p-3">
        <p className="font-display text-lg">Parts</p>
        {project.parts.map((part) => (
          <div key={part.id} className="mt-3 flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={part.included} onChange={() => toggle(project.id, part.id)} />
              {part.name}
            </label>
            <input
              className="min-h-11 w-16 rounded-md border border-line bg-bg-deep px-2 text-right"
              type="number"
              min={1}
              max={24}
              value={part.qty}
              onChange={(event) => setQty(project.id, part.id, Number(event.target.value))}
              aria-label={`${part.name} quantity`}
            />
          </div>
        ))}
        <Button tone="line" className="mt-3" onClick={() => addPart(project.id)}>Add another part</Button>
        <label className="mt-4 block text-sm text-muted">Clearance {project.clearance} mm
          <input type="range" min={0} max={16} value={project.clearance} onChange={(e) => setClearance(project.id, Number(e.target.value))} className="mt-2 w-full accent-primary" />
        </label>
      </div>
      <div className="rounded-md border border-line bg-bg-deep p-3">
        <div className="mb-2 flex items-center justify-between">
          <p className="font-display text-lg">Build plates · {est.printer.name}</p>
          <Button tone="quiet" onClick={() => addPlate(project.id)}>Add plate</Button>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: Math.max(est.plates, 1) }, (_, index) => {
            const plate = est.packed[index] ?? [];
            const [bw, bd] = est.printer.bed;
            return (
              <svg key={index} viewBox={`0 0 ${bw} ${bd}`} className="w-full rounded-md border border-line bg-surface">
                <rect x="0" y="0" width={bw} height={bd} fill="#07111f" stroke="#1e3d5c" />
                {plate.map((part) => (
                  <g key={part.name + part.x}>
                    <rect x={part.x} y={part.y} width={part.w} height={part.d} fill="#14304c" stroke="#2f9bff" />
                    <text x={part.x + 4} y={part.y + 14} fill="#e8f1f8" fontSize={Math.max(8, Math.min(12, part.w / 8))}>{part.name.slice(0, 18)}</text>
                  </g>
                ))}
                <text x="8" y={bd - 8} fill="#8eabc4" fontSize="12">Plate {index + 1}</text>
              </svg>
            );
          })}
        </div>
        <p className={`mt-3 text-sm ${est.fits ? "text-ok" : "text-danger"}`}>
          {est.empty ? "Add at least one part." : est.tooBig ? "A part exceeds the bed. Pick a larger printer or a different orientation." : `Fits with ${project.clearance} mm clearance.`}
        </p>
      </div>
      <div className="space-y-3">
        <div className="rounded-md border border-wing bg-wing-dim p-3 text-sm">
          <p className="font-display tracking-widest text-wing uppercase">Wingman</p>
          <p className="mt-1 text-fg">Print flange-down so the bolt holes need no support. I will not apply that until you choose it.</p>
        </div>
        {ORIENTATIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setOrientation(project.id, item.id)}
            className={`w-full rounded-md border p-3 text-left ${project.orientation === item.id ? "border-primary" : "border-line"}`}
          >
            <span className="flex items-center justify-between">
              <span className="font-semibold">{item.label}</span>
              {item.recommended && <span className="text-xs tracking-widest text-primary uppercase">Recommended</span>}
            </span>
            <span className="mt-1 block text-sm text-muted">{item.tradeoff}</span>
          </button>
        ))}
        <div className="rounded-md border border-line bg-surface p-3 text-sm">
          <p className="font-display text-lg">Job estimate</p>
          <p className="mt-2 tabular">{est.plates} plate{est.plates === 1 ? "" : "s"} · {formatTime(est.sec)}</p>
          <p className="tabular">{est.grams.toFixed(0)} g filament · {est.supportGrams.toFixed(0)} g support</p>
        </div>
        <Button
          tone="line"
          onClick={() => {
            downloadPlan3mf(project);
            toast("3MF plan downloaded");
          }}
        >
          Download plan as 3MF
        </Button>
      </div>
    </div>
  );
}

function formatTime(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  if (h <= 0) return `${m} min`;
  return `${h} h ${m} min`;
}

import { useState } from "react";
import { toast } from "sonner";
import { MATERIALS, PRINTERS, QUALITY, formatDuration } from "@/lib/cad/catalog";
import { buildGcode, jobEstimate } from "@/lib/cad/plan";
import { downloadText } from "@/lib/cad/files";
import { useCad } from "@/lib/cad/store";
import type { PrintMaterialId, PrinterId, Project, QualityId } from "@/lib/cad/types";
import { Button, inputClass } from "@/components/ui";
import { SliceView } from "@/components/viewer/SliceView";

export function PrintPanel({ project }: { project: Project }) {
  const setPrinter = useCad((s) => s.setPrinter);
  const setMaterial = useCad((s) => s.setPrintMaterial);
  const setQuality = useCad((s) => s.setQuality);
  const setStrength = useCad((s) => s.setStrength);
  const setSupports = useCad((s) => s.setSupports);
  const setBrim = useCad((s) => s.setBrim);
  const setLayer = useCad((s) => s.setLayerOverride);
  const setSlice = useCad((s) => s.setSliceLayer);
  const markSliced = useCad((s) => s.markSliced);
  const [advanced, setAdvanced] = useState(false);
  const [slicing, setSlicing] = useState(false);
  const est = jobEstimate(project);
  const ready = project.modelReady && !!project.orientation && est.fits;
  const layer = Math.min(project.sliceLayer, Math.max(0, est.layers - 1));

  return (
    <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
      <div className="space-y-3 rounded-md border border-line bg-surface p-3">
        <label className="block text-sm">Printer
          <select className={`${inputClass} mt-1`} value={project.printerId} onChange={(e) => setPrinter(project.id, e.target.value as PrinterId)}>
            {PRINTERS.map((printer) => <option key={printer.id} value={printer.id}>{printer.name} · {printer.bed[0]}×{printer.bed[1]}</option>)}
          </select>
        </label>
        <label className="block text-sm">Material
          <select className={`${inputClass} mt-1`} value={project.printMaterial} onChange={(e) => setMaterial(project.id, e.target.value as PrintMaterialId)}>
            {MATERIALS.map((mat) => <option key={mat.id} value={mat.id}>{mat.name} {mat.nozzle} / {mat.bed} C</option>)}
          </select>
        </label>
        <p className="font-display text-xs tracking-widest text-muted uppercase">Quality</p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(QUALITY) as QualityId[]).map((id) => (
            <Button key={id} tone={project.quality === id ? "primary" : "quiet"} onClick={() => setQuality(project.id, id)}>{QUALITY[id].label}</Button>
          ))}
        </div>
        <p className="font-display text-xs tracking-widest text-muted uppercase">Strength</p>
        <div className="flex flex-wrap gap-2">
          <Button tone={project.walls === 2 ? "primary" : "quiet"} onClick={() => setStrength(project.id, 2, 10)}>Light</Button>
          <Button tone={project.walls === 3 ? "primary" : "quiet"} onClick={() => setStrength(project.id, 3, 20)}>Standard</Button>
          <Button tone={project.walls >= 5 ? "primary" : "quiet"} onClick={() => setStrength(project.id, 5, 70)}>Solid</Button>
        </div>
        <label className="block text-sm">Walls {project.walls}
          <input type="range" min={1} max={8} value={project.walls} onChange={(e) => setStrength(project.id, Number(e.target.value), project.infill)} className="w-full accent-primary" />
        </label>
        <label className="block text-sm">Infill {project.infill}%
          <input type="range" min={0} max={100} value={project.infill} onChange={(e) => setStrength(project.id, project.walls, Number(e.target.value))} className="w-full accent-primary" />
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" checked={project.supports} onChange={(e) => setSupports(project.id, e.target.checked)} /> Supports
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" checked={project.brim} onChange={(e) => setBrim(project.id, e.target.checked)} /> Brim
        </label>
        <button type="button" className="min-h-11 text-sm text-primary" onClick={() => setAdvanced((v) => !v)}>Advanced settings</button>
        {advanced && (
          <label className="block text-sm">Layer height override (mm)
            <input
              className={`${inputClass} mt-1`}
              placeholder={String(QUALITY[project.quality].layer)}
              value={project.layerOverride ?? ""}
              onChange={(e) => setLayer(project.id, e.target.value ? Number(e.target.value) : null)}
            />
          </label>
        )}
        <Button
          disabled={!ready || slicing}
          onClick={() => {
            setSlicing(true);
            window.setTimeout(() => {
              markSliced(project.id);
              setSlicing(false);
              toast("Sliced on this workstation. Nothing was uploaded.");
            }, 700);
          }}
        >
          {slicing ? "Slicing…" : "Slice"}
        </Button>
        {!project.orientation && <p className="text-sm text-muted">Choose an orientation on Plan before slicing.</p>}
        {!est.fits && <p className="text-sm text-danger">The plan does not fit the bed.</p>}
      </div>
      <div className="space-y-3">
        <SliceView project={{ ...project, sliceLayer: layer }} />
        <label className="block text-sm">Layer {layer + 1} of {est.layers} · Z {((layer + 1) * est.lh).toFixed(2)} mm
          <input type="range" min={0} max={Math.max(0, est.layers - 1)} value={layer} onChange={(e) => setSlice(project.id, Number(e.target.value))} className="w-full accent-primary" />
        </label>
        <div className="rounded-md border border-line bg-surface p-3 text-sm">
          <p className="font-display text-lg">Estimate</p>
          <p className="tabular mt-1">{formatDuration(est.sec)} · {est.grams.toFixed(0)} g · {est.layers} layers · {est.fits ? "Fits the bed" : "Does not fit"}</p>
          <p className="text-muted">{est.printer.name} · {est.mat.name} {est.mat.nozzle}/{est.mat.bed} C · {est.lh.toFixed(2)} mm</p>
        </div>
        <Button
          tone="line"
          disabled={!project.printReady}
          onClick={() => {
            downloadText(`${project.name.replace(/\s+/g, "-").toLowerCase()}.gcode`, buildGcode(project), "text/x-gcode");
            toast("G-code downloaded from this browser");
          }}
        >
          Download G-code
        </Button>
        <p className="text-sm text-muted">Slice stays in the browser. The G-code is a workstation toolpath for this envelope, not a shop-certified program.</p>
      </div>
    </div>
  );
}

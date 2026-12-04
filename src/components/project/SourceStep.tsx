import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { controlled, formatStamp, openDims, visibilityLabel } from "@/lib/cad/catalog";
import { holdFile, runRead } from "@/lib/cad/read";
import { readFileMeta } from "@/lib/cad/sniff";
import { useCad } from "@/lib/cad/store";
import type { Project, Visibility } from "@/lib/cad/types";
import { Button, Field, inputClass, Pill, statusText, statusTone } from "@/components/ui";
import { Drawing } from "@/components/viewer/Drawing";

export function SourceStep({ project }: { project: Project }) {
  const confirmDim = useCad((s) => s.confirmDim);
  const dismissDim = useCad((s) => s.dismissDim);
  const editDim = useCad((s) => s.editDim);
  const addDim = useCad((s) => s.addDim);
  const focus = useCad((s) => s.focus);
  const build = useCad((s) => s.buildModel);
  const setVisibility = useCad((s) => s.setVisibility);
  const addShare = useCad((s) => s.addShare);
  const removeShare = useCad((s) => s.removeShare);
  const replaceSource = useCad((s) => s.replaceSource);
  const setKnown = useCad((s) => s.setKnown);
  const setStep = useCad((s) => s.setStep);
  const [sheet, setSheet] = useState(project.focusDim ? project.dimensions.find((d) => d.id === project.focusDim)?.sheet ?? 1 : 1);
  const [shareName, setShareName] = useState("");
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ name: "", value: "10", tolerance: "±0.2" });
  const fileRef = useRef<HTMLInputElement>(null);
  const started = useRef(false);
  const open = openDims(project);
  const locked = open.length > 0 || project.readState !== "done";

  useEffect(() => {
    const dim = project.dimensions.find((d) => d.id === project.focusDim);
    if (dim) setSheet(dim.sheet);
  }, [project.focusDim, project.dimensions]);

  useEffect(() => {
    if (started.current || !project.autoRead || project.readState !== "idle") return;
    started.current = true;
    void runRead(project.id);
  }, [project.autoRead, project.id, project.readState]);

  async function onFile(file: File) {
    const meta = await readFileMeta(file);
    if (meta.marking.level === "stop") {
      toast.error("This workstation will not ingest a SECRET marking. The file was not kept.");
      holdFile(project.id, null);
      return;
    }
    holdFile(project.id, file);
    const distribution =
      meta.marking.level === "cui" ? "CUI" : meta.marking.level === "dist" ? "DIST D" : meta.marking.level === "unclass" ? "UNCLASSIFIED" : project.distribution;
    replaceSource(project.id, {
      fileName: file.name,
      fileSize: meta.sizeLabel,
      sheetCount: meta.pages,
      distribution,
      distributionDetail: meta.marking.label
        ? `${meta.marking.label} detected in the file.`
        : "No distribution marking found in the file text.",
      sourceKind: file.type.startsWith("image/") ? (project.sourceKind === "sketch" ? "sketch" : "photo") : "drawing",
      sourceLabel: file.type.startsWith("image/") ? "from photo" : "from drawing",
    });
    if (meta.marking.label) toast(`Distribution marking: ${meta.marking.label}`);
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
      <div className="space-y-4">
        {project.distribution && (
          <div className={`rounded-md border px-3 py-2 text-sm ${controlled(project) ? "border-warn text-warn" : "border-line text-muted"}`}>
            Distribution {project.distribution}. {project.distributionDetail}
            {controlled(project) && " Sharing is capped at your community."}
          </div>
        )}
        <div
          className="rounded-md border border-dashed border-line bg-surface p-4"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            const file = event.dataTransfer.files?.[0];
            if (file) void onFile(file);
          }}
        >
          <p className="font-display text-xl">Source</p>
          <p className="mt-1 text-sm text-muted">
            {project.fileName ? `${project.fileName} · ${project.sheetCount} sheet${project.sheetCount === 1 ? "" : "s"} · ${project.fileSize}` : "No file yet. Describe the part or drop a drawing, sketch, or photo."}
          </p>
          <p className="mt-1 text-sm text-fg">{project.description}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button tone="line" onClick={() => fileRef.current?.click()}>{project.fileName ? "Replace" : "Upload"}</Button>
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.stl,.obj,.3mf,.step,.stp,.iges,.igs,image/*"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void onFile(file);
              }}
            />
            {project.sourceKind === "photo" && (
              <Field label="One known measurement (mm)">
                <input
                  className={inputClass}
                  inputMode="decimal"
                  value={project.knownMeasurement ?? ""}
                  placeholder="e.g. 80"
                  onChange={(event) => setKnown(project.id, event.target.value ? Number(event.target.value) : null)}
                />
              </Field>
            )}
          </div>
          <div className="mt-3">
            <Button
              disabled={project.readState === "reading" || (project.sourceKind === "photo" && !project.knownMeasurement)}
              onClick={() => void runRead(project.id)}
            >
              {project.readState === "reading" ? "Reading…" : "Read it with Wingman"}
            </Button>
            {project.readState === "reading" && <p className="mt-2 text-sm text-wing">{project.readNote} A full multi-sheet set is about a minute. This pass is the short path.</p>}
            {project.sourceKind === "photo" && !project.knownMeasurement && (
              <p className="mt-2 text-sm text-muted">A photo needs one known measurement before Wingman can set the scale.</p>
            )}
          </div>
        </div>
        {(project.fileName || project.readState === "done" || project.scripted) && (
          <Drawing
            sheet={sheet}
            onSheet={setSheet}
            dims={project.dimensions}
            focus={project.focusDim}
            onFocus={(id) => focus(project.id, id)}
            distribution={project.distribution}
            title={project.name}
          />
        )}
      </div>
      <div className="space-y-3">
        <div className="rounded-md border border-line bg-surface p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="font-display text-xl">What Wingman read</p>
            <Pill>{open.length ? `${open.length} open` : project.readState === "done" ? "All confirmed" : "Not read"}</Pill>
          </div>
          <div className="mb-3 h-2 overflow-hidden rounded-sm bg-bg-deep">
            <div
              className="h-full bg-primary"
              style={{ width: `${project.dimensions.length ? ((project.dimensions.filter((d) => !d.needed || d.status === "confirmed").length / project.dimensions.length) * 100) : 0}%` }}
            />
          </div>
          {project.readState !== "done" && <p className="text-sm text-muted">Nothing is built until you confirm the dimensions.</p>}
          <ul className="space-y-2">
            {project.dimensions.map((dim) => (
              <li key={dim.id} className={`rounded-md border px-3 py-2 ${project.focusDim === dim.id ? "border-primary" : "border-line"}`}>
                <button type="button" className="w-full text-left" onClick={() => focus(project.id, dim.id)}>
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{dim.name}</span>
                    <Pill tone={dim.needed ? statusTone(dim.status) : "line"}>{dim.needed ? statusText(dim.status) : "Not needed"}</Pill>
                  </span>
                  <span className="mt-1 block tabular text-sm">{dim.value} mm · {dim.tolerance}</span>
                  <span className="block text-sm text-muted">{dim.toleranceSource}</span>
                  {dim.reviewNote && <span className="mt-1 block text-sm text-danger">{dim.reviewNote}</span>}
                  {dim.enteredBy && <span className="block text-sm text-wing">Entered by {dim.enteredBy}</span>}
                </button>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button tone="quiet" disabled={!dim.needed || dim.status === "confirmed"} onClick={() => confirmDim(project.id, dim.id)}>Confirm</Button>
                  <label className="text-sm text-muted">Edit
                    <input
                      className="ml-2 min-h-11 w-24 rounded-md border border-line bg-bg-deep px-2 text-fg"
                      defaultValue={dim.value}
                      key={`${dim.id}-${dim.value}`}
                      inputMode="decimal"
                      onBlur={(event) => {
                        const value = Number(event.target.value);
                        if (Number.isFinite(value)) editDim(project.id, dim.id, value);
                      }}
                    />
                  </label>
                  <Button tone="line" onClick={() => dismissDim(project.id, dim.id)}>Not needed</Button>
                </div>
              </li>
            ))}
          </ul>
          {adding ? (
            <form
              className="mt-3 grid gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                addDim(project.id, draft.name || "Dimension", Number(draft.value) || 0, draft.tolerance);
                setAdding(false);
              }}
            >
              <input className={inputClass} placeholder="Name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              <input className={inputClass} placeholder="Value mm" value={draft.value} onChange={(e) => setDraft({ ...draft, value: e.target.value })} />
              <input className={inputClass} placeholder="Tolerance" value={draft.tolerance} onChange={(e) => setDraft({ ...draft, tolerance: e.target.value })} />
              <Button type="submit">Add dimension</Button>
            </form>
          ) : (
            <button type="button" className="mt-3 min-h-11 text-sm text-primary" onClick={() => setAdding(true)}>Add a dimension by hand</button>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              disabled={locked || project.building}
              onClick={() => {
                build(project.id);
                toast("Wingman is building the model");
              }}
            >
              {project.building ? "Building the model…" : "Build model"}
            </Button>
            {project.modelReady && <Button tone="line" onClick={() => setStep(project.id, "model")}>Open model</Button>}
          </div>
          {locked && <p className="mt-2 text-sm text-muted">Build model stays locked until every needed dimension is confirmed.</p>}
          {project.materialCallout && <p className="mt-2 text-sm text-muted">Material callout: {project.materialCallout}. The print material is chosen on Print.</p>}
        </div>
        <div className="rounded-md border border-line bg-surface p-3">
          <Field label="Visibility">
            <select
              className={inputClass}
              value={project.visibility}
              onChange={(event) => setVisibility(project.id, event.target.value as Visibility)}
            >
              <option value="only-me">Only me</option>
              <option value="community">My community</option>
              <option value="idea-forge" disabled={controlled(project)}>Everyone in Idea Forge</option>
            </select>
          </Field>
          <p className="mt-2 text-sm text-muted">{visibilityLabel(project.visibility)}. Shared with {project.sharedWith.length}.</p>
          <ul className="mt-2 space-y-1 text-sm">
            {project.sharedWith.map((name) => (
              <li key={name} className="flex items-center justify-between">
                {name}
                <button type="button" className="min-h-11 text-muted" onClick={() => removeShare(project.id, name)}>Remove</button>
              </li>
            ))}
          </ul>
          <form
            className="mt-2 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!shareName.trim()) return;
              addShare(project.id, shareName.trim());
              setShareName("");
            }}
          >
            <input className={inputClass} placeholder="Name" value={shareName} onChange={(e) => setShareName(e.target.value)} aria-label="Share with" />
            <Button type="submit" tone="line">Share</Button>
          </form>
          <p className="mt-2 text-xs text-muted">Updated {formatStamp(project.updatedAt)}</p>
        </div>
      </div>
    </div>
  );
}

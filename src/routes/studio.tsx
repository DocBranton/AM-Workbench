import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { CATEGORIES } from "@/lib/cad/catalog";
import { holdFile } from "@/lib/cad/read";
import { readFileMeta } from "@/lib/cad/sniff";
import { useCad } from "@/lib/cad/store";
import type { SourceKind, Visibility } from "@/lib/cad/types";
import { AppShell } from "@/components/shell/AppShell";
import { Button, Field, inputClass } from "@/components/ui";

export const Route = createFileRoute("/studio")({ component: StudioPage });

function StudioPage() {
  const create = useCad((s) => s.createProject);
  const navigate = useNavigate();
  const [name, setName] = useState("Field bracket");
  const [description, setDescription] = useState("Design a rugged equipment mount for a communications module. Aluminum, 3 mm thick.");
  const [kind, setKind] = useState<SourceKind>("text");
  const [category, setCategory] = useState("Maintenance");
  const [visibility, setVisibility] = useState<Visibility>("only-me");
  const [file, setFile] = useState<File | null>(null);

  async function make(autoRead: boolean) {
    if (!name.trim()) return;
    let distribution = "UNCLASSIFIED";
    let detail = "No marking yet.";
    let fileName: string | null = null;
    let fileSize: string | null = null;
    let sheetCount = 1;
    if (file) {
      const meta = await readFileMeta(file);
      if (meta.marking.level === "stop") {
        toast.error("This workstation will not ingest a SECRET marking.");
        return;
      }
      if (meta.marking.level === "cui") {
        distribution = "CUI";
        detail = "CUI detected on upload.";
      } else if (meta.marking.level === "dist") {
        distribution = "DIST D";
        detail = "Distribution statement D detected on upload.";
      } else if (meta.marking.label) {
        detail = `${meta.marking.label} detected on upload.`;
      }
      fileName = file.name;
      fileSize = meta.sizeLabel;
      sheetCount = meta.pages;
    }
    const mesh = kind === "mesh";
    const id = create({
      name: name.trim(),
      description,
      summary: description.slice(0, 140),
      sourceKind: kind,
      sourceLabel: labelFor(kind),
      category,
      visibility: distribution === "CUI" || distribution === "DIST D" ? "community" : visibility,
      distribution,
      distributionDetail: detail,
      fileName,
      fileSize,
      sheetCount,
      autoRead,
      modelReady: mesh,
      step: mesh ? "model" : "source",
      fileFormat: mesh ? "STL" : null,
      hero: "/gallery/bracket.jpg",
    });
    if (file) holdFile(id, file);
    await navigate({ to: "/project/$id", params: { id } });
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-5 p-3 md:p-6">
        <div>
          <p className="font-display tracking-widest text-primary uppercase">Design studio</p>
          <h1 className="font-display text-4xl">Start from a sentence or a file.</h1>
        </div>
        <Field label="Project name">
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Description">
          <textarea className={`${inputClass} min-h-28 py-2`} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <fieldset className="space-y-2">
          <legend className="font-display text-xs tracking-widest text-muted uppercase">Source</legend>
          {(
            [
              ["text", "Description"],
              ["drawing", "2D drawing"],
              ["sketch", "Sketch"],
              ["photo", "Photo"],
              ["mesh", "Existing part (3MF, STEP, IGES, STL, OBJ)"],
            ] as const
          ).map(([id, label]) => (
            <label key={id} className="flex min-h-11 items-center gap-2">
              <input type="radio" name="kind" checked={kind === id} onChange={() => setKind(id)} />
              {label}
            </label>
          ))}
        </fieldset>
        {kind !== "text" && (
          <Field label={kind === "mesh" ? "Part file, plus optional drawing or notes" : "File"}>
            <input
              className={inputClass}
              type="file"
              accept={kind === "mesh" ? ".3mf,.step,.stp,.iges,.igs,.stl,.obj,.gcode,.pdf,.png,.jpg" : ".pdf,.png,.jpg,.jpeg,.webp,image/*"}
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </Field>
        )}
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Category">
            <select className={inputClass} value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((item) => <option key={item}>{item}</option>)}
            </select>
          </Field>
          <Field label="Visibility">
            <select className={inputClass} value={visibility} onChange={(e) => setVisibility(e.target.value as Visibility)}>
              <option value="only-me">Only me</option>
              <option value="community">My community</option>
              <option value="idea-forge">Everyone in Idea Forge</option>
            </select>
          </Field>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => void make(kind === "text")}>{kind === "text" ? "Generate with Wingman" : "Create project"}</Button>
          <Button tone="line" onClick={() => void make(false)}>Save without reading</Button>
        </div>
        <p className="text-sm text-muted">A photo will ask for one known measurement on the next screen. Existing parts open as a model you can slice. Controlled markings cap who can see the project.</p>
      </div>
    </AppShell>
  );
}

function labelFor(kind: SourceKind) {
  if (kind === "drawing") return "from drawing";
  if (kind === "sketch") return "from sketch";
  if (kind === "photo") return "from photo";
  if (kind === "mesh") return "uploaded STEP";
  return "from a description";
}

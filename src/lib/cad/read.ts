import { heuristicDims, photoDims, uid } from "./catalog";
import { readFileMeta, shrinkImage } from "./sniff";
import { useCad } from "./store";
import type { Dimension } from "./types";
import { readSource } from "@/lib/wingman";

const held = new Map<string, File>();

export function holdFile(id: string, file: File | null) {
  if (file) held.set(id, file);
  else held.delete(id);
}

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

export async function runRead(id: string) {
  const start = useCad.getState().projects.find((p) => p.id === id);
  if (!start || start.readState === "reading") return;
  const scripted = start.scripted && (start.dimensions.length > 0 || start.sourceKind === "photo");
  const stages = scripted
    ? [
        "Reading the title block",
        "Checking the distribution marking",
        "Extracting dimensions and tolerances",
        "Comparing the second reader",
        "Filing review flags",
      ]
    : ["Reading the source", "Pulling dimensions", "Marking low-confidence values"];
  useCad.getState().beginRead(id, stages[0]);
  for (const stage of stages) {
    await wait(scripted ? 750 : 400);
    useCad.getState().setReadNote(id, stage);
  }
  const project = useCad.getState().projects.find((p) => p.id === id);
  if (!project) return;
  if (project.scripted && project.sourceKind === "photo") {
    const known = project.knownMeasurement ?? 80;
    useCad.getState().finishRead(id, {
      dimensions: photoDims(known, useCad.getState().operator.name),
      assumptions: [
        { id: "scale", text: `Scale set from your ${known} mm measurement. Other values are guesses.` },
      ],
    });
    return;
  }
  if (project.scripted && project.dimensions.length) {
    useCad.getState().finishRead(id);
    return;
  }
  const file = held.get(id) ?? null;
  try {
    let image: string | undefined;
    let text: string | undefined;
    if (file?.type.startsWith("image/")) image = await shrinkImage(file);
    else if (file) {
      const meta = await readFileMeta(file);
      text = meta.text.slice(0, 5000);
    }
    const result = await readSource({
      data: { image, text, note: project.description },
    });
    if (!result.ok) {
      useCad.getState().finishRead(id, {
        dimensions: heuristicDims(project.description || project.name),
        assumptions: [{ id: "off", text: result.error }],
      });
      return;
    }
    const dimensions: Dimension[] = result.dimensions.map((d) => ({
      id: uid(d.name.toLowerCase().replace(/\s+/g, "-")),
      name: d.name,
      value: d.value,
      unit: "mm",
      tolerance: d.tolerance,
      toleranceSource: d.confidence === "high" ? "Read from the source" : "Low confidence — confirm against the sheet",
      status: d.confidence === "high" ? "to-confirm" : "review",
      needed: true,
      enteredBy: null,
      sheet: 1,
      box: { x: 80, y: 90, w: 240, h: 32 },
      reviewNote: d.note || (d.confidence === "low" ? "Low confidence from a single read." : null),
    }));
    const distribution =
      /cui/i.test(result.distribution) ? "CUI" : /unclass/i.test(result.distribution) ? "UNCLASSIFIED" : project.distribution;
    useCad.getState().finishRead(id, {
      dimensions,
      materialCallout: result.material || project.materialCallout,
      distribution,
      distributionDetail: result.distribution || project.distributionDetail,
      assumptions: [{ id: "one", text: "One reader returned these values. Confirm each one. A second model was not run on this upload." }],
    });
  } catch {
    useCad.getState().finishRead(id, {
      dimensions: heuristicDims(project.description || project.name),
      assumptions: [{ id: "off", text: "Wingman could not reach the model. These are workstation guesses." }],
    });
  }
}

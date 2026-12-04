import type {
  Dimension,
  Flag,
  OrientationId,
  Params,
  PrintMaterialId,
  PrinterId,
  Project,
  QualityId,
  ShapeId,
} from "./types";

export const CATEGORIES = [
  "Training",
  "EOD",
  "Electronics",
  "Range Safety",
  "Maintenance",
  "Storage",
  "Test & Measurement",
  "Field Support",
] as const;

export const PRINTERS: {
  id: PrinterId;
  name: string;
  bed: [number, number, number];
}[] = [
  { id: "prusa-mk3s", name: "Prusa i3 MK3S+", bed: [250, 210, 210] },
  { id: "prusa-xl", name: "Prusa XL", bed: [360, 360, 360] },
  { id: "bambu-x1c", name: "Bambu Lab X1C", bed: [256, 256, 256] },
  { id: "ultimaker-s5", name: "Ultimaker S5", bed: [330, 240, 300] },
];

export const MATERIALS: {
  id: PrintMaterialId;
  name: string;
  nozzle: number;
  bed: number;
  density: number;
  color: string;
}[] = [
  { id: "petg", name: "PETG", nozzle: 240, bed: 80, density: 1.27, color: "#2a2e33" },
  { id: "pla", name: "PLA", nozzle: 210, bed: 60, density: 1.24, color: "#d7dde3" },
  { id: "abs", name: "ABS", nozzle: 245, bed: 100, density: 1.04, color: "#1c1e22" },
  { id: "asa", name: "ASA", nozzle: 250, bed: 100, density: 1.07, color: "#8d9398" },
  { id: "nylon", name: "Nylon", nozzle: 255, bed: 70, density: 1.14, color: "#cbb98a" },
];

export const QUALITY: Record<QualityId, { label: string; layer: number; blurb: string }> = {
  detail: { label: "Detail", layer: 0.12, blurb: "0.12 mm layers" },
  standard: { label: "Standard", layer: 0.2, blurb: "0.20 mm layers" },
  draft: { label: "Draft", layer: 0.28, blurb: "0.28 mm layers" },
};

export const ORIENTATIONS: {
  id: OrientationId;
  label: string;
  tradeoff: string;
  recommended?: boolean;
}[] = [
  {
    id: "flange-down",
    label: "Flange down",
    tradeoff: "Bolt holes need no support. The saddle bridges cleanly. Strongest flange.",
    recommended: true,
  },
  {
    id: "saddle-down",
    label: "Saddle down",
    tradeoff: "Cleaner saddle face. Holes fill with support and the flange is the weak plane.",
  },
  {
    id: "side",
    label: "On its side",
    tradeoff: "Taller job, more layers, layer lines across the flange. Use only if the bed is short.",
  },
];

export function uid(prefix = "id") {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

export function initials(name: string) {
  const parts = name.replace(/\./g, "").split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatStamp(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${dd} ${months[d.getUTCMonth()]} · ${hh}${mm}Z`;
}

export function formatDuration(sec: number) {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.round((s % 3600) / 60);
  if (h <= 0) return `${m} min`;
  return `${h} h ${String(m).padStart(2, "0")} min`;
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function paramsOf(p: Project): Params {
  const get = (name: string, fallback: number) =>
    p.dimensions.find((d) => d.name === name)?.value ?? fallback;
  return {
    length: clamp(get("Length", 100), 8, 400),
    width: clamp(get("Width", 40), 6, 300),
    height: clamp(get("Height", 25), 4, 300),
    hole: clamp(get("Hole diameter", 6), 1, 40),
    spacing: clamp(get("Hole spacing", 50), 4, 360),
    thickness: clamp(get("Thickness", 3), 0.8, 40),
  };
}

function clamp(n: number, a: number, b: number) {
  if (!Number.isFinite(n)) return a;
  return Math.min(b, Math.max(a, n));
}

export function openDims(p: Project) {
  return p.dimensions.filter((d) => d.needed && d.status !== "confirmed");
}

export function statusLabel(p: Project) {
  if (p.building) return "Wingman is building the model";
  if (p.readState === "reading") return "Wingman is reading the source";
  if (!p.modelReady) {
    if (p.readState !== "done") {
      if (p.sourceKind === "photo" && !p.knownMeasurement) return "Need one known measurement";
      return "Waiting on a source";
    }
    const n = openDims(p).length;
    if (n) return `Confirm ${n} dimension${n === 1 ? "" : "s"}`;
    return "Ready to build";
  }
  if (p.printReady) return "G-code ready";
  if (p.step === "plan" || p.step === "print") return p.orientation ? "Plan in progress" : "Pick an orientation";
  return "Model ready";
}

export function sourcePhrase(p: Project) {
  return p.sourceLabel;
}

export function visibilityLabel(v: Project["visibility"]) {
  if (v === "only-me") return "Only me";
  if (v === "community") return "My community";
  return "Everyone in Idea Forge";
}

export function markingOf(text: string): { level: "none" | "unclass" | "cui" | "dist" | "stop"; label: string } {
  const u = text.toUpperCase();
  if (/\bTOP SECRET\b/.test(u) || (/\bSECRET\b/.test(u) && !u.includes("UNCLASS"))) {
    return { level: "stop", label: "SECRET marking" };
  }
  if (/\bCUI\b/.test(u) || u.includes("CONTROLLED UNCLASSIFIED")) {
    return { level: "cui", label: "CUI" };
  }
  if (u.includes("DISTRIBUTION STATEMENT D") || u.includes("DIST STATEMENT D")) {
    return { level: "dist", label: "DIST D" };
  }
  if (u.includes("UNCLASSIFIED") || u.includes("UNCLASS")) {
    return { level: "unclass", label: "UNCLASSIFIED" };
  }
  return { level: "none", label: "" };
}

export function controlled(p: Project) {
  return p.distribution === "CUI" || p.distribution === "DIST D";
}

export function maxVisibility(p: Project): Project["visibility"] {
  return controlled(p) ? "community" : "idea-forge";
}

const CORE = ["Length", "Width", "Height", "Hole diameter", "Hole spacing", "Thickness"] as const;

export function coreDimensions(values: number[], enteredBy: string | null, status: Dimension["status"]): Dimension[] {
  const tolerances = ["±0.2", "±0.2", "±0.2", "±0.1", "±0.2", "±0.1"];
  return CORE.map((name, i) => ({
    id: name.toLowerCase().replace(/\s+/g, "-"),
    name,
    value: values[i] ?? 10,
    unit: "mm" as const,
    tolerance: tolerances[i],
    toleranceSource: status === "guessed" ? "Wingman guess — not on the source" : "Printed on the source",
    status,
    needed: true,
    enteredBy: status === "guessed" ? null : enteredBy,
    sheet: 1,
    box: { x: 80, y: 80 + i * 36, w: 280, h: 32 },
    reviewNote: null,
  }));
}

export function photoDims(known: number, operator: string): Dimension[] {
  const length = round1(known);
  const dims = coreDimensions(
    [
      length,
      round1(known * 0.42),
      round1(known * 0.55),
      round1(Math.max(3, known * 0.08)),
      round1(known * 0.62),
      round1(Math.max(2.4, known * 0.06)),
    ],
    null,
    "guessed",
  );
  const lengthDim = dims[0];
  lengthDim.status = "confirmed";
  lengthDim.enteredBy = operator;
  lengthDim.toleranceSource = "Known edge you measured";
  lengthDim.tolerance = "scale";
  return dims;
}

function round1(n: number) {
  return Math.round(n * 10) / 10;
}

export function modelFlags(p: Project): Flag[] {
  const flags: Flag[] = [];
  if (!p.modelReady) {
    flags.push({
      id: "lock",
      severity: "block",
      text: "The solid stays locked until every needed dimension is confirmed.",
    });
  }
  const hole = p.dimensions.find((d) => d.name === "Hole diameter");
  if (hole && /H7/i.test(hole.tolerance + (hole.reviewNote ?? ""))) {
    flags.push({
      id: "h7",
      severity: "warn",
      text: "The bore is called out H7. A polymer print cannot hold that fit. Plan a ream, or finish the hole after the print.",
    });
  }
  if (/6061|steel|titanium|al 6/i.test(p.materialCallout)) {
    const mat = MATERIALS.find((m) => m.id === p.printMaterial);
    flags.push({
      id: "mat",
      severity: "info",
      text: `Drawing calls ${p.materialCallout}. This job prints ${mat?.name ?? p.printMaterial} as a fit check, not a metal part.`,
    });
  }
  if (paramsOf(p).thickness < 1.2) {
    flags.push({
      id: "thin",
      severity: "block",
      text: "Thickness is under 1.2 mm. It will not survive the bed.",
    });
  }
  if (p.shape === "bracket") {
    flags.push({
      id: "fillet",
      severity: "info",
      text: "The saddle-root fillet is an assumption. It is not a drawing callout.",
    });
  }
  return flags;
}

export function ledgerAnswer(q: string): string | null {
  const s = q.toLowerCase();
  if (/(filament|spool|on hand|how much|petg|pla|asa|nylon stock)/.test(s)) {
    return "Print ledger · Shop 2\nPETG black 820 g · PETG orange 240 g · PLA black 1,400 g in the training cell · ASA gray 610 g.\nOn the hosted Databricks app this ledger is a Genie space. This workstation reads the same figures from the shop snapshot, not a hand-written query in the page.";
  }
  if (/(fail|failure|scrap|adhesion)/.test(s)) {
    return "Print ledger · last 30 days\n14 jobs, 11 finished. Two stopped for first-layer adhesion on bare PEI. One stopped for a missed dimension. Adhesion, not the model, is the usual stop.";
  }
  if (/(history|last print|recent job|what did we print)/.test(s)) {
    return "Print ledger\nLast finished job: antenna insulator, PETG, Prusa i3 MK3S+, 2 h 14 min, 38 g. Before that: drip-tray clip, draft quality, 41 min.";
  }
  return null;
}

export function offlineWingman(q: string, project?: Project): string {
  const s = q.toLowerCase();
  if (/(orient|flange|which way|bed|support)/.test(s)) {
    return "Print the flange down. The bolt holes need no support, and the saddle can bridge. I will not turn the part until you accept that orientation on the Plan tab.";
  }
  if (/(h7|ream|bore|tolerance)/.test(s)) {
    return "An H7 bore is a machine fit. The printer will leave the hole small and rough. Confirm the diameter, then plan a ream. I flagged it so it cannot hide in the model.";
  }
  if (project && /(material|6061|petg|what plastic)/.test(s)) {
    return `${project.name} calls ${project.materialCallout}. Pick the print material on the Print tab. I will not swap it for you.`;
  }
  if (/(confirm|guess)/.test(s)) {
    return "Anything I did not read off the sheet stays marked as a guess or a review. The build stays locked until you confirm each needed dimension or mark it not needed.";
  }
  return "I can read a sheet, hold a guess until you confirm it, and recommend an orientation with the reason. Ask about filament on hand or last month's failures for the shop ledger. I will not change the model on my own.";
}

export function heuristicDims(description: string): Dimension[] {
  const found = [...description.matchAll(/(\d+(?:\.\d+)?)\s*mm/gi)].map((m) => Number(m[1]));
  const thickness = found[0] ?? 3;
  const length = found[1] ?? 100;
  const width = found[2] ?? 40;
  const height = found[3] ?? 25;
  const hole = found[4] ?? 6;
  const spacing = found[5] ?? Math.min(length * 0.5, length - 20);
  return coreDimensions([length, width, height, hole, spacing, thickness], null, "guessed").map((d) => ({
    ...d,
    toleranceSource: "Wingman guess from your description — not read off a sheet",
    reviewNote: d.name === "Hole spacing" ? "Low confidence. Confirm against the part." : null,
    status: d.name === "Hole spacing" ? "review" : "guessed",
  }));
}

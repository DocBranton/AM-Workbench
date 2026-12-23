export const processes = [
  "Additive manufacturing", "Subtractive manufacturing", "Forming and fabrication",
  "Welding and joining", "Composite manufacturing", "Repair and surface engineering",
  "Heat treatment", "Electronics manufacturing", "Inspection and metrology",
] as const;
export type Process = typeof processes[number];
export type EvidenceState = "Unreviewed" | "Documentation recorded" | "Verified";
export type Location = {
  id: string; name: string; description: string;
  workforce: { trained: number; qualified: number; instructors: number };
};
export type Equipment = {
  id: string; locationId: string; process: Process; description: string;
  quantity: number; unitCostUsd: number | null; evidence: EvidenceState;
};
export type PrinterCandidate = {
  model: string; envelope: string; price: string; source: string;
};
export type MaterialFamily = { name: string; use: string; process: Process; };
export type Scope = { location: string; process: Process | "All"; cost: "All" | "Under $50K" | "$50K and above" | "Unknown"; query: string };
export const defaultScope: Scope = { location: "All", process: "All", cost: "All", query: "" };

// Fictional facilities and counts for demonstrations only. No mapping to operational sites.
export const demoLocations: Location[] = [
  { id: "sample-a", name: "Sample Innovation Lab", description: "General prototyping and training", workforce: { trained: 12, qualified: 5, instructors: 2 } },
  { id: "sample-b", name: "Sample Fabrication Shop", description: "General-purpose fabrication and inspection", workforce: { trained: 18, qualified: 8, instructors: 3 } },
  { id: "sample-c", name: "Sample Training Center", description: "Training, demonstrations and material studies", workforce: { trained: 9, qualified: 3, instructors: 1 } },
];
export const demoEquipment: Equipment[] = [
  { id: "a1", locationId: "sample-a", process: "Additive manufacturing", description: "Desktop polymer printer", quantity: 6, unitCostUsd: 3000, evidence: "Unreviewed" },
  { id: "a2", locationId: "sample-a", process: "Inspection and metrology", description: "Dimensional inspection equipment", quantity: 2, unitCostUsd: 8000, evidence: "Unreviewed" },
  { id: "b1", locationId: "sample-b", process: "Subtractive manufacturing", description: "General shop machining equipment", quantity: 3, unitCostUsd: 42000, evidence: "Unreviewed" },
  { id: "b2", locationId: "sample-b", process: "Forming and fabrication", description: "Shop fabrication equipment", quantity: 2, unitCostUsd: 26000, evidence: "Unreviewed" },
  { id: "b3", locationId: "sample-b", process: "Additive manufacturing", description: "Industrial polymer printer", quantity: 1, unitCostUsd: 50000, evidence: "Unreviewed" },
  { id: "c1", locationId: "sample-c", process: "Additive manufacturing", description: "Training printers", quantity: 9, unitCostUsd: 1500, evidence: "Unreviewed" },
  { id: "c2", locationId: "sample-c", process: "Inspection and metrology", description: "Training inspection equipment", quantity: 2, unitCostUsd: null, evidence: "Unreviewed" },
];
// Publicly listed general manufacturing equipment candidates, not a qualified or approved list.
export const printerCandidates: PrinterCandidate[] = [
  { model: "Prusa CORE One L Critical Infrastructure Edition", envelope: "300 × 300 × 330 mm", price: "From $2,890", source: "https://www.printedsolid.com/products/original-prusa-core-one-l-critical-infrastructure-edition" },
  { model: "Prusa XL Critical Infrastructure Edition", envelope: "360 × 360 × 360 mm", price: "From $4,540", source: "https://www.printedsolid.com/pages/critical-infrastructure" },
  { model: "LulzBot TAZ 8", envelope: "295 × 295 × 285 mm", price: "Approx. $5,995", source: "https://buy.lulzbot.com/products/lulzbot-3d-printer-taz-8" },
  { model: "UltiMaker S6 Secure", envelope: "330 × 240 × 300 mm", price: "Request secure SKU quote", source: "https://ultimaker.com/3d-printers/s-series/ultimaker-secure/" },
  { model: "Fusion3 EDGE Secured Edition", envelope: "368 × 368 × 343 mm", price: "Request secure SKU quote", source: "https://www.fusion3design.com/" },
  { model: "Markforged Mark Two", envelope: "320 × 132 × 154 mm", price: "Request equipment and software quote", source: "https://shop.phillipscorp.com/products/markforged-mark-two-gen-2" },
];
export const materialFamilies: MaterialFamily[] = [
  { name: "PLA", use: "Display models and educational samples", process: "Additive manufacturing" },
  { name: "PETG", use: "General non-flight prototypes", process: "Additive manufacturing" },
  { name: "ABS / ASA", use: "General material evaluation", process: "Additive manufacturing" },
  { name: "PA / Nylon", use: "General material evaluation", process: "Additive manufacturing" },
  { name: "TPU", use: "Flexible material samples", process: "Additive manufacturing" },
  { name: "Polycarbonate", use: "General material evaluation", process: "Additive manufacturing" },
  { name: "Fiber-reinforced polymers", use: "Composite material samples", process: "Composite manufacturing" },
  { name: "Metals", use: "General shop material inventory", process: "Subtractive manufacturing" },
];
export function costBand(cost: number | null): Scope["cost"] {
  return cost === null ? "Unknown" : cost < 50000 ? "Under $50K" : "$50K and above";
}
export function filterEquipment(equipment: Equipment[], scope: Scope) {
  const query = scope.query.trim().toLowerCase();
  return equipment.filter((e) =>
    (scope.location === "All" || e.locationId === scope.location) &&
    (scope.process === "All" || e.process === scope.process) &&
    (scope.cost === "All" || costBand(e.unitCostUsd) === scope.cost) &&
    (e.description + " " + e.process).toLowerCase().includes(query));
}
export function summarizeEquipment(equipment: Equipment[]) {
  const sum = (items: Equipment[]) => items.reduce((total, e) => total + e.quantity, 0);
  return {
    units: sum(equipment),
    under50k: sum(equipment.filter((e) => costBand(e.unitCostUsd) === "Under $50K")),
    unknown: sum(equipment.filter((e) => costBand(e.unitCostUsd) === "Unknown")),
    processes: processes.map((p) => ({ process: p, units: sum(equipment.filter((e) => e.process === p)) })),
  };
}
export function summarizeWorkforce(locations: Location[], location: string) {
  return locations.filter((l) => location === "All" || l.id === location).reduce(
    (a, l) => ({ trained: a.trained + l.workforce.trained, qualified: a.qualified + l.workforce.qualified, instructors: a.instructors + l.workforce.instructors }),
    { trained: 0, qualified: 0, instructors: 0 });
}

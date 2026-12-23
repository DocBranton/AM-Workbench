export const EXPERIMENT_ID = "vtol-xperimental";
export const LIBRARY_ID = "component-library";
export const EXPERIMENT_NAME = "VTOL Xperimental Aircraft";

export const categories = ["Mechanical", "Electrical", "Optical", "Communications", "Power", "Actuation", "Fasteners", "Materials", "Custom AM", "Other"] as const;
export type Category = (typeof categories)[number];
export type Sourcing = "Buy" | "Make" | "Undecided";
export type ComponentRecord = {
  id: string;
  name: string;
  category: Category;
  sourcing: Sourcing;
  manufacturer: string;
  partNumber: string;
  evidence: string;
  status: "Draft" | "Reviewed";
  project: string;
};
export const initialRecords: ComponentRecord[] = [
  { id: "display-base", name: "Exhibition display base", category: "Custom AM", sourcing: "Make", manufacturer: "", partNumber: "", evidence: "Display-only concept; no production geometry.", status: "Draft", project: EXPERIMENT_ID },
  { id: "display-label", name: "Display identification plate", category: "Custom AM", sourcing: "Make", manufacturer: "", partNumber: "", evidence: "", status: "Draft", project: EXPERIMENT_ID },
  { id: "display-fastener", name: "Exhibit stand hardware", category: "Fasteners", sourcing: "Buy", manufacturer: "", partNumber: "", evidence: "Unselected; display fixture only.", status: "Draft", project: EXPERIMENT_ID },
];
export function filterRecords(records: ComponentRecord[], query: string, sourcing: Sourcing | "All", project?: string) {
  const q = query.trim().toLowerCase();
  return records.filter((r) => (!project || r.project === project) &&
    (sourcing === "All" || r.sourcing === sourcing) &&
    [r.name, r.category, r.manufacturer, r.partNumber, r.evidence].some((v) => v.toLowerCase().includes(q)));
}
export function summarizeRecords(records: ComponentRecord[]) {
  return { total: records.length, buy: records.filter((r) => r.sourcing === "Buy").length,
    make: records.filter((r) => r.sourcing === "Make").length,
    undecided: records.filter((r) => r.sourcing === "Undecided").length,
    reviewed: records.filter((r) => r.status === "Reviewed").length };
}
export function exportRegister(records: ComponentRecord[]) {
  return JSON.stringify({ schemaVersion: 1, records }, null, 2);
}

export const pathways = ["Direct collaboration", "RSO-facilitated"] as const;
export const requestKinds = [
  "Training display fixture", "Shop organization aid", "Material test coupons", "Educational inspection sample",
] as const;
export const gaps = ["Equipment unavailable", "Material unavailable", "Training support", "Process documentation"] as const;
export const demoSites = ["Sample Innovation Lab", "Sample Fabrication Shop", "Sample Training Center"] as const;
export const states = ["New", "Assessing", "Routed", "Accepted", "Completed", "Redirected", "Withdrawn"] as const;

export type Pathway = typeof pathways[number];
export type RequestKind = typeof requestKinds[number];
export type Gap = typeof gaps[number];
export type Site = typeof demoSites[number];
export type Status = typeof states[number];
export type Draft = {
  kind: RequestKind;
  gap: Gap;
  origin: Site;
  pathway: Pathway;
  destination: Site | null;
};
export type Request = Draft & {
  id: string;
  status: Status;
  history: { status: Status; at: string; actor: string; destination: Site | null }[];
};
export const blankDraft: Draft = {
  kind: "Training display fixture", gap: "Equipment unavailable",
  origin: "Sample Innovation Lab", pathway: "RSO-facilitated", destination: null,
};

export function createRequest(draft: Draft, id: string, at: string): Request {
  if (draft.pathway === "Direct collaboration" && (!draft.destination || draft.destination === draft.origin)) {
    throw new Error("Select a different sample organization for direct collaboration.");
  }
  if (draft.pathway === "RSO-facilitated" && draft.destination !== null) {
    throw new Error("RSO-facilitated requests begin unassigned.");
  }
  const status: Status = draft.pathway === "Direct collaboration" ? "Routed" : "New";
  return { ...draft, id, status, history: [{ status, at, actor: "Requesting Airman (demo)", destination: draft.destination }] };
}
export function transitions(request: Request): Status[] {
  switch (request.status) {
    case "New": return ["Assessing", "Withdrawn"];
    case "Assessing": return ["Routed", "Withdrawn"];
    case "Routed": return ["Accepted", "Redirected", "Withdrawn"];
    case "Accepted": return ["Completed", "Redirected", "Withdrawn"];
    case "Redirected": return request.pathway === "RSO-facilitated" ? ["Assessing", "Withdrawn"] : ["Routed", "Withdrawn"];
    default: return [];
  }
}
export function advance(request: Request, status: Status, at: string, destination: Site | null = null): Request {
  if (!transitions(request).includes(status)) throw new Error("Invalid request transition.");
  if (status === "Routed" && (!destination || destination === request.origin)) throw new Error("Choose a different sample receiving organization.");
  if (status === "Accepted" && !request.destination) throw new Error("A receiving organization is required.");
  const nextDestination = status === "Routed" ? destination : status === "Redirected" || status === "Assessing" ? null : request.destination;
  const actor = status === "Assessing" || (status === "Routed" && request.pathway === "RSO-facilitated")
    ? "RSO facilitator (demo)"
    : status === "Withdrawn" || status === "Routed" ? "Requesting Airman (demo)" : "Receiving organization (demo)";
  return { ...request, status, destination: nextDestination, history: [...request.history, { status, at, actor, destination: nextDestination }] };
}
const t = "2026-12-01T12:00:00.000Z";
const first = createRequest(blankDraft, "DEMO-001", t);
const second = advance(createRequest({...blankDraft, kind: "Shop organization aid", gap: "Process documentation", origin: "Sample Fabrication Shop" }, "DEMO-002", t), "Assessing", t);
const third = createRequest({...blankDraft, kind: "Material test coupons", gap: "Material unavailable", origin: "Sample Training Center", pathway: "Direct collaboration", destination: "Sample Innovation Lab"}, "DEMO-003", t);
export const demoRequests: Request[] = [first, second, third];
export function summarize(requests: Request[]) {
  return {
    total: requests.length,
    byStatus: states.map(status => ({ status, count: requests.filter(r => r.status === status).length })),
    byGap: gaps.map(gap => ({ gap, count: requests.filter(r => r.gap === gap).length })),
    byPathway: pathways.map(pathway => ({ pathway, count: requests.filter(r => r.pathway === pathway).length })),
  };
}

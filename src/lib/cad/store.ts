import { create } from "zustand";
import { persist } from "zustand/middleware";
import { maxVisibility, openDims, uid } from "./catalog";
import { seedNotices, seedProjects } from "./seed";
import type {
  ChatMessage,
  Dimension,
  Notice,
  Operator,
  OrientationId,
  PrintMaterialId,
  PrinterId,
  Project,
  QualityId,
  StepId,
  Visibility,
} from "./types";

type State = {
  operator: Operator;
  notices: Notice[];
  projects: Project[];
  messages: ChatMessage[];
  setOperator: (patch: Partial<Operator>) => void;
  markNotice: (id: string) => void;
  markAllNotices: () => void;
  touchLogon: () => void;
  pushMessage: (message: ChatMessage) => void;
  updateProject: (id: string, fn: (project: Project) => Project) => void;
  setStep: (id: string, step: StepId) => void;
  setVisibility: (id: string, visibility: Visibility) => void;
  addShare: (id: string, name: string) => void;
  removeShare: (id: string, name: string) => void;
  focus: (id: string, dimId: string | null) => void;
  confirmDim: (id: string, dimId: string) => void;
  dismissDim: (id: string, dimId: string) => void;
  editDim: (id: string, dimId: string, value: number) => void;
  addDim: (id: string, name: string, value: number, tolerance: string) => void;
  beginRead: (id: string, note: string) => void;
  setReadNote: (id: string, note: string) => void;
  finishRead: (id: string, patch?: Partial<Project>) => void;
  buildModel: (id: string) => void;
  setOrientation: (id: string, orientation: OrientationId) => void;
  setPartQty: (id: string, partId: string, qty: number) => void;
  togglePart: (id: string, partId: string) => void;
  addPart: (id: string) => void;
  addPlate: (id: string) => void;
  setClearance: (id: string, clearance: number) => void;
  setPrinter: (id: string, printerId: PrinterId) => void;
  setPrintMaterial: (id: string, printMaterial: PrintMaterialId) => void;
  setQuality: (id: string, quality: QualityId) => void;
  setStrength: (id: string, walls: number, infill: number) => void;
  setSupports: (id: string, supports: boolean) => void;
  setBrim: (id: string, brim: boolean) => void;
  setLayerOverride: (id: string, layer: number | null) => void;
  setSliceLayer: (id: string, layer: number) => void;
  markSliced: (id: string) => void;
  replaceSource: (id: string, patch: Partial<Project>) => void;
  setKnown: (id: string, value: number | null) => void;
  createProject: (input: Partial<Project> & { name: string }) => string;
  removeProject: (id: string) => void;
  shareToGallery: (id: string) => void;
  toggleLike: (id: string) => void;
  addComment: (id: string, text: string) => void;
  restoreSamples: () => void;
};

const operator: Operator = {
  name: "J. Duselis",
  rank: "TSgt",
  unit: "AFLCMC / RSO",
  branch: "Air Force",
  lastLogon: "2026-12-04T14:14:00.000Z",
};

function stamp(project: Project, patch: Partial<Project>): Project {
  return { ...project, ...patch, updatedAt: new Date().toISOString(), printReady: patch.printReady ?? false };
}

export const useCad = create<State>()(
  persist(
    (set, get) => ({
      operator,
      notices: seedNotices(),
      projects: seedProjects(),
      messages: [
        {
          id: "m0",
          role: "wingman",
          text: "I won't build a solid until you confirm every dimension. Guesses stay marked until you accept them.",
          source: "Wingman",
        },
      ],
      setOperator: (patch) => set((s) => ({ operator: { ...s.operator, ...patch } })),
      markNotice: (id) =>
        set((s) => ({ notices: s.notices.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
      markAllNotices: () => set((s) => ({ notices: s.notices.map((n) => ({ ...n, read: true })) })),
      touchLogon: () => set((s) => ({ operator: { ...s.operator, lastLogon: new Date().toISOString() } })),
      pushMessage: (message) =>
        set((s) => ({ messages: [...s.messages, message].slice(-30) })),
      updateProject: (id, fn) =>
        set((s) => ({ projects: s.projects.map((p) => (p.id === id ? fn(p) : p)) })),
      setStep: (id, step) => get().updateProject(id, (p) => ({ ...p, step })),
      setVisibility: (id, visibility) =>
        get().updateProject(id, (p) => {
          const cap = maxVisibility(p);
          const order: Visibility[] = ["only-me", "community", "idea-forge"];
          const next = order.indexOf(visibility) > order.indexOf(cap) ? cap : visibility;
          return { ...p, visibility: next };
        }),
      addShare: (id, name) =>
        get().updateProject(id, (p) =>
          p.sharedWith.includes(name) ? p : { ...p, sharedWith: [...p.sharedWith, name] },
        ),
      removeShare: (id, name) =>
        get().updateProject(id, (p) => ({ ...p, sharedWith: p.sharedWith.filter((n) => n !== name) })),
      focus: (id, dimId) => get().updateProject(id, (p) => ({ ...p, focusDim: dimId })),
      confirmDim: (id, dimId) =>
        get().updateProject(id, (p) => ({
          ...p,
          dimensions: p.dimensions.map((d) =>
            d.id === dimId
              ? {
                  ...d,
                  status: "confirmed",
                  enteredBy: d.status === "guessed" || d.status === "review" ? get().operator.name : d.enteredBy,
                }
              : d,
          ),
        })),
      dismissDim: (id, dimId) =>
        get().updateProject(id, (p) => ({
          ...p,
          dimensions: p.dimensions.map((d) => (d.id === dimId ? { ...d, needed: false } : d)),
        })),
      editDim: (id, dimId, value) =>
        get().updateProject(id, (p) => ({
          ...p,
          modelReady: p.modelReady,
          printReady: false,
          dimensions: p.dimensions.map((d) =>
            d.id === dimId
              ? {
                  ...d,
                  value,
                  status: "confirmed",
                  enteredBy: get().operator.name,
                  toleranceSource: d.toleranceSource.includes("Wingman")
                    ? `Entered by ${get().operator.name}`
                    : d.toleranceSource,
                }
              : d,
          ),
        })),
      addDim: (id, name, value, tolerance) =>
        get().updateProject(id, (p) => {
          const next: Dimension = {
            id: uid("dim"),
            name,
            value,
            unit: "mm",
            tolerance: tolerance || "±0.2",
            toleranceSource: `Entered by ${get().operator.name}`,
            status: "confirmed",
            needed: true,
            enteredBy: get().operator.name,
            sheet: 1,
            box: { x: 80, y: 80, w: 220, h: 32 },
            reviewNote: null,
          };
          return { ...p, dimensions: [...p.dimensions, next], focusDim: next.id };
        }),
      beginRead: (id, note) =>
        get().updateProject(id, (p) => ({ ...p, autoRead: false, readState: "reading", readNote: note })),
      setReadNote: (id, note) => get().updateProject(id, (p) => ({ ...p, readNote: note })),
      finishRead: (id, patch) =>
        get().updateProject(id, (p) => ({
          ...p,
          ...patch,
          readState: "done",
          readNote: "",
          autoRead: false,
          step: "source",
        })),
      buildModel: (id) => {
        const project = get().projects.find((p) => p.id === id);
        if (!project || openDims(project).length) return;
        get().updateProject(id, (p) => ({ ...p, building: true, readNote: "" }));
        window.setTimeout(() => {
          get().updateProject(id, (p) => ({
            ...p,
            building: false,
            modelReady: true,
            step: "model",
            updatedAt: new Date().toISOString(),
          }));
        }, 2200);
      },
      setOrientation: (id, orientation) =>
        get().updateProject(id, (p) => stamp(p, { orientation, supports: orientation !== "flange-down" })),
      setPartQty: (id, partId, qty) =>
        get().updateProject(id, (p) =>
          stamp(p, {
            parts: p.parts.map((part) => (part.id === partId ? { ...part, qty: Math.max(1, Math.min(24, qty)) } : part)),
          }),
        ),
      togglePart: (id, partId) =>
        get().updateProject(id, (p) =>
          stamp(p, { parts: p.parts.map((part) => (part.id === partId ? { ...part, included: !part.included } : part)) }),
        ),
      addPart: (id) =>
        get().updateProject(id, (p) =>
          stamp(p, {
            parts: [
              ...p.parts,
              { id: uid("part"), name: "Shop aid", qty: 1, included: true, scale: 0.55 },
            ],
          }),
        ),
      addPlate: (id) => get().updateProject(id, (p) => ({ ...p, platesWanted: p.platesWanted + 1 })),
      setClearance: (id, clearance) =>
        get().updateProject(id, (p) => stamp(p, { clearance: Math.max(0, Math.min(20, clearance)) })),
      setPrinter: (id, printerId) => get().updateProject(id, (p) => stamp(p, { printerId })),
      setPrintMaterial: (id, printMaterial) => get().updateProject(id, (p) => stamp(p, { printMaterial })),
      setQuality: (id, quality) => get().updateProject(id, (p) => stamp(p, { quality, layerOverride: null })),
      setStrength: (id, walls, infill) => get().updateProject(id, (p) => stamp(p, { walls, infill })),
      setSupports: (id, supports) => get().updateProject(id, (p) => stamp(p, { supports })),
      setBrim: (id, brim) => get().updateProject(id, (p) => stamp(p, { brim })),
      setLayerOverride: (id, layer) => get().updateProject(id, (p) => stamp(p, { layerOverride: layer })),
      setSliceLayer: (id, layer) => get().updateProject(id, (p) => ({ ...p, sliceLayer: layer })),
      markSliced: (id) =>
        get().updateProject(id, (p) => ({ ...p, printReady: true, step: "print", updatedAt: new Date().toISOString() })),
      replaceSource: (id, patch) =>
        get().updateProject(id, (p) => ({
          ...p,
          ...patch,
          readState: "idle",
          dimensions: [],
          modelReady: false,
          building: false,
          printReady: false,
          step: "source",
          focusDim: null,
          updatedAt: new Date().toISOString(),
        })),
      setKnown: (id, value) => get().updateProject(id, (p) => ({ ...p, knownMeasurement: value })),
      createProject: (input) => {
        const id = uid("job");
        const now = new Date().toISOString();
        const project: Project = {
          id,
          name: input.name,
          summary: input.summary ?? "New workstation project.",
          description: input.description ?? "",
          sourceKind: input.sourceKind ?? "text",
          sourceLabel: input.sourceLabel ?? "from a description",
          visibility: input.visibility ?? "only-me",
          sharedWith: [],
          category: input.category ?? "Maintenance",
          distribution: input.distribution ?? "UNCLASSIFIED",
          distributionDetail: input.distributionDetail ?? "No marking yet.",
          fileName: input.fileName ?? null,
          sheetCount: input.sheetCount ?? 1,
          fileSize: input.fileSize ?? null,
          materialCallout: input.materialCallout ?? "Not set",
          shape: input.shape ?? "bracket",
          dimensions: input.dimensions ?? [],
          assumptions: input.assumptions ?? [
            { id: "a1", text: "Values Wingman did not read stay marked until you confirm them." },
          ],
          scripted: input.scripted ?? false,
          autoRead: input.autoRead ?? false,
          readState: "idle",
          readNote: "",
          building: false,
          modelReady: input.modelReady ?? false,
          step: input.step ?? "source",
          focusDim: null,
          parts: input.parts ?? [{ id: "part", name: input.name, qty: 1, included: true, scale: 1 }],
          orientation: null,
          platesWanted: 0,
          clearance: 6,
          printerId: "prusa-mk3s",
          printMaterial: "petg",
          quality: "standard",
          walls: 3,
          infill: 20,
          supports: false,
          brim: true,
          layerOverride: null,
          likes: 0,
          liked: false,
          comments: [],
          owner: get().operator.name,
          mine: true,
          gallery: false,
          printReady: false,
          fileFormat: input.fileFormat ?? null,
          knownMeasurement: null,
          hero: input.hero ?? "/gallery/bracket.jpg",
          createdAt: now,
          updatedAt: now,
          sliceLayer: 0,
        };
        set((s) => ({ projects: [project, ...s.projects] }));
        return id;
      },
      removeProject: (id) => set((s) => ({ projects: s.projects.filter((p) => p.id !== id || !p.mine) })),
      shareToGallery: (id) =>
        get().updateProject(id, (p) => {
          if (p.distribution === "CUI" || p.distribution === "DIST D") {
            return { ...p, gallery: true, visibility: "community" };
          }
          return { ...p, gallery: true, visibility: "idea-forge" };
        }),
      toggleLike: (id) =>
        get().updateProject(id, (p) => ({ ...p, liked: !p.liked, likes: p.likes + (p.liked ? -1 : 1) })),
      addComment: (id, text) =>
        get().updateProject(id, (p) => ({
          ...p,
          comments: [
            ...p.comments,
            { id: uid("c"), author: get().operator.name, text, at: new Date().toISOString() },
          ],
        })),
      restoreSamples: () => set({ projects: seedProjects(), notices: seedNotices() }),
    }),
    {
      name: "cad-workbench-v1",
      skipHydration: true,
      partialize: (s) => ({
        operator: s.operator,
        notices: s.notices,
        projects: s.projects,
        messages: s.messages,
      }),
    },
  ),
);

export type Branch = "Air Force" | "Army" | "Navy";
export type Visibility = "only-me" | "community" | "idea-forge";
export type SourceKind = "drawing" | "sketch" | "photo" | "text" | "mesh";
export type DimStatus = "confirmed" | "to-confirm" | "review" | "guessed";
export type StepId = "source" | "model" | "plan" | "print";
export type ShapeId = "bracket" | "clip" | "block" | "cradle" | "collar";
export type OrientationId = "flange-down" | "saddle-down" | "side";
export type PrinterId = "prusa-mk3s" | "prusa-xl" | "bambu-x1c" | "ultimaker-s5";
export type QualityId = "detail" | "standard" | "draft";
export type PrintMaterialId = "petg" | "pla" | "abs" | "asa" | "nylon";
export type FileFormat = "3MF" | "STEP" | "STL" | "OBJ";

export type Dimension = {
  id: string;
  name: string;
  value: number;
  unit: "mm";
  tolerance: string;
  toleranceSource: string;
  status: DimStatus;
  needed: boolean;
  enteredBy: string | null;
  sheet: number;
  box: { x: number; y: number; w: number; h: number };
  reviewNote: string | null;
};

export type Assumption = { id: string; text: string };
export type Flag = { id: string; severity: "block" | "warn" | "info"; text: string };
export type PartLine = {
  id: string;
  name: string;
  qty: number;
  included: boolean;
  scale: number;
};
export type Comment = { id: string; author: string; text: string; at: string };

export type Project = {
  id: string;
  name: string;
  summary: string;
  description: string;
  sourceKind: SourceKind;
  sourceLabel: string;
  visibility: Visibility;
  sharedWith: string[];
  category: string;
  distribution: string;
  distributionDetail: string;
  fileName: string | null;
  sheetCount: number;
  fileSize: string | null;
  materialCallout: string;
  shape: ShapeId;
  dimensions: Dimension[];
  assumptions: Assumption[];
  scripted: boolean;
  autoRead: boolean;
  readState: "idle" | "reading" | "done";
  readNote: string;
  building: boolean;
  modelReady: boolean;
  step: StepId;
  focusDim: string | null;
  parts: PartLine[];
  orientation: OrientationId | null;
  platesWanted: number;
  clearance: number;
  printerId: PrinterId;
  printMaterial: PrintMaterialId;
  quality: QualityId;
  walls: number;
  infill: number;
  supports: boolean;
  brim: boolean;
  layerOverride: number | null;
  likes: number;
  liked: boolean;
  comments: Comment[];
  owner: string;
  mine: boolean;
  gallery: boolean;
  printReady: boolean;
  fileFormat: FileFormat | null;
  knownMeasurement: number | null;
  hero: string;
  createdAt: string;
  updatedAt: string;
  sliceLayer: number;
};

export type Notice = {
  id: string;
  title: string;
  body: string;
  at: string;
  read: boolean;
  href: string;
};

export type Operator = {
  name: string;
  rank: string;
  unit: string;
  branch: Branch;
  lastLogon: string;
};

export type ChatMessage = {
  id: string;
  role: "user" | "wingman";
  text: string;
  source: string;
};

export type Params = {
  length: number;
  width: number;
  height: number;
  hole: number;
  spacing: number;
  thickness: number;
};

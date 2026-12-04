import { MATERIALS, paramsOf, PRINTERS, QUALITY } from "./catalog";
import type { OrientationId, Project, ShapeId } from "./types";

export type Packed = { name: string; x: number; y: number; w: number; d: number };

export function footprint(p: Project, orientation: OrientationId) {
  const params = paramsOf(p);
  if (orientation === "side") {
    return { w: params.height, d: params.length, h: params.width };
  }
  return { w: params.length, d: params.width, h: params.height };
}

export function volumeMm3(shape: ShapeId, p: ReturnType<typeof paramsOf>) {
  const base = p.length * p.width * p.thickness;
  if (shape === "bracket") {
    const radius = Math.max(p.thickness + 2, Math.min(p.spacing / 2, p.height - p.thickness));
    const arch = Math.PI * radius * p.thickness * p.width * 0.45;
    const holes = 4 * Math.PI * (p.hole / 2) ** 2 * p.thickness;
    return Math.max(80, base + arch - holes);
  }
  if (shape === "collar") return Math.PI * (p.width / 2) ** 2 * p.height * 0.35;
  if (shape === "cradle") return p.length * p.width * p.height * 0.4;
  if (shape === "clip") return p.length * p.width * p.thickness * 1.6;
  return p.length * p.width * p.height * 0.62;
}

export function pack(items: { name: string; w: number; d: number }[], bedW: number, bedD: number, gap: number) {
  const plates: Packed[][] = [];
  let plate: Packed[] = [];
  let x = gap;
  let y = gap;
  let rowH = 0;
  const flush = () => {
    if (plate.length) plates.push(plate);
    plate = [];
    x = gap;
    y = gap;
    rowH = 0;
  };
  for (const item of items) {
    if (item.w + gap * 2 > bedW || item.d + gap * 2 > bedD) {
      flush();
      plates.push([{ name: item.name, x: gap, y: gap, w: item.w, d: item.d }]);
      continue;
    }
    if (x + item.w + gap > bedW) {
      x = gap;
      y += rowH + gap;
      rowH = 0;
    }
    if (y + item.d + gap > bedD) flush();
    plate.push({ name: item.name, x, y, w: item.w, d: item.d });
    x += item.w + gap;
    rowH = Math.max(rowH, item.d);
  }
  flush();
  return plates;
}

export function jobEstimate(project: Project) {
  const params = paramsOf(project);
  const ori = project.orientation ?? "flange-down";
  const fp = footprint(project, ori);
  const printer = PRINTERS.find((item) => item.id === project.printerId) ?? PRINTERS[0];
  const mat = MATERIALS.find((item) => item.id === project.printMaterial) ?? MATERIALS[0];
  const lh = project.layerOverride ?? QUALITY[project.quality].layer;
  const included = project.parts.filter((part) => part.included && part.qty > 0);
  const items: { name: string; w: number; d: number; h: number }[] = [];
  for (const part of included) {
    for (let i = 0; i < part.qty; i += 1) {
      items.push({
        name: part.qty > 1 ? `${part.name} ${i + 1}` : part.name,
        w: Math.max(8, fp.w * part.scale),
        d: Math.max(8, fp.d * part.scale),
        h: fp.h,
      });
    }
  }
  const packed = items.length ? pack(items, printer.bed[0], printer.bed[1], project.clearance) : [];
  const tooBig = items.some(
    (item) => item.w + project.clearance * 2 > printer.bed[0] || item.d + project.clearance * 2 > printer.bed[1],
  );
  const plates = Math.max(packed.length, project.platesWanted, items.length ? 1 : 0);
  let mm3 = 0;
  for (const part of included) mm3 += volumeMm3(project.shape, params) * part.scale * part.qty;
  const shell = 0.22 + Math.min(project.walls, 8) * 0.04;
  const printed = mm3 * (shell + (1 - shell) * (project.infill / 100));
  const supportRatio = project.supports ? (ori === "flange-down" ? 0.035 : 0.18) : 0;
  const support = printed * supportRatio;
  const grams = ((printed + support) / 1000) * mat.density;
  const supportGrams = (support / 1000) * mat.density;
  const speed = project.quality === "draft" ? 72 : project.quality === "detail" ? 38 : 55;
  const sec = items.length ? ((printed + support) / (0.45 * lh * speed)) * 1.45 : 0;
  const layers = Math.max(1, Math.round(fp.h / lh));
  return {
    packed,
    plates,
    grams,
    supportGrams,
    sec,
    layers,
    lh,
    fits: items.length > 0 && !tooBig,
    tooBig,
    empty: items.length === 0,
    fp,
    printer,
    mat,
    ori,
    params,
  };
}

export function buildGcode(project: Project) {
  const est = jobEstimate(project);
  const { params, lh, printer, mat, layers, fp } = est;
  const lines: string[] = [
    "; CAD Workbench",
    "; Sliced in the browser. Nothing was uploaded.",
    `; Part: ${project.name}`,
    `; Printer: ${printer.name}`,
    `; Material: ${mat.name} ${mat.nozzle} / ${mat.bed} C`,
    `; Quality: ${project.quality}  layer ${lh.toFixed(2)} mm  walls ${project.walls}  infill ${project.infill}%`,
    `; Orientation: ${est.ori}`,
    "G21",
    "G90",
    "M82",
    `M104 S${mat.nozzle}`,
    `M140 S${mat.bed}`,
    "M190",
    "M109",
    "G28",
    "G92 E0",
    "G1 Z0.3 F600",
  ];
  const wallCount = Math.max(1, Math.min(6, project.walls));
  const maxLayers = Math.min(layers, 180);
  let e = 0;
  const emit = (x: number, y: number, f: number) => {
    e += 0.04;
    lines.push(`G1 X${x.toFixed(3)} Y${y.toFixed(3)} E${e.toFixed(4)} F${f}`);
  };
  for (let i = 0; i < maxLayers; i += 1) {
    const z = (i + 1) * lh;
    lines.push(`;LAYER:${i}`);
    lines.push(`G1 Z${z.toFixed(3)} F900`);
    const inBase = est.ori !== "side" && z <= params.thickness + 0.01;
    const w = inBase ? fp.w : Math.min(fp.w, params.spacing + params.hole * 3);
    const d = inBase ? fp.d : Math.min(fp.d, fp.d * 0.7);
    const ox = (printer.bed[0] - w) / 2;
    const oy = (printer.bed[1] - d) / 2;
    if (i === 0 && project.brim) {
      lines.push(";TYPE:Brim");
      emit(ox - 3, oy - 3, 1200);
      emit(ox + w + 3, oy - 3, 1200);
      emit(ox + w + 3, oy + d + 3, 1200);
      emit(ox - 3, oy + d + 3, 1200);
      emit(ox - 3, oy - 3, 1200);
    }
    for (let wall = 0; wall < wallCount; wall += 1) {
      const inset = 0.22 + wall * 0.45;
      lines.push(i < 3 || i > maxLayers - 4 ? ";TYPE:Solid" : ";TYPE:Wall");
      const x0 = ox + inset;
      const y0 = oy + inset;
      const x1 = ox + w - inset;
      const y1 = oy + d - inset;
      lines.push(`G0 X${x0.toFixed(3)} Y${y0.toFixed(3)} F6000`);
      emit(x1, y0, 1400);
      emit(x1, y1, 1400);
      emit(x0, y1, 1400);
      emit(x0, y0, 1400);
    }
    if (inBase) {
      lines.push(";TYPE:Hole");
      const hx = Math.min(params.spacing / 2, params.length / 2 - params.hole);
      const hy = Math.min(params.width / 2 - params.hole, params.width * 0.28);
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          const cx = ox + w / 2 + sx * hx;
          const cy = oy + d / 2 + sy * hy;
          const r = Math.max(0.6, params.hole / 2);
          lines.push(`G0 X${(cx + r).toFixed(3)} Y${cy.toFixed(3)} F6000`);
          e += 0.2;
          lines.push(
            `G2 X${(cx + r).toFixed(3)} Y${cy.toFixed(3)} I${(-r).toFixed(3)} J0 E${e.toFixed(4)} F900`,
          );
        }
      }
    }
  }
  if (layers > maxLayers) {
    lines.push(`; ${layers - maxLayers} repeating layers omitted from this preview file`);
  }
  lines.push("G1 Z" + Math.min(printer.bed[2] - 1, (maxLayers + 8) * lh).toFixed(2) + " F600");
  lines.push("M104 S0");
  lines.push("M140 S0");
  lines.push("M84");
  lines.push("; end");
  return lines.join("\r\n");
}

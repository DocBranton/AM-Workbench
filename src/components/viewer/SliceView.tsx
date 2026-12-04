import { useEffect, useRef } from "react";
import { paramsOf } from "@/lib/cad/catalog";
import { jobEstimate } from "@/lib/cad/plan";
import type { Project } from "@/lib/cad/types";

export function SliceView({ project }: { project: Project }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const est = jobEstimate(project);
  const params = paramsOf(project);
  const layer = Math.min(project.sliceLayer, est.layers - 1);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const w = c.width;
    const h = c.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#050c16";
    ctx.fillRect(0, 0, w, h);
    const bedW = est.printer.bed[0];
    const bedD = est.printer.bed[1];
    const pad = 28;
    const scale = Math.min((w - pad * 2) / bedW, (h - pad * 2) / bedD);
    const ox = (w - bedW * scale) / 2;
    const oy = (h - bedD * scale) / 2;
    ctx.strokeStyle = "#1e3d5c";
    ctx.strokeRect(ox, oy, bedW * scale, bedD * scale);
    const fp = est.fp;
    const z = (layer + 1) * est.lh;
    const inBase = est.ori !== "side" && z <= params.thickness + 0.02;
    const pw = (inBase ? fp.w : Math.min(fp.w, params.spacing + params.hole * 4)) * scale;
    const pd = (inBase ? fp.d : fp.d * 0.7) * scale;
    const px = ox + (bedW * scale - pw) / 2;
    const py = oy + (bedD * scale - pd) / 2;
    const solid = layer < 3 || layer > est.layers - 4;
    ctx.save();
    round(ctx, px, py, pw, pd, 6);
    if (inBase && params.hole > 1) {
      const hx = Math.min(params.spacing / 2, params.length / 2 - params.hole) * scale * (pw / (fp.w * scale));
      const hy = Math.min(params.width * 0.28, params.width / 2 - params.hole) * scale * (pd / (fp.d * scale));
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          ctx.moveTo(px + pw / 2 + sx * hx + params.hole * scale * 0.5, py + pd / 2 + sy * hy);
          ctx.arc(px + pw / 2 + sx * hx, py + pd / 2 + sy * hy, Math.max(2, params.hole * scale * 0.5), 0, Math.PI * 2);
        }
      }
    }
    ctx.clip("evenodd");
    if (layer === 0 && project.brim) {
      ctx.strokeStyle = "#f0b429";
      ctx.lineWidth = 3;
      ctx.strokeRect(px - 8, py - 8, pw + 16, pd + 16);
    }
    if (project.supports && est.ori !== "flange-down" && layer < est.layers * 0.35) {
      ctx.strokeStyle = "#c4b5fd";
      ctx.lineWidth = 1;
      for (let y = py; y < py + pd; y += 7) {
        ctx.beginPath();
        ctx.moveTo(px, y);
        ctx.lineTo(px + pw, y);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = solid ? "#e8f1f8" : "#8eabc4";
    ctx.lineWidth = 1;
    if (!solid) {
      const gap = Math.max(6, 18 - project.infill / 8);
      for (let i = -pd; i < pw + pd; i += gap) {
        ctx.beginPath();
        ctx.moveTo(px + i, py);
        ctx.lineTo(px + i + pd, py + pd);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = "#e8f1f822";
      ctx.fillRect(px, py, pw, pd);
    }
    ctx.restore();
    ctx.strokeStyle = "#2f9bff";
    ctx.lineWidth = Math.max(2, project.walls);
    round(ctx, px + 2, py + 2, pw - 4, pd - 4, 5);
    ctx.stroke();
  }, [project, est.printer.bed, est.fp, est.layers, est.lh, est.ori, layer, params]);

  return (
    <div className="overflow-hidden rounded-md border border-line">
      <canvas ref={canvas} width={720} height={420} className="h-auto w-full" />
      <div className="flex flex-wrap gap-3 border-t border-line bg-surface px-3 py-2 text-sm">
        <Legend color="bg-primary" label="Walls" />
        <Legend color="bg-muted" label="Infill" />
        <Legend color="bg-fg" label="Top surface" />
        <Legend color="bg-warn" label="Brim" />
        <Legend color="bg-wing" label="Support" />
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-2 text-muted">
      <span className={`size-3 rounded-sm ${color}`} />
      {label}
    </span>
  );
}

function round(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

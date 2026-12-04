import { formatBytes, markingOf } from "./catalog";

export async function readFileMeta(file: File) {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  const n = Math.min(bytes.length, 1_500_000);
  const raw = new TextDecoder("latin1").decode(bytes.subarray(0, n));
  const pageHits = raw.match(/\/Type\s*\/Page(?![s])/g);
  const pages = file.type.includes("pdf") ? Math.max(1, pageHits?.length ?? 1) : 1;
  const literals = [...raw.matchAll(/\((?:\\\)|[^)]){1,120}\)/g)].map((m) => m[0].slice(1, -1));
  const text = `${literals.join("\n")}\n${raw.slice(0, 4000)}`;
  return {
    pages,
    text,
    sizeLabel: formatBytes(file.size),
    marking: markingOf(text),
  };
}

export async function shrinkImage(file: File) {
  const bmp = await createImageBitmap(file);
  const max = 1280;
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bmp.width * scale));
  canvas.height = Math.max(1, Math.round(bmp.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not read that image.");
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}

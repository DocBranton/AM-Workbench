import { useEffect, useRef, useState } from "react";
import { MATERIALS, paramsOf } from "@/lib/cad/catalog";
import { useCad } from "@/lib/cad/store";
import type { Params, ShapeId } from "@/lib/cad/types";
import { Button } from "@/components/ui";

let grabStl: (() => Promise<string | null>) | null = null;

export function registerStl(fn: () => Promise<string | null>) {
  grabStl = fn;
}

export async function downloadLiveStl(filename: string) {
  const text = await grabStl?.();
  if (!text) return false;
  const blob = new Blob([text], { type: "model/stl" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  return true;
}

type Api = {
  fit: () => void;
  setSpin: (on: boolean) => void;
  setCut: (amount: number, on: boolean) => void;
  exportStl: () => Promise<string>;
};

export function ModelViewer({ projectId }: { projectId: string }) {
  const project = useCad((s) => s.projects.find((item) => item.id === projectId));
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const [spin, setSpin] = useState(false);
  const [measure, setMeasure] = useState(true);
  const [section, setSection] = useState(false);
  const [cut, setCut] = useState(0.62);
  const params = project ? paramsOf(project) : null;
  const shape = project?.shape ?? "bracket";
  const color = project && /6061|al /i.test(project.materialCallout) && project.step !== "print"
    ? "#c5ccd4"
    : (MATERIALS.find((m) => m.id === project?.printMaterial)?.color ?? "#c5ccd4");
  const metal = color === "#c5ccd4";
  const signature = JSON.stringify({ params, shape, color, metal, measure });

  useEffect(() => {
    const el = host.current;
    if (!el || !params) return;
    let dead = false;
    let cleanup = () => {};
    void (async () => {
      const THREE = await import("three");
      const { OrbitControls } = await import("three/addons/controls/OrbitControls.js");
      const { STLExporter } = await import("three/addons/exporters/STLExporter.js");
      if (dead || !host.current) return;
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(el.clientWidth, Math.max(el.clientHeight, 280));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.localClippingEnabled = true;
      renderer.shadowMap.enabled = true;
      el.appendChild(renderer.domElement);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, el.clientWidth / Math.max(el.clientHeight, 1), 0.1, 2000);
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.target.set(0, params.height * 0.35, 0);
      scene.add(new THREE.HemisphereLight(0xd5e7ff, 0x081018, 1.1));
      const key = new THREE.DirectionalLight(0xffffff, 1.6);
      key.position.set(80, 120, 70);
      key.castShadow = true;
      scene.add(key);
      scene.add(new THREE.DirectionalLight(0x8ec8ff, 0.45)).position.set(-70, 30, -40);
      const grid = new THREE.GridHelper(360, 18, 0x1e4666, 0x14324a);
      grid.position.y = -0.05;
      scene.add(grid);
      const group = new THREE.Group();
      scene.add(group);
      const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), params.height);
      const build = (next: Params, nextShape: ShapeId, nextColor: string, isMetal: boolean, showMeasure: boolean) => {
        while (group.children.length) {
          const child = group.children.pop();
          child?.traverse((obj) => {
            const mesh = obj as { geometry?: { dispose: () => void } };
            mesh.geometry?.dispose();
          });
        }
        const material = new THREE.MeshStandardMaterial({
          color: nextColor,
          metalness: isMetal ? 0.82 : 0.12,
          roughness: isMetal ? 0.32 : 0.48,
          clippingPlanes: [plane],
          clipShadows: true,
        });
        addShape(THREE, group, material, next, nextShape);
        if (showMeasure) addMeasures(THREE, group, next);
        fitView();
      };
      const fitView = () => {
        const box = new THREE.Box3().setFromObject(group);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z, 20);
        camera.position.copy(center.clone().add(new THREE.Vector3(maxDim * 1.15, maxDim * 0.85, maxDim * 1.25)));
        camera.near = maxDim / 80;
        camera.far = maxDim * 30;
        camera.updateProjectionMatrix();
        controls.target.copy(center);
        controls.update();
      };
      build(params, shape, color, metal, measure);
      let frame = 0;
      const tick = () => {
        frame = requestAnimationFrame(tick);
        controls.update();
        renderer.render(scene, camera);
      };
      tick();
      const resize = () => {
        const w = el.clientWidth;
        const h = Math.max(el.clientHeight, 280);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      const observer = new ResizeObserver(resize);
      observer.observe(el);
      api.current = {
        fit: fitView,
        setSpin: (on) => {
          controls.autoRotate = on;
        },
        setCut: (amount, on) => {
          plane.constant = on ? Math.max(1, params.height * amount) : 10000;
        },
        exportStl: async () => new STLExporter().parse(group),
      };
      registerStl(() => api.current?.exportStl() ?? Promise.resolve(null));
      cleanup = () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        controls.dispose();
        renderer.dispose();
        renderer.domElement.remove();
        if (grabStl && api.current) grabStl = null;
      };
    })();
    return () => {
      dead = true;
      cleanup();
      api.current = null;
    };
    // Rebuild when the solid definition changes. Toolbar state is applied below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  useEffect(() => {
    api.current?.setSpin(spin);
  }, [spin]);
  useEffect(() => {
    api.current?.setCut(cut, section);
  }, [cut, section]);

  if (!project || !params) return null;

  return (
    <div className="flex min-h-80 flex-col overflow-hidden rounded-md border border-line">
      <div className="flex flex-wrap gap-2 border-b border-line bg-surface px-2 py-2">
        <Button tone={spin ? "primary" : "quiet"} onClick={() => setSpin((v) => !v)}>Rotate</Button>
        <Button tone={measure ? "primary" : "quiet"} onClick={() => setMeasure((v) => !v)}>Measure</Button>
        <Button tone={section ? "primary" : "quiet"} onClick={() => setSection((v) => !v)}>Section</Button>
        <Button tone="quiet" onClick={() => api.current?.fit()}>Fit</Button>
        {section && (
          <label className="flex min-w-40 flex-1 items-center gap-2 px-2 text-sm text-muted">
            Cut
            <input type="range" min={0.15} max={1} step={0.01} value={cut} onChange={(e) => setCut(Number(e.target.value))} className="w-full accent-primary" />
          </label>
        )}
      </div>
      <div ref={host} className="stage relative min-h-80 flex-1" />
      {measure && (
        <div className="grid grid-cols-3 gap-2 border-t border-line bg-surface px-3 py-2 text-sm">
          <Metric label="Length" value={params.length} />
          <Metric label="Width" value={params.width} />
          <Metric label="Height" value={params.height} />
        </div>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <p>
      <span className="block font-display text-xs tracking-widest text-muted uppercase">{label}</span>
      <span className="tabular text-fg">{value} mm</span>
    </p>
  );
}

function addMeasures(THREE: typeof import("three"), group: import("three").Group, params: Params) {
  const material = new THREE.LineBasicMaterial({ color: 0x2f9bff });
  const line = (a: [number, number, number], b: [number, number, number]) => {
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]);
    group.add(new THREE.Line(geo, material));
  };
  const y = -4;
  line([-params.length / 2, y, params.width / 2 + 8], [params.length / 2, y, params.width / 2 + 8]);
  line([params.length / 2 + 8, y, -params.width / 2], [params.length / 2 + 8, y, params.width / 2]);
  line([params.length / 2 + 10, 0, 0], [params.length / 2 + 10, params.height, 0]);
}

function addShape(
  THREE: typeof import("three"),
  group: import("three").Group,
  material: import("three").Material,
  params: Params,
  shape: ShapeId,
) {
  const meshOf = (geometry: import("three").BufferGeometry) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  if (shape === "collar") {
    const flange = new THREE.CylinderGeometry(params.width / 2, params.width / 2, params.thickness, 40);
    flange.translate(0, params.thickness / 2, 0);
    meshOf(flange);
    const neck = new THREE.CylinderGeometry(params.hole, params.hole * 0.85, params.height - params.thickness, 32);
    neck.translate(0, params.thickness + (params.height - params.thickness) / 2, 0);
    meshOf(neck);
    return;
  }
  if (shape === "block" || shape === "clip") {
    const body = roundedPlate(THREE, params.length, shape === "clip" ? params.width : params.width, params.thickness, params.hole > 1 ? params.hole : 0);
    meshOf(body);
    if (shape === "clip") {
      const tab = roundedPlate(THREE, params.length * 0.7, params.thickness, params.height * 0.45, 0);
      tab.translate(0, params.thickness, params.width * 0.25);
      meshOf(tab);
    }
    return;
  }
  if (shape === "cradle") {
    const bed = roundedPlate(THREE, params.length, params.width, params.thickness, 0);
    meshOf(bed);
    const wallGeo = roundedPlate(THREE, params.length, params.thickness, params.height, 0);
    wallGeo.translate(0, params.thickness, params.width / 2 - params.thickness);
    meshOf(wallGeo);
    const wall2 = wallGeo.clone();
    wall2.translate(0, 0, -params.width + params.thickness * 2);
    meshOf(wall2);
    return;
  }
  const plate = roundedPlate(THREE, params.length, params.width, params.thickness, params.hole, params.spacing);
  meshOf(plate);
  const saddle = saddleGeo(THREE, params);
  meshOf(saddle);
}

function roundedPlate(
  THREE: typeof import("three"),
  length: number,
  width: number,
  thickness: number,
  hole: number,
  spacing = 0,
) {
  const shape = new THREE.Shape();
  const r = Math.min(3, length / 8, width / 8);
  const x = -length / 2;
  const y = -width / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + length - r, y);
  shape.absarc(x + length - r, y + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(x + length, y + width - r);
  shape.absarc(x + length - r, y + width - r, r, 0, Math.PI / 2, false);
  shape.lineTo(x + r, y + width);
  shape.absarc(x + r, y + width - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(x, y + r);
  shape.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  if (hole > 1) {
    const hx = spacing > 4 ? Math.min(spacing / 2, length / 2 - hole - 2) : 0;
    const hy = spacing > 4 ? Math.min(width * 0.28, width / 2 - hole - 2) : 0;
    const spots = spacing > 4 ? [-1, 1].flatMap((sx) => [-1, 1].map((sy) => [sx * hx, sy * hy])) : [[0, 0]];
    for (const [px, py] of spots) {
      const path = new THREE.Path();
      path.absarc(px, py, hole / 2, 0, Math.PI * 2, true);
      shape.holes.push(path);
    }
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: Math.min(0.4, thickness / 4),
    bevelSize: Math.min(0.4, thickness / 4),
    bevelSegments: 1,
    curveSegments: 12,
  });
  geo.rotateX(Math.PI / 2);
  geo.computeBoundingBox();
  geo.translate(0, -(geo.boundingBox?.min.y ?? 0), 0);
  return geo;
}

function saddleGeo(THREE: typeof import("three"), params: Params) {
  const span = Math.min(params.spacing, params.length - 8);
  const R = Math.max(params.thickness + 2, Math.min(span / 2, Math.max(params.thickness + 2, params.height - params.thickness)));
  const side = Math.max(0, params.height - params.thickness - R);
  const thick = Math.min(params.thickness, R - 1);
  const shape = new THREE.Shape();
  shape.moveTo(-R, 0);
  shape.lineTo(-R, side);
  shape.absarc(0, side, R, Math.PI, 0, true);
  shape.lineTo(R, 0);
  shape.lineTo(R - thick, 0);
  shape.lineTo(Math.max(-R + thick + 0.2, R - thick), side);
  shape.absarc(0, side, Math.max(0.8, R - thick), 0, Math.PI, false);
  shape.lineTo(-R + thick, 0);
  shape.closePath();
  const depth = Math.max(10, params.width * 0.62);
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 20 });
  geo.translate(0, params.thickness, -depth / 2);
  return geo;
}

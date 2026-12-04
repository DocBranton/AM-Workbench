declare module "three" {
  export class WebGLRenderer {
    constructor(opts?: object);
    setPixelRatio(n: number): void;
    setSize(w: number, h: number): void;
    outputColorSpace: unknown;
    toneMapping: unknown;
    localClippingEnabled: boolean;
    shadowMap: { enabled: boolean };
    domElement: HTMLCanvasElement;
    render(scene: unknown, camera: unknown): void;
    dispose(): void;
  }
  export const SRGBColorSpace: unknown;
  export const ACESFilmicToneMapping: unknown;
  export class Scene {
    add(o: unknown): { position: { set(x: number, y: number, z: number): void } };
  }
  export class PerspectiveCamera {
    constructor(fov: number, aspect: number, near: number, far: number);
    position: { copy(v: unknown): void; set(x: number, y: number, z: number): void };
    aspect: number;
    near: number;
    far: number;
    updateProjectionMatrix(): void;
  }
  export class HemisphereLight {
    constructor(a: number, b: number, c: number);
  }
  export class DirectionalLight {
    constructor(c: number, i: number);
    position: { set(x: number, y: number, z: number): void };
    castShadow: boolean;
  }
  export class GridHelper {
    constructor(a: number, b: number, c: number, d: number);
    position: { y: number };
  }
  export class Group {
    children: Array<{ traverse(fn: (obj: { geometry?: { dispose(): void } }) => void): void }>;
    add(o: unknown): void;
  }
  export class Vector3 {
    constructor(x?: number, y?: number, z?: number);
    clone(): Vector3;
    add(v: Vector3): Vector3;
    x: number;
    y: number;
    z: number;
  }
  export class Box3 {
    setFromObject(o: unknown): Box3;
    getSize(v: Vector3): Vector3;
    getCenter(v: Vector3): Vector3;
  }
  export class Plane {
    constructor(n: Vector3, c: number);
    constant: number;
  }
  export class MeshStandardMaterial {
    constructor(o: object);
  }
  export class Mesh {
    constructor(g: unknown, m: unknown);
    castShadow: boolean;
    receiveShadow: boolean;
  }
  export class BufferGeometry {
    setFromPoints(p: Vector3[]): BufferGeometry;
    rotateX(n: number): BufferGeometry;
    computeBoundingBox(): void;
    translate(x: number, y: number, z: number): BufferGeometry;
    boundingBox: { min: { y: number } } | null;
    clone(): BufferGeometry;
    dispose(): void;
  }
  export class LineBasicMaterial {
    constructor(o: object);
  }
  export class Line {
    constructor(g: unknown, m: unknown);
  }
  export class Shape {
    moveTo(x: number, y: number): void;
    lineTo(x: number, y: number): void;
    absarc(x: number, y: number, r: number, a: number, b: number, c: boolean): void;
    closePath(): void;
    holes: Path[];
  }
  export class Path {
    absarc(x: number, y: number, r: number, a: number, b: number, c: boolean): void;
  }
  export class ExtrudeGeometry extends BufferGeometry {
    constructor(s: Shape, o: object);
  }
  export class CylinderGeometry extends BufferGeometry {
    constructor(a: number, b: number, c: number, d: number);
  }
  export class Material {}
}

declare module "three/addons/controls/OrbitControls.js" {
  export class OrbitControls {
    constructor(camera: unknown, el: HTMLElement);
    enableDamping: boolean;
    target: { set(x: number, y: number, z: number): void; copy(v: unknown): void };
    update(): void;
    autoRotate: boolean;
    dispose(): void;
  }
}

declare module "three/addons/exporters/STLExporter.js" {
  export class STLExporter {
    parse(group: unknown): string;
  }
}

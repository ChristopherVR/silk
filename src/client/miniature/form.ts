import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Matrix4,
  Mesh,
  Object3D,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU } from '../../sim/math.ts';

export type Point = [number, number, number];
export const { cos, sin, PI } = Math;
export const v = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
export const sides = [-1, 1] as const;

export const paint = {
  silk: 0,
  velvet: 1,
  brass: 2,
  porcelain: 3,
  wood: 4,
  skin: 5,
  ink: 6,
  glow: 7,
  hair: 8,
  cotton: 9,
  steel: 10,
  leather: 11,
  eye: 12,
} as const;
export type Finish = keyof typeof paint;
export const gold = 0xe6a237,
  brass = 0xa96725,
  ivory = 0xffeed3,
  ink = 0x271421,
  claret = 0x701531;

export function joint(parent: Object3D, x = 0, y = 0, z = 0) {
  const g = new Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

/** Fuse rigid parts after engraving them, retaining every movable joint.
 * Only call on a rigid, single-material assembly (e.g. hat, boot, pin). */
export function fuse(parent: Group) {
  parent.updateWorldMatrix(true, true);
  const inverse = new Matrix4().copy(parent.matrixWorld).invert();
  const space = new Matrix4();
  const groups = new Map<Material, BufferGeometry[]>();
  parent.traverse((obj) => {
    if (!(obj instanceof Mesh)) return;
    const geom: BufferGeometry = obj.geometry;
    geom.applyMatrix4(space.multiplyMatrices(inverse, obj.matrixWorld));
    let set = groups.get(obj.material);
    if (!set) groups.set(obj.material, (set = []));
    if (!geom.index) {
      const indices: number[] = [];
      for (let i = 0; i < geom.getAttribute('position').count; i++) indices.push(i);
      geom.setIndex(indices);
    }
    set.push(geom);
  });
  parent.clear();
  for (const [material, set] of groups) {
    const geo = set.length > 1 ? mergeGeometries(set) : set[0]!;
    if (!geo) throw new Error('Incompatible miniature surfaces');
    if (set.length > 1) for (const source of set) source.dispose();
    parent.add(new Mesh(geo, material));
  }
  return parent;
}

export function finish(geo: BufferGeometry, rgb: number, style: Finish) {
  const count = geo.getAttribute('position').count;
  // Most surfaces only need a paint swatch and finish index (RGBA8).
  // The eye passes a continuously varying, signed pupil offset instead.
  if (style === 'eye') {
    const gaze = new Float32Array(4 * count);
    for (let i = 3; i < gaze.length; i += 4) gaze[i] = paint.eye / 255;
    geo.setAttribute('dye', new BufferAttribute(gaze, 4));
  } else {
    const data = new Uint8Array(4 * count);
    const r = rgb >> 16,
      g = (rgb >> 8) & 255,
      b = rgb & 255;
    for (let i = 0; i < data.length; i += 4) {
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = paint[style];
    }
    geo.setAttribute('dye', new BufferAttribute(data, 4, true));
  }
  geo.setAttribute('fiber', geo.getAttribute('position').clone());
  return geo;
}

/** Dimensions are in local workshop units. Y is height, Z points towards
 * the front of the shop. Each mesh owns its geometry, including after fusion. */
export class Tools {
  readonly mat: Material;
  private readonly compact: boolean;
  constructor(mat: Material, compact = false) {
    this.mat = mat;
    this.compact = compact;
  }

  put(parent: Object3D, geo: BufferGeometry, rgb: number, style: Finish, x: number, y: number, z: number) {
    const obj = new Mesh(finish(geo, rgb, style), this.mat);
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }

  ball(
    g: Object3D,
    rgb: number,
    x: number,
    y: number,
    z: number,
    rx: number,
    ry = rx,
    rz = rx,
    style: Finish = 'silk',
    detail?: number,
  ) {
    // Explicit grids are also used for sculpting and UV seam welding.
    const lod = detail ?? (this.compact ? (rx > 30 ? 22 : rx > 6 ? 14 : 8) : rx > 30 ? 32 : rx > 6 ? 20 : 12);
    const geo = new SphereGeometry(1, lod, Math.max(6, (lod * 0.625) | 0));
    geo.scale(rx, ry, rz);
    return this.put(g, geo, rgb, style, x, y, z);
  }

  box(g: Object3D, rgb: number, x: number, y: number, z: number, w: number, h: number, d: number, bevel = 2, style: Finish = 'wood') {
    // Floor stitching is smaller than a pixel at the camera. A bevel there
    // costs more geometry than the rest of the patchwork put together.
    const geo = bevel < 0.4 ? new BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, bevel > 10 ? 3 : 1, bevel);
    return this.put(g, geo, rgb, style, x, y, z);
  }

  ring(g: Object3D, rgb: number, x: number, y: number, z: number, r: number, wire: number, style: Finish = 'brass', arc = TAU) {
    const thin = wire < 1.6;
    const sides = thin ? 5 : this.compact ? 6 : 8;
    const steps = r > 90 ? 64 : r > 20 ? (thin ? 32 : 48) : 24;
    const geo = new TorusGeometry(r, wire, sides, this.compact ? Math.round(steps * 0.75) : steps, arc);
    return this.put(g, geo, rgb, style, x, y, z);
  }

  /** Bottom to top, [radius,height]. */
  lathe(g: Object3D, rgb: number, x: number, y: number, z: number, profile: [number, number][], style: Finish, segments = 48) {
    const geo = new LatheGeometry(
      profile.map(([r, h]) => new Vector2(r, h)),
      segments,
    );
    return this.put(g, geo, rgb, style, x, y, z);
  }

  disc(g: Object3D, rgb: number, x: number, y: number, z: number, r: number, h: number, style: Finish = 'brass', top = r) {
    const steps = r > 25 ? 44 : r > 6 ? 24 : 12;
    return this.put(g, new CylinderGeometry(top, r, h, this.compact ? steps * 0.75 : steps), rgb, style, x, y, z);
  }

  pin(g: Object3D, rgb: number, a: Point, b: Point, r: number, style: Finish = 'brass', tip = r) {
    const delta = v(...b).sub(v(...a));
    const item = this.disc(g, rgb, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, delta.length(), style, tip);
    item.quaternion.setFromUnitVectors(v(0, 1, 0), delta.normalize());
    return item;
  }

  /** A tapered sweep. A transported frame avoids the flip of a Frenet
   * frame at the bend of an elbow or the tip of a turned moustache. */
  cord(
    g: Object3D,
    rgb: number,
    path: Point[],
    radius: number | number[],
    style: Finish = 'silk',
    segments = Math.max(8, path.length * 4),
    around = 8,
  ) {
    const points = path.map((p) => v(...p));
    const line = new CatmullRomCurve3(points);
    const radii = typeof radius === 'number' ? [radius] : radius;
    const geo = new PlaneGeometry(1, 1, around, segments);
    const pos = geo.getAttribute('position');
    const basis = v(0, 0, 1),
      axis = v(),
      radial = v(),
      binormal = v(),
      mid = v();
    let k = 0;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      line.getPoint(t, mid);
      line.getTangent(t, axis);
      if (i === 0 && Math.abs(axis.z) > 0.91) basis.set(0, 1, 0);
      binormal.crossVectors(axis, basis).normalize();
      basis.crossVectors(binormal, axis).normalize();
      const u = t * (radii.length - 1),
        j = Math.floor(u);
      const r = radii[j]! * (1 - (u - j)) + (radii[j + 1] ?? 0) * (u - j);
      for (let a = 0; a <= around; a++) {
        const theta = (-a / around) * TAU;
        radial
          .copy(mid)
          .addScaledVector(basis, r * cos(theta))
          .addScaledVector(binormal, r * sin(theta));
        pos.setXYZ(k++, radial.x, radial.y, radial.z);
      }
    }
    geo.computeVertexNormals();
    weld(geo, segments, around);
    return this.put(g, geo, rgb, style, 0, 0, 0);
  }

  cutout(g: Object3D, rgb: number, shape: Shape, x: number, y: number, z: number, depth: number, bevel: number, style: Finish) {
    const geom = new ExtrudeGeometry(shape, { depth, bevelSegments: 3, bevelSize: bevel, bevelThickness: bevel, curveSegments: 12 });
    return this.put(g, geom, rgb, style, x, y, z);
  }

  star(g: Object3D, rgb: number, x: number, y: number, z: number, r: number, style: Finish = 'brass') {
    const path = new Shape();
    for (let i = 0; i < 10; i++) {
      const rad = r * (i % 2 ? 0.5 : 1),
        a = PI * 0.2 * i;
      if (!i) path.moveTo(0, rad);
      else path.lineTo(rad * sin(a), rad * cos(a));
    }
    path.closePath();
    return this.cutout(g, rgb, path, x, y, z, 0.08 * r, 0.043 * r, style);
  }
}

/** Average the normals along a curved surface's UV seam. */
export function weld(geo: BufferGeometry, rows: number, cols: number) {
  const normal = geo.getAttribute('normal');
  const n = v(),
    m = v();
  for (let row = 0; row <= rows; row++) {
    const i = row * (cols + 1);
    n.fromBufferAttribute(normal, i)
      .add(m.fromBufferAttribute(normal, i + cols))
      .normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
    normal.setXYZ(i + cols, n.x, n.y, n.z);
  }
}

/** Sculpt before assembly. Keep the texture coordinates attached to the surface. */
export function carve(mesh: Mesh, fn: (p: Vector3, u: number, v: number) => void) {
  const geo = mesh.geometry;
  const pos = geo.getAttribute('position');
  const uv = geo.getAttribute('uv');
  const p = v();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    fn(p, uv.getX(i), uv.getY(i));
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  geo.computeVertexNormals();
  pos.needsUpdate = true;
  return mesh;
}

export function disposeForms(g: Object3D) {
  g.traverse((child) => {
    if (child instanceof Mesh) child.geometry.dispose();
  });
  g.removeFromParent();
}

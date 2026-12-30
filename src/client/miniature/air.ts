import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  Sprite,
  SpriteMaterial,
  type Object3D,
} from 'three';

let glow: CanvasTexture, contact: CanvasTexture;

function wash(halo: boolean) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const a = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [i, t] of (halo
    ? [1, 0.72, 0.42, 0.26, 0.17, 0.116, 0.066, 0.032, 0.013, 0.004, 0]
    : [1, 0.97, 0.87, 0.74, 0.62, 0.48, 0.34, 0.21, 0.105, 0.031, 0]
  ).entries())
    a.addColorStop(0.1 * i, 'rgba(255,255,255,' + t + ')');
  g.fillStyle = a;
  g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

/** Translucent surfaces live in the camera's second layer and never enter
 * the shadow map. Other solids still occlude these small pools of light. */
export function gleam(parent: Object3D, x: number, y: number, z: number, r: number, color = 0xff9c32, opacity = 0.54) {
  const mesh = new Sprite(
    new SpriteMaterial({
      map: (glow ??= wash(true)),
      transparent: true,
      blending: AdditiveBlending,
      opacity,
      depthWrite: false,
      color,
    }),
  );
  mesh.layers.set(1);
  mesh.scale.setScalar(2 * r);
  mesh.position.set(x, y, z);
  mesh.renderOrder = 3;
  parent.add(mesh);
  return mesh;
}

export function shade(parent: Object3D, x: number, y: number, z: number, width: number, depth: number, opacity = 0.48) {
  const mat = new MeshBasicMaterial({
    map: (contact ??= wash(false)),
    color: 0x661f14,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new Mesh(new PlaneGeometry(width, depth), mat);
  mesh.layers.set(1);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.renderOrder = 1;
  parent.add(mesh);
  return mesh;
}

export class Flecks {
  readonly time = { value: 0 };
  readonly particles: Points;
  constructor(parent: Group, size = 1) {
    const geo = new BufferGeometry();
    const material = new ShaderMaterial({
      uniforms: { t: this.time },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: `
        uniform float t;
        varying float shine;
        void main(){
          vec3 p = position;
          float id = p.y*3.01;
          p.xy += vec2(30.*sin(id + t*.011), 43.*cos(id*3.+t*.008));
          vec4 view = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * view;
          float wave = sin(id * .42 + t * .023);
          shine = (.34+wave*.27) * smoothstep(60.,315., -view.z);
          gl_PointSize = clamp((3200.+1800.*sin(id*72.))/max(12.,-view.z), 2., 23.);
        }`,
      fragmentShader: `
        varying float shine;
        void main() {
          float a = length(gl_PointCoord-.5);
          gl_FragColor = vec4(1.,.72,.28,shine*(1.-smoothstep(.03,.5,a))*(.9-a));
        }`,
    });
    const dots = new Float32Array(3 * 385);
    let s = 39;
    const random = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < dots.length; i += 3) {
      dots[i] = 1970 * (random() - 0.5);
      dots[i + 1] = 580 * random();
      dots[i + 2] = 1450 * (random() - 0.5);
    }
    geo.setAttribute('position', new BufferAttribute(dots, 3));
    const obj = (this.particles = new Points(geo, material));
    obj.layers.set(1);
    obj.scale.setScalar(size);
    parent.add(obj);
  }
}

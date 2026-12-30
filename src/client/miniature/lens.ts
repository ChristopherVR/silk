import {
  DepthTexture,
  Mesh,
  MeshBasicMaterial,
  NoBlending,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
  type Texture,
} from 'three';
import { RenderTexture, type WebGLRenderer as Pixi } from 'pixi.js';
import { Lighting } from './light.ts';
import { Tools, v } from './form.ts';

/** The cast, their props and real set all write the same depth buffer.
 * Film focus follows a point on the set, even during a moving close-up. */
const lens = /* glsl */ `
uniform sampler2D negative, range;
uniform vec2 pixel;
uniform float zNear, zFar, focus, aperture, veil, iso, reveal;
varying vec2 coord;
float distanceAt(vec2 uv) {
  float z = textureLod(range, uv, 0.).r;
  return mix(zNear * zFar / (zFar + z * (zNear - zFar)), zNear + (zFar - zNear) * z, iso);
}
float blur(float z) {
  return clamp((abs(z - focus) / max(z,1.) - .052) * aperture,0., 14.);
}
void main() {
  vec2 uv = vec2(coord.x, 1. - coord.y);
  vec4 centre = texture2D(negative,uv);
  float z = distanceAt(uv);
  float radius = blur(z);
  float ao = 0., ink = 0.;
  vec2 turn = vec2(.63,.78);
  vec4 bloom = vec4(0.);
  vec4 col = centre;
  float weight = 1.;
  float scale = clamp(1. / (pixel.y * 800.),.58,2.3);
  for (int i = 0; i < 12; i++) {
    turn = mat2(-.73737, .67549, -.67549, -.73737) * turn;
    vec2 dir = turn * pixel * scale;
    float s = sqrt((float(i) + .52) / 12.);
    vec2 xy = uv + s * dir * 12.;
    float dz = z - distanceAt(xy);
    ao += smoothstep(1., 9., dz) * (1. - smoothstep(13., 47., dz));
    vec4 halo = texture2D(negative, xy);
    bloom += max(vec4(0.),halo - vec4(.685)) * halo.a;
    if (i < 8) {
      float nib = mix(2.65, 1.91, iso) + .42 * turn.y + .2 * turn.x;
      float d = distanceAt(uv + dir * nib) - z;
      ink += smoothstep(.0038, .024, d / max(1.,z));
    }
    if (radius > .25) {
      vec2 tap = uv + dir * s * radius;
      float other = distanceAt(tap);
      float w = smoothstep(radius * s - 1.2, radius * s + .42, blur(other));
      if (other > z) w = max(w, .65);
      col += textureLod(negative, tap, 0.) * w;
      weight += w;
    }
  }
  col /= weight;
  float broad = 1. - smoothstep(1.45,5.4,radius);
  float pencil = smoothstep(.03, 2.42, ink) * broad;
  // On the shaded side the nib lays down a wider band. Preserve
  // narrow details in buckles, fingers and strands of embroidery.
  col.rgb *= 1. - vec3(.201,.288,.307) * ao / 12.;
  col.rgb += bloom.rgb * .013 * col.a;
  vec3 stroke = vec3(.07,.044,.052) * col.a;
  col.rgb = mix(col.rgb, min(col.rgb, stroke), .96 * pencil);

  // The colour separations share a warm paper base. Distant flats have
  // softer contrast and less chroma, keeping the actors on their own plane.
  float behind = (1. - iso) * smoothstep(.06,.44, (z - focus) / max(1., focus));
  float light = dot(col.rgb, vec3(.30,.59,.11));
  float sat = mix(.863 - .235 * behind, .94, iso);
  vec3 pigment = mix(vec3(light), col.rgb, sat);
  pigment = .934 * pigment * vec3(.967,.986,.955) + vec3(.037,.037,.018) * col.a;
  vec3 wash = mix(vec3(.078,.119,.138), vec3(.715,.606,.43), light);
  col.rgb = mix(pigment, wash * col.a, .30 * behind);
  col.rgb = mix(col.rgb, vec3(.043,.025,.052) * col.a, veil);
  if(reveal>.0) {
    float aspect=pixel.y/pixel.x;
    float d=length((uv-vec2(.5,.345))*vec2(aspect,1.));
    float edge=mix(-.08,length(vec2(.52*aspect,.68))+.08,reveal);
    float inside=smoothstep(-.071,.071,d-edge);
    col.rgb+=.31*vec3(1.,.57,.16)*col.a*(1.-inside);
    col*=inside;
  }
  gl_FragColor = col;
}`;

function plate(w: number, h: number, depth: boolean, samples = 0) {
  const buffer = new WebGLRenderTarget(w, h, { samples, depthBuffer: depth, stencilBuffer: false });
  if (depth) buffer.depthTexture = new DepthTexture(w, h);
  return buffer;
}

/** A depth pass in the game's WebGL context. The finished colour stays on
 * the GPU. Pixi composites the result with gameplay, the iris and film. */
export class Lens {
  readonly pixi: Pixi;
  readonly device: WebGLRenderer;
  readonly tools: Tools;
  readonly light = new Lighting();
  readonly camera = new PerspectiveCamera(32, 16 / 9, 12, 4300);
  readonly sun = new OrthographicCamera(-600, 600, 600, -600, 10, 3500);
  readonly root = new Scene();
  readonly target = v(0, 135, 0);
  readonly lampTarget = v(0, 105, 0);
  softness = 1.15;
  extent = 570;
  focus = 0;
  aperture = 14;
  veil = 0;
  private readonly shadow: WebGLRenderTarget;
  private readonly cinema: { negative: WebGLRenderTarget; final: WebGLRenderTarget };
  private readonly poses: { negative: WebGLRenderTarget; final: WebGLRenderTarget };
  private readonly shutter = new MeshBasicMaterial({ colorWrite: false });
  private readonly frame = new Scene();
  private readonly flats = new OrthographicCamera(-1, 1, 1, -1, 0, 2);
  private readonly uniforms = {
    negative: { value: null as Texture | null },
    range: { value: null as DepthTexture | null },
    pixel: { value: new Vector2() },
    zNear: { value: 0 },
    zFar: { value: 0 },
    focus: { value: 0 },
    aperture: { value: 0 },
    veil: { value: 0 },
    iso: { value: 0 },
    reveal: { value: 0 },
  };
  private readonly gl: WebGL2RenderingContext;
  readonly small: boolean;

  constructor(pixi: Pixi) {
    this.pixi = pixi;
    const gl = (this.gl = pixi.gl as WebGL2RenderingContext);
    this.small = matchMedia('(pointer:coarse)').matches;
    // Pixi premultiplies canvas uploads. WebGL disallows that flag when
    // the other pass allocates its empty 3D and 2D-array textures.
    pixi.resetState();
    // Pixi restores its upload flags first. Reset them again before the
    // Three.js restore handler creates the empty array textures.
    pixi.canvas.addEventListener('webglcontextrestored', () => pixi.resetState());
    this.device = new WebGLRenderer({ context: gl, canvas: pixi.canvas as HTMLCanvasElement, alpha: true, antialias: false });
    this.tools = new Tools(this.light.fabric, this.small);
    this.camera.layers.enable(1);
    const size = this.small ? 1024 : 2048;
    this.shadow = plate(size, size, true);
    // The lamp iris draws a full frame and several small poses in the same
    // tick. Resizing a single MSAA framebuffer every time stalls the GPU.
    const samples = this.small ? 0 : Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    const targets = () => ({ negative: plate(4, 4, true, samples), final: plate(4, 4, false) });
    this.cinema = targets();
    this.poses = targets();
    pixi.canvas.addEventListener('webglcontextlost', () => {
      // Detach framebuffer disposal callbacks while the old context is
      // still current. On restore the targets allocate storage on first use.
      this.shadow.dispose();
      for (const { negative, final } of [this.cinema, this.poses]) {
        negative.dispose();
        final.dispose();
      }
      for (const scene of [this.root, this.frame])
        scene.traverse((obj) => {
          if (obj instanceof Mesh) obj.geometry.dispose();
        });
    });
    this.light.uniforms.depths.value = this.shadow.depthTexture;
    const material = new ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: 'varying vec2 coord; void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: lens,
      depthTest: false,
      depthWrite: false,
      blending: NoBlending,
    });
    this.frame.add(new Mesh(new PlaneGeometry(2, 2), material));
    this.device.resetState();
    pixi.resetState();
  }

  /** Drop the large multisample targets when the camera returns to play.
   * The small combat pass keeps its own allocation. */
  close() {
    this.cinema.negative.dispose();
    this.cinema.final.dispose();
  }

  /** Orbit a point at a fixed subject width. Preserve horizontal framing
   * on a narrow phone and allow a little overscan on a wide display. */
  aim(x: number, y: number, z: number, width: number, yaw: number, pitch: number, distance = width * 1.12) {
    const c = this.camera;
    this.target.set(x, y, z);
    // Compress perspective like a multiplane stand. The near plane still
    // travels faster than the backdrop when the camera trucks sideways.
    distance *= 1.29;
    const flat = distance * Math.cos(pitch);
    c.position.set(x + flat * Math.sin(yaw), y + distance * Math.sin(pitch), z + flat * Math.cos(yaw));
    c.lookAt(this.target);
    const span = width;
    c.fov = (360 / Math.PI) * Math.atan(span / (2 * distance * Math.min(c.aspect, 16 / 9)));
    c.updateProjectionMatrix();
    this.focus = distance;
  }

  lightAt(at: Vector3, span: number) {
    this.lampTarget.copy(at);
    this.extent = span;
  }

  private lightPass() {
    const a = this.sun,
      r = this.extent;
    a.left = a.bottom = -r;
    a.right = a.top = r;
    const u = this.light.uniforms;
    a.position.copy(this.lampTarget).addScaledVector(u.key.value, 1690);
    a.lookAt(this.lampTarget);
    a.updateProjectionMatrix();
    a.updateMatrixWorld();
    u.sunSpace.value.multiplyMatrices(a.projectionMatrix, a.matrixWorldInverse);
    u.stepSize.value = this.softness / this.shadow.width;
    this.root.overrideMaterial = this.shutter;
    this.device.setRenderTarget(this.shadow);
    this.device.render(this.root, a);
    this.root.overrideMaterial = null;
  }

  /** Mesh batches finish before the usual sprite batches start. A single
   * GPU copy keeps ownership of textures and context restoration separate. */
  expose(output: RenderTexture, camera: PerspectiveCamera | OrthographicCamera = this.camera, scene = this.root, reveal = 0) {
    const { device, pixi, gl } = this;
    const w = output.width,
      h = output.height;
    const isPose = camera instanceof OrthographicCamera;
    const { negative, final } = isPose ? this.poses : this.cinema;
    const dest = pixi.texture.getGlSource(output.source).texture;
    gl.bindVertexArray(null);
    device.resetState();
    try {
      negative.setSize(w, h);
      final.setSize(w, h);
      device.setClearColor(0x000000, 0);
      if (this.light.uniforms.strength.value > 0) this.lightPass();
      device.setRenderTarget(negative);
      device.render(scene, camera);
      const u = this.uniforms;
      u.negative.value = negative.texture;
      u.range.value = negative.depthTexture;
      u.pixel.value.set(1 / w, 1 / h);
      u.zNear.value = camera.near;
      u.zFar.value = camera.far;
      u.focus.value = this.focus;
      u.aperture.value = this.aperture;
      u.veil.value = this.veil;
      u.reveal.value = reveal;
      u.iso.value = Number(isPose);
      device.setRenderTarget(final);
      device.render(this.frame, this.flats);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, dest);
      gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h);
      gl.bindTexture(gl.TEXTURE_2D, null);
    } finally {
      device.setRenderTarget(null);
      device.resetState();
      gl.bindVertexArray(null);
      pixi.resetState();
    }
  }
}

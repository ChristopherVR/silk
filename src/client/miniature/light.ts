import {
  DataTexture,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  RepeatWrapping,
  ShaderMaterial,
  Vector2,
  Vector3,
  type Texture,
} from 'three';
import { v } from './form.ts';

/** The noise is tied to the model, not the camera. Fine cloth, longer hairs,
 * wood grain and shot silk read differently even under the same light. */
function weave() {
  const n = 512;
  const bits = new Uint8Array(n * n * 4);
  let seed = 151;
  const rand = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  for (let i = 0; i < n * n; i++) {
    const x = i % n,
      y = i >> 9;
    const stripe = Math.sin((x * Math.PI) / 4 + (rand() - 0.5) * 0.3);
    const over = Math.sin((y * Math.PI) / 4);
    bits[4 * i] = rand() * 256;
    bits[4 * i + 1] = Math.max(0, Math.min(255, 115 + 65 * (stripe + over) + 55 * (rand() - 0.5)));
    bits[4 * i + 2] = 122 + 87 * stripe + 90 * (rand() - 0.5);
    bits[4 * i + 3] = 255;
  }
  const map = new DataTexture(bits, n, n);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

const vertex = /* glsl */ `
attribute vec4 dye;
attribute vec3 fiber;
varying vec4 vDye;
varying vec3 vWorld, vNormal, vLocal;
varying vec2 vUv;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vUv = uv;
  vDye = vec4(dye.rgb, dye.a * 255.);
  vLocal = fiber;
  vNormal = (vec4(normalMatrix * normal, 0.) * viewMatrix).xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const surface = /* glsl */ `
uniform sampler2D weave, depths;
uniform mat4 sunSpace;
uniform float stepSize, strength;
uniform vec3 key, rim, lantern, lampColor, fogColor, warm, fill;
uniform vec2 mist;
#ifdef PRINT
uniform sampler2D design;
#endif
varying vec4 vDye;
varying vec2 vUv;
varying vec3 vWorld, vNormal, vLocal;

// Rotated taps soften shadow edges without adding a frame-dependent shimmer.
float shade(vec3 n, float light) {
  if (strength < .01) return 1.0;
  vec3 clip = (sunSpace * vec4(vWorld + n * (.39 + 1.26 * (1. - light)), 1.)).xyz * .5 + .5;
  if (max(abs(clip.x - .5), abs(clip.y - .5)) > .497 || clip.z > 1.) return 1.;
  float sum = 0.;
  vec2 v = vec2(.16, .39);
  float ref = clip.z - .00019;
  for(int i = 0; i < 12; i++) {
    sum += step(ref, textureLod(depths, clip.xy + v * stepSize, 0.).r);
    v = mat2(-.73737, .67549, -.67549, -.73737) * v;
    v *= (1. + 1. / (float(i) * 1.8 + 1.9));
  }
  return mix(1., sum / 12., strength);
}

void main() {
  vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1. : -1.);
  vec3 eye = normalize(cameraPosition - vWorld);
  vec3 base = vDye.rgb;
  #ifdef PRINT
    vec4 texel = texture2D(design, vUv);
    if (texel.a < .41) discard;
    base *= texel.rgb;
  #endif
  int id = int(vDye.a + .5);
  vec2 iris = (vUv - vDye.xy) * vec2(1.92, 1.48);
  float rad = length(iris);
  float aa = max(.004,fwidth(rad));
  vec2 cloth = vec2(vLocal.x + .675 * vLocal.z, vLocal.y - .76 * vLocal.z);
  vec3 fleck = texture2D(weave, cloth * .016).rgb - .5;
  float fine = fleck.r;
  float mottled = texture2D(weave, cloth * .00064).r - .5;
  float fuzz = 0., gloss = .08, sharp = 26.;
  if (id == 12) {
    // The ink follows the surface of the eye through a turn.
    vec3 warmWhite = mix(vec3(1.,.943,.795),vec3(.67,.41,.345),smoothstep(.72,1.16,length(vUv)));
    vec3 center = mix(vec3(.067,.042,.05),vec3(.137,.083,.067),smoothstep(.49,1.,-iris.y));
    base = mix(center,warmWhite,smoothstep(.992-aa,1.+aa,rad));
    gloss = .008;
  } else if (id == 1 || id == 9) {
    float velvet = float(id == 1);
    float fibers = texture2D(weave, cloth * .0067).r - .5;
    base *= 1. + .13 * mottled + (.18 + .13 * velvet) * fine + (.19 - velvet * .135) * fleck.g + .172 * velvet * fibers;
    fuzz = .36 + velvet * .55;
    sharp = 10.;
    gloss = .035;
  } else if(id == 2 || id == 10) {
    gloss = .84;
    sharp = 65.;
    base *= 1. + .07 * fine + .07 * mottled;
  } else if(id == 3) {
    gloss = .56;
    sharp = 94.;
  } else if (id == 4) {
    float curve = 4. * sin(cloth.x * .017 + sin(cloth.y * .021)) + mottled * .6;
    vec2 u = vec2(cloth.x * .0002, (cloth.y + curve) * .0031);
    float grain = texture2D(weave, u).r - .5;
    base *= 1. + .14 * grain + .046 * fine + .045 * cos(cloth.y * .46 + curve * 1.31);
    gloss = .11;
    sharp = 30.;
  } else if (id == 5) {
    base *= 1. + .025 * fine;
    gloss = .055;
    sharp = 24.;
  } else if (id == 6) {
    gloss = .005;
  } else if (id == 8) {
    base *= 1. + .18 * fleck.b + .091 * fine;
    fuzz = .46;
    sharp = 18.;
    gloss = .13;
  } else if (id == 11) {
    base *= 1. + .088 * fine + .076 * mottled;
    gloss = .35;
    sharp = 58.;
  } else {
    base *= 1. + .088 * fine + .14 * fleck.b;
    fuzz = .34;
    gloss = .115;
  }
  float facing = clamp(dot(n, eye), 0., 1.);
  float edge = 1. - facing;
  float ndl = dot(n, key);
  float shadow = shade(n, clamp(ndl, 0., 1.));
  if (id == 5 || id == 12 || id == 9) shadow = .38 + .62 * shadow;

  // Three values of the same paint. Let the tooth of the cloth break
  // the edge of the wash, with a little antialiasing on distant details.
  float stop = ndl + .055 * mottled + .011 * fine;
  float penumbra = min(.11, .014 + fwidth(ndl));
  float cheek = smoothstep(.055 - penumbra, .055 + penumbra, stop);
  float high = smoothstep(.666 - penumbra, .666 + penumbra, stop);
  float direct = .145 + .224 * smoothstep(-.53, .95, ndl) + .402 * cheek + .145 * high;
  float sun = direct * (.22 + .78 * shadow);
  vec3 lampDelta = lantern - vWorld;
  vec3 torch = lampColor * (1.0 / (1. + dot(lampDelta, lampDelta) * .000035));
  vec3 diffuse = fill * (.947 + .13 * n.y) + warm * (.54 * sun + .119);
  vec3 tint = mix(base * vec3(.89,.905,1.03), base, direct);
  vec3 c = tint * diffuse + base * vec3(.071, .04, .023) * (1. - direct);
  c += torch * (.12 + .57 * max(0.,dot(n,normalize(lampDelta)))) * (.16 + .65 * base);

  // Separate bright strokes for the leaf on pins, buckles and trim.
  float spec = pow(max(0., dot(n, normalize(eye + key))), sharp);
  float other = pow(max(0., dot(n, normalize(eye + rim))), sharp * .46);
  float margin = pow(max(0.,dot(n, rim)),2.2);
  float flare = .61 * smoothstep(.36,.44,spec) * shadow + .23 * smoothstep(.54,.67,other);
  c += warm * flare * gloss * (id == 2 ? vec3(1.,.9,.59) : vec3(1.));
  if (id == 2 || id == 10) {
    vec3 mirror = reflect(-eye,n);
    float sky = smoothstep(-.17,.03,mirror.y);
    float band = 1. - smoothstep(.04,.068,abs(-.16 - mirror.y));
    c = c * (.82 + .245 * sky) + .17 * base * band;
    c += vec3(.97,.91,.68) * (.235 * smoothstep(.93,.96,-mirror.x) * sky);
  }
  float velvet = fuzz * (.76 + .63 * fine) * edge * edge;
  float backlight = smoothstep(.24,.32,margin) * smoothstep(.39,.56,edge);
  c += vec3(1.,.805,.52) * (backlight * .145 + .064 * velvet) * (id == 6 ? .12 : 1.);
  c *= 1. - .33 * (1. - smoothstep(.01,.12,facing));
  if (id == 12) {
    // A nick left unpainted in the pupil. Bound it by the iris and
    // soften it as the actor recedes.
    vec3 paper = vec3(1.,.949,.797) * (.937 + .056 * cheek);
    float wedge = abs(iris.y + .54 * iris.x - .032) + .45 * (iris.x + .16);
    float nick = (1. - smoothstep(-aa, aa, wedge)) * (1. - smoothstep(.092,.35,aa));
    float dotLight = 1. - smoothstep(.089-aa,.089+aa,distance(iris,vec2(.36,-.4)));
    c = mix(base,c,.19);
    c = mix(c,paper,max(nick, dotLight) * (1. - smoothstep(.93,1.+aa,rad)));
  }
  if (id == 7) c = base;
  float haze = smoothstep(mist.x, mist.y, distance(vWorld, cameraPosition));
  c = mix(c, fogColor, haze * (id == 7 ? .19 : .81));
  gl_FragColor = vec4(c,1.);
}`;

export class Lighting {
  readonly uniforms = {
    weave: { value: weave() },
    depths: { value: null as Texture | null },
    sunSpace: { value: new Matrix4() },
    stepSize: { value: 1 / 1536 },
    strength: { value: 1 },
    key: { value: v(-0.52, 0.76, 0.6).normalize() },
    rim: { value: v(0.56, 0.58, -0.62).normalize() },
    warm: { value: v(1.04, 0.96, 0.84) },
    fill: { value: v(0.373, 0.356, 0.458) },
    lantern: { value: new Vector3() },
    lampColor: { value: v(0.43, 0.18, 0.04) },
    fogColor: { value: v(0.23, 0.113, 0.14) },
    mist: { value: new Vector2(930, 2200) },
  };
  readonly fabric = new ShaderMaterial({ vertexShader: vertex, fragmentShader: surface, uniforms: this.uniforms, side: DoubleSide });
  private readonly prints = new Map<Texture, ShaderMaterial>();
  print(texture: Texture) {
    let mat = this.prints.get(texture);
    if (mat) return mat;
    mat = new ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: surface,
      defines: { PRINT: 1 },
      uniforms: { ...this.uniforms, design: { value: texture } },
      side: DoubleSide,
    });
    this.prints.set(texture, mat);
    return mat;
  }
}

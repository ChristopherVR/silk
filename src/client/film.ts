import { Filter, defaultFilterVert } from 'pixi.js';

/** The projector: warm stock, grain, gate weave, dust, scratches and a soft bloom. */
const fragment = /* glsl */ `
precision highp float;
in vec2 vTextureCoord;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform highp vec4 uInputSize;
uniform highp vec4 uOutputFrame;
uniform vec4 uInputClamp;
uniform float uFrame;
uniform float uPunch;
uniform float uFade;
uniform float uDull;
uniform float uGrain;
uniform float uDark;
uniform vec3 uLight;
uniform vec4 uLamps[16];

float hash(vec2 p) {
  p = fract(p * vec2(443.897, 441.423));
  p += dot(p, p.yx + 19.19);
  return fract((p.x + p.y) * p.x);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec3 at(vec2 uv) { return texture(uTexture, clamp(uv, uInputClamp.xy, uInputClamp.zw)).rgb; }

void main() {
  vec2 px = uInputSize.zw;
  vec2 uv = vTextureCoord * uInputSize.xy / uOutputFrame.zw;
  float seed = fract(uFrame * 0.6180339);
  vec2 weave = vec2(noise(vec2(uFrame * 0.7, 1.0)), noise(vec2(uFrame * 0.7, 9.0))) - 0.5;
  weave *= uGrain;
  vec2 c = vTextureCoord + weave * px * 1.6;

  vec2 off = (uv - 0.5) * px * (1.6 + uPunch * 9.0);
  vec3 col = vec3(at(c + off).r, at(c).g, at(c - off).b);

  vec3 halo = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.7854;
    halo += at(c + vec2(cos(a), sin(a)) * px * 7.0);
  }
  col += max(halo / 8.0 - 0.62, 0.0) * 0.45;

  // The light of wherever this is, and then how little of it there is.
  col *= uLight;
  if (uDark > 0.0) {
    vec2 q = uv * vec2(uOutputFrame.z / uOutputFrame.w, 1.0);
    float lit = 0.0;
    float warm = 0.0;
    for (int i = 0; i < 16; i++) {
      vec4 l = uLamps[i];
      if (l.z <= 0.0) continue;
      float d = length((q - l.xy) * vec2(1.0, 1.32)) / l.z;
      float k = smoothstep(1.0, 0.25, d + (noise(vec2(uFrame * 0.21, float(i) * 7.0)) - 0.5) * 0.05);
      lit = max(lit, k);
      warm = max(warm, k * l.w);
    }
    col *= mix(vec3(1.0), mix(vec3(0.13, 0.15, 0.26), vec3(1.0), lit), uDark);
    col *= mix(vec3(1.0), vec3(1.16, 1.0, 0.76), warm * uDark);
  }

  float lum = dot(col, vec3(0.3, 0.59, 0.11));
  col = mix(vec3(lum), col, 0.92 - uDull * 0.34);
  col = col * vec3(1.04, 0.985, 0.88) + vec3(0.030, 0.018, 0.012);

  float grain = hash(uv * vec2(911.0, 733.0) + seed * 7.0) - 0.5;
  float blotch = noise(uv * 7.0 + seed * 40.0) - 0.5;
  col += (grain * 0.085 + blotch * 0.022) * uGrain;

  float lane = floor(uFrame / 9.0);
  float sx = hash(vec2(lane, 3.7));
  float scratch = smoothstep(0.0011, 0.0, abs(uv.x - sx - (noise(vec2(uv.y * 5.0, lane)) - 0.5) * 0.004));
  col += uGrain * scratch * 0.13 * step(0.62, hash(vec2(lane, 8.1)));
  vec2 speck = vec2(hash(vec2(uFrame, 1.3)), hash(vec2(uFrame, 5.9)));
  vec2 d = (uv - speck) * vec2(uOutputFrame.z / uOutputFrame.w, 1.0);
  col *= 1.0 - uGrain * 0.75 * smoothstep(0.0055, 0.003, length(d) + noise(uv * 300.0) * 0.003) * step(0.55, seed);

  vec2 v = (uv - 0.5) * vec2(1.05, 1.0);
  col *= 1.0 - smoothstep(0.32, 0.86, length(v)) * 0.72;
  col *= 1.0 - uGrain * 0.015 + uGrain * 0.03 * hash(vec2(uFrame, 2.0));
  finalColor = vec4(mix(col, vec3(lum * 0.62, lum * 0.5, lum * 0.42), uFade), 1.0);
}`;

export interface FilmUniforms {
  /** Advances 24 times a second; everything jitters on it. */
  uFrame: number;
  /** 0..1, lens split on heavy impacts. */
  uPunch: number;
  /** 0..1, drain the colour (party wipe). */
  uFade: number;
  /** 0..1, the grey that lifts when a zone's thread is freed. */
  uDull: number;
  /** 1 = full projector, 0 = clean. */
  uGrain: number;
  /** 0..1, how dark it is away from any lamp. */
  uDark: number;
  /** What the light here does to each colour. */
  uLight: Float32Array;
  /** Sixteen lamps: across and down in screen heights, how far they reach, how warm. */
  uLamps: Float32Array;
}

export function createFilm(): { filter: Filter; uniforms: FilmUniforms } {
  const filter = Filter.from({
    gl: { vertex: defaultFilterVert, fragment, name: 'film' },
    resources: {
      film: {
        uFrame: { value: 0, type: 'f32' },
        uPunch: { value: 0, type: 'f32' },
        uFade: { value: 0, type: 'f32' },
        uDull: { value: 0, type: 'f32' },
        uGrain: { value: 1, type: 'f32' },
        uDark: { value: 0, type: 'f32' },
        uLight: { value: new Float32Array([1, 1, 1]), type: 'vec3<f32>' },
        uLamps: { value: new Float32Array(64), type: 'vec4<f32>', size: 16 },
      },
    },
  });
  return { filter, uniforms: (filter.resources as { film: { uniforms: FilmUniforms } }).film.uniforms };
}

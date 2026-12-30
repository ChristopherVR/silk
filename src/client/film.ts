import { Filter, defaultFilterVert } from 'pixi.js';

/** A slip of warm light around the hero's actual outline, even when
 * both coats have the same colour. Only the occluded copy uses it. */
export function createRim() {
  const rim = /* glsl */ `
precision highp float;
in vec2 vTextureCoord;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform vec4 uInputSize;
uniform vec4 uInputClamp;

void main() {
  vec4 centre = texture(uTexture, vTextureCoord);
  float edge = centre.a;
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.785398163;
    vec2 p = vTextureCoord + 2.1 * uInputSize.zw * vec2(cos(a), sin(a));
    edge = max(edge, texture(uTexture, clamp(p, uInputClamp.xy, uInputClamp.zw)).a);
  }
  finalColor = centre + vec4(1.0, .876, .57, 1.0) * (edge - centre.a);
}`;
  return Filter.from({ gl: { vertex: defaultFilterVert, fragment: rim, name: 'hero-rim' }, padding: 3, resolution: 'inherit' });
}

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
  vec2 c = vTextureCoord + weave * px * 0.65;

  vec2 off = (uv - 0.5) * px * (0.45 + uPunch * 7.0);
  vec3 col = vec3(at(c + off).r, at(c).g, at(c - off).b);

  vec3 halo = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.7854;
    halo += at(c + vec2(cos(a), sin(a)) * px * 7.0);
  }
  // A shallow lens: the top and foot of the picture go a little soft, like a photographed model.
  col = mix(col, halo / 8.0, smoothstep(0.35, 0.53, abs(uv.y - 0.52)) * 0.42);
  col += max(halo / 8.0 - 0.71, 0.0) * 0.39;

  float lum = dot(col, vec3(0.3, 0.59, 0.11));
  col = mix(vec3(lum), col, 1.09 - uDull * 0.23);
  // Cool shadow, honey-coloured highlight. Preserve the contrast in the ink.
  col = col * vec3(1.055, 1.022, 0.98) + vec3(-0.009, -0.004, 0.013);
  col += vec3(0.05, 0.016, -0.027) * smoothstep(0.5, 0.95, lum);

  float grain = hash(uv * vec2(911.0, 733.0) + seed * 7.0) - 0.5;
  float blotch = noise(uv * 7.0 + seed * 40.0) - 0.5;
  col += (grain * 0.044 + blotch * 0.012) * uGrain;

  float lane = floor(uFrame / 9.0);
  float sx = hash(vec2(lane, 3.7));
  float scratch = smoothstep(0.0011, 0.0, abs(uv.x - sx - (noise(vec2(uv.y * 5.0, lane)) - 0.5) * 0.004));
  col += uGrain * scratch * 0.06 * step(0.8, hash(vec2(lane, 8.1)));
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
      },
    },
  });
  return { filter, uniforms: (filter.resources as { film: { uniforms: FilmUniforms } }).film.uniforms };
}

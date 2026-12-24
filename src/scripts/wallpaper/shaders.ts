/**
 * The GPU code. The picture is Blumey's (github.com/parthgu/blumey,
 * site/src/gradient/shaders.ts). Opening around the name is this page's own.
 */
import { LAYERS } from "./flow";

const header = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
`;

/** One triangle that covers the whole canvas. */
export const vertexShader = `${header}
void main() {
  vec2 uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`;

const noise = `
uint scramble(uint x) {
  x ^= x >> 16; x *= 0x21f0aaadu;
  x ^= x >> 15; x *= 0x735a2d97u;
  return x ^ (x >> 15);
}

float corner(ivec3 cell, vec3 toPoint) {
  uvec3 c = uvec3(cell & 255);
  uint h = scramble(c.x | (c.y << 8) | (c.z << 16));
  vec3 g = vec3(h & 1023u, (h >> 10) & 1023u, (h >> 20) & 1023u) / 511.5 - 1.0;
  return dot(g, toPoint);
}

// Smooth random hills, roughly -1 to 1. Repeats every 256 cells.
float hills(vec3 q, ivec3 cell) {
  vec3 whole = floor(q), f = q - whole;
  ivec3 i = ivec3(whole) + cell;
  vec3 s = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec4 low, high;
  for (int k = 0; k < 4; k++) {
    ivec3 o = ivec3(k & 1, k >> 1, 0);
    low[k] = corner(i + o, f - vec3(o));
    o.z = 1;
    high[k] = corner(i + o, f - vec3(o));
  }
  vec4 z = mix(low, high, s.z);
  vec2 y = mix(z.xy, z.zw, s.y);
  return mix(y.x, y.y, s.x) * 1.5;
}`;

/** The colours, drawn small. The first row is the top of the picture. */
export const fieldShader = `${header}
uniform vec2 size;
uniform mat2 stretch;
uniform vec4 boundaries;
uniform vec4 crispness;
uniform vec3 fractions[${LAYERS}];
uniform ivec3 cells[${LAYERS}];
uniform vec2 extent;
uniform vec2 tilt;
uniform float bands;
uniform float flow;
uniform float softness;
uniform sampler2D palette;
out vec4 color;
${noise}

float hills(vec2 p, int layer) {
  return hills(vec3(p, 0.0) + fractions[layer], cells[layer]);
}

void main() {
  vec2 p = (gl_FragCoord.xy / size - 0.5) * extent;
  vec2 s = stretch * p;

  // Bend space, then bend it again by the result, the way ink folds.
  vec2 a = vec2(hills(s * 0.9, 0), hills(s * 0.9, 1));
  vec2 q = s + a * 0.60 * flow;
  vec2 b = vec2(hills(q * 1.15, 2), hills(q * 1.15, 3));
  vec2 r = q + b * 0.46 * flow;

  float height = hills(r * 0.85, 4) * 1.15 + dot(p + 0.45 * b, tilt) * 0.85;
  // Spread the heights evenly, so each colour covers its share.
  float x = 0.5 + 0.5 * tanh(height * 1.55);

  // Edges range from tight folds to smoke, and change along their length.
  float smoke = smoothstep(-0.45, 0.55, hills(q * 0.8 + 3.7, 5));
  float width = mix(0.035, 0.20, smoke) * softness;

  float position = 0.0, rim = 0.0;
  for (int k = 0; k < int(bands); k++) {
    float d = (x - boundaries[k]) * crispness[k] / width;
    position += smoothstep(-1.0, 1.0, d);
    // Light on the near side of an edge, deep on the far side.
    rim -= d * exp(-0.5 * d * d);
  }
  float shade = rim * 0.75 + hills(r * 0.9 + 1.3, 6) * 0.9;

  vec2 at = vec2(position / bands, 0.5 + 0.5 * clamp(shade, -1.0, 1.0));
  vec2 entries = vec2(textureSize(palette, 0));
  color = vec4(texture(palette, (at * (entries - 1.0) + 0.5) / entries).rgb, 1.0);
}`;

/** The picture at full size and the right way up, as far out from the name as the page has opened. */
export const pageShader = `${header}
uniform vec2 size;
uniform vec3 name;
uniform float em;
uniform float reach;
uniform float waves;
uniform float edge;
uniform float clock;
uniform bool whole;
uniform float grain;
uniform sampler2D field;
out vec4 color;
${noise}

// How open the page is at a point, from 0 to 1.
float opening(vec2 at) {
  // How far this is from the line of the name, and which way.
  vec2 from = at - name.xy;
  float away = length(vec2(max(abs(from.x) - name.z, 0.0), from.y));
  float near = away + 2.0 * em;
  float far = log(near / em);
  vec2 way = from / near;

  // The page opens the way something poured spreads: ahead in some directions, behind in
  // others. The noise is laid out by direction and by how many times further out it is,
  // not by pixels, so there are always a few big waves around the edge, and they grow with
  // it. The ways turn a little as they go out, and then bend, so that no wave runs straight.
  way *= mat2(cos(0.25 * far), -sin(0.25 * far), sin(0.25 * far), cos(0.25 * far));
  vec3 p = vec3(way * 0.8, 0.5 * far - 0.4 * clock);
  way += 0.3 * vec2(hills(p, ivec3(170, 44, 19)), hills(p, ivec3(6, 83, 101)));
  // Flattened at the top, for round heads. Smaller by the name, to keep to its shape.
  float wave = tanh(1.8 * hills(vec3(way * 1.6, 0.45 * far - 0.3 * clock), ivec3(61, 130, 5)));
  wave *= mix(0.45, 1.0, smoothstep(1.0, 5.0, away / em));

  // And the edge itself is soft.
  return smoothstep(0.0, edge, reach * exp(waves * wave) - away);
}

void main() {
  vec2 at = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  // Bicubic scaling in four samples. Plain linear scaling shows a faint grid.
  vec2 cells = vec2(textureSize(field, 0));
  vec2 t = at / size * cells - 0.5;
  vec2 f = fract(t);
  t -= f;
  vec2 f2 = f * f, f3 = f2 * f;
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0;
  vec2 w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
  vec2 w3 = f3 / 6.0;
  vec2 w2 = 1.0 - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3;
  vec2 h0 = (t - 0.5 + w1 / g0) / cells, h1 = (t + 1.5 + w3 / g1) / cells;
  vec3 smoothed =
    g0.y * (g0.x * texture(field, h0).rgb + g1.x * texture(field, vec2(h1.x, h0.y)).rgb) +
    g1.y * (g0.x * texture(field, vec2(h0.x, h1.y)).rgb + g1.x * texture(field, h1).rgb);

  // Grain stays put: moving grain reads as video noise. The one-step dither hides
  // banding even where there is no grain.
  uvec2 pixel = uvec2(at);
  uint h = scramble(pixel.x + scramble(pixel.y));
  float noise = float(h & 0xffffu) / 65535.0 + float(h >> 16) / 65535.0 - 1.0;
  float open = whole ? 1.0 : opening(at);
  color = vec4((smoothed + noise * (grain + 1.0 / 255.0)) * open, open);
}`;

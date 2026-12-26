import * as THREE from 'three';
import { CORNERS, noise } from './data.js';

const mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rgb = (hex) => new THREE.Color(hex).toArray();
export const PARCHMENT = '#d9c7a0';
const LIFT = 0.85; // world units per 1,000 m
export const metresAt = (y) => 95 + ((y - 0.04) * 1000) / LIFT;
const C = {
  grass: rgb('#94b45f'), forest: rgb('#6f9350'), plains: rgb('#b9ad58'), alpine: rgb('#8f9a68'), high: rgb('#a9a89a'),
  water: rgb('#3f7f9f'), rock: rgb('#8a8177'), snow: rgb('#f3f5f7'), town: rgb('#a89c80'), paper: rgb(PARCHMENT),
};

const baseColor = (t) => {
  let c = t.base === 4 ? C.water : t.base === 3 ? C.high : t.base === 2 ? C.alpine : t.base === 1 ? C.plains : t.cover === 2 ? C.forest : C.grass;
  if (t.home && t.built > 25 && t.base < 2) c = c.map((v, i) => mix(v, C.town[i], 0.6));
  if (t.home) return c;
  const f = 0.35 + 0.65 * Math.min(1, t.ring / 6);
  return c.map((v, i) => mix(v, C.paper[i], f));
};

/** Builds height lookup tables. Heights agree on every shared hex edge, so neighbours always meet. */
export function shapeTerrain(map) {
  const riverEdges = new Set();
  for (const r of map.rivers) for (let i = 0; i + 5 < r.path.length; i += 3) {
    const a = r.path.slice(i, i + 3), b = r.path.slice(i + 3, i + 6);
    riverEdges.add(a + '|' + b).add(b + '|' + a);
  }
  // Corner names as in the build script: [0 = north | 1 = south, q, r].
  const names = ({ q, r }) => [[1, q + 1, r - 1], [0, q, r + 1], [1, q, r], [0, q - 1, r + 1], [1, q, r - 1], [0, q, r]].map(String);

  for (const t of map.tiles) {
    const fade = t.home ? 1 : Math.max(0, 1 - t.ring / 6), rise = (t.max - t.mean) / 1000;
    t.base0 = 0.04 + Math.max(0, (t.mean - 95) / 1000) * LIFT * fade;
    t.amp0 = t.base === 4 ? 0 : (t.shape === 2 ? Math.min(1.15, Math.max(0.6, rise * 1.35)) : t.shape === 1 ? Math.min(0.34, Math.max(0.1, rise * 0.62)) : 0.02) * fade;
    if (t.pop > 3000) t.amp0 *= 0.35;
    t.color = baseColor(t);
    const n = names(t);
    t.wet = n.map((c, i) => riverEdges.has(c + '|' + n[(i + 1) % 6]));
  }
  const riverBetween = (a, b) => { const d = a.near.indexOf(b); return d >= 0 && a.wet[d]; };
  for (const t of map.tiles) {
    t.cb = []; t.ca = []; t.ma = []; t.cc = []; t.mc = [];
    for (let i = 0; i < 6; i++) {
      const a = t.near[(i + 5) % 6], b = t.near[i], trio = [t, a, b].filter(Boolean), rim = trio.length < 3;
      const border = trio.some((n) => n.home !== t.home);
      const river = t.wet[i] || t.wet[(i + 5) % 6] || (a && b && riverBetween(a, b));
      t.cb[i] = rim ? 0 : (t.base0 + a.base0 + b.base0) / 3;
      t.ca[i] = rim || border || river ? 0 : Math.min(t.amp0, a.amp0, b.amp0) * 0.6;
      t.cc[i] = [0, 1, 2].map((k) => trio.reduce((s, n) => s + n.color[k], 0) / trio.length);
      t.ma[i] = !b || b.home !== t.home || t.wet[i] ? 0 : Math.min(t.amp0, b.amp0) * 0.65;
      t.mc[i] = b ? t.color.map((v, k) => (v + b.color[k]) / 2) : C.paper;
    }
  }

  // Splits a hex into 12 triangles: centre, corner, edge middle.
  const locate = (t, x, z) => {
    const dx = x - t.x, dz = z - t.z;
    const ang = ((Math.atan2(dz, dx) * 180) / Math.PI + 390) % 360, s = Math.floor(ang / 60) % 6, c = ang - s * 60 < 30 ? s : (s + 1) % 6;
    const p = CORNERS[c], a = CORNERS[s], b = CORNERS[(s + 1) % 6], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    const det = p[0] * mz - mx * p[1], wc = (dx * mz - mx * dz) / det, wm = (p[0] * dz - dx * p[1]) / det;
    return [s, c, wc, wm, 1 - wc - wm];
  };
  const height = (x, z, t = map.at(x, z)) => {
    if (!t) return 0;
    const [s, c, wc, wm, w0] = locate(t, x, z);
    const base = w0 * t.base0 + wc * t.cb[c] + (wm * (t.cb[s] + t.cb[(s + 1) % 6])) / 2;
    const amp = w0 * t.amp0 + wc * t.ca[c] + wm * t.ma[s];
    if (amp <= 0) return base;
    return base + amp * mix(0.35 + noise(x * 3.1, z * 3.1) * 0.85, 1.05 - Math.abs(noise(x * 4.2 + 9, z * 4.2) * 2 - 1) * 0.75, step(0.3, 0.6, amp));
  };
  return { height, locate };
}

export function buildTerrain(map, shape, detail) {
  let vertices = 0, triangles = 0;
  for (const t of map.tiles) { const n = t.home ? detail : 2; vertices += 1 + 3 * n * (n + 1); triangles += 6 * n * n; }
  const pos = new Float32Array(vertices * 3), nor = new Float32Array(vertices * 3), col = new Float32Array(vertices * 3), info = new Float32Array(vertices * 3);
  const idx = new Uint32Array(triangles * 3), E = 0.035;
  let v = 0, f = 0;
  for (const t of map.tiles) {
    const n = t.home ? detail : 2, start = v;
    const vertex = (dx, dz, edge) => {
      // Sample a hair inside so rounding never lands in the neighbour.
      const x = t.x + dx, z = t.z + dz, sx = t.x + dx * 0.9999, sz = t.z + dz * 0.9999, y = shape.height(sx, sz, t);
      const hx = shape.height(x + E, z) - shape.height(x - E, z), hz = shape.height(x, z + E) - shape.height(x, z - E), len = Math.hypot(hx, 2 * E, hz);
      pos.set([x, y, z], v * 3);
      nor.set([-hx / len, (2 * E) / len, -hz / len], v * 3);
      const [s, c, wc, wm] = shape.locate(t, sx, sz), w = edge ? step(0.45, 1, edge) * 0.95 : 0, sum = wc + wm || 1;
      let paint = t.color.map((a, k) => mix(a, (t.cc[c][k] * wc + t.mc[s][k] * wm) / sum, w));
      if (t.base !== 4 && t.home) {
        const slope = 1 - (2 * E) / len, metres = metresAt(y), r = noise(x * 6, z * 6);
        const rock = step(0.12, 0.4, slope) * step(700, 1300, metres), snow = step(1850, 2150, metres + r * 300 - slope * 200);
        paint = paint.map((a, k) => mix(mix(a, C.rock[k], rock), C.snow[k], snow) * (0.93 + r * 0.12));
      }
      col.set(paint, v * 3);
      info.set([t.i, edge, t.home && t.base === 1 && t.pop < 9000 ? Math.min(1, t.crop / 70) : 0], v * 3);
      v++;
    };
    vertex(0, 0, 0);
    for (let ring = 1; ring <= n; ring++) for (let s = 0; s < 6; s++) for (let k = 0; k < ring; k++) {
      const a = CORNERS[s], b = CORNERS[(s + 1) % 6], u = ring / n;
      vertex(mix(a[0], b[0], k / ring) * u, mix(a[1], b[1], k / ring) * u, u);
    }
    const at = (ring, i) => (ring === 0 ? start : start + 1 + 3 * ring * (ring - 1) + (i % (6 * ring)));
    for (let ring = 1; ring <= n; ring++) for (let s = 0; s < 6; s++) for (let k = 0; k < ring; k++) {
      const o = s * ring + k, i = s * (ring - 1) + k;
      idx.set([at(ring, o), at(ring - 1, i), at(ring, o + 1)], f); f += 3;
      if (k < ring - 1) { idx.set([at(ring - 1, i), at(ring - 1, i + 1), at(ring, o + 1)], f); f += 3; }
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, array] of Object.entries({ position: pos, normal: nor, color: col, info })) g.setAttribute(name, new THREE.BufferAttribute(array, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));

  // One texel per tile: lens colours change without touching the geometry.
  const side = 128, lens = new THREE.DataTexture(new Uint8Array(side * side * 4), side, side);
  lens.colorSpace = THREE.SRGBColorSpace;
  lens.needsUpdate = true;
  const uniforms = { lensMap: { value: lens }, lensOn: { value: 0 }, gridOn: { value: 0.28 }, gridWidth: { value: 0.03 } };
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 info; varying vec3 vInfo; varying vec2 vGround; flat varying float vTile;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvInfo = info; vTile = info.x; vGround = position.xz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vInfo; varying vec2 vGround; flat varying float vTile;
        uniform sampler2D lensMap; uniform float lensOn, gridOn, gridWidth;
        float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        // Patchwork of long narrow fields.
        vec2 block = floor(vGround * 2.3);
        float turn = h21(block) * 3.14;
        vec2 f = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * vGround * vec2(5.0, 5.0);
        f.y *= 2.4;
        float k = h21(floor(f) + block * 7.0);
        vec3 field = k < 0.3 ? vec3(0.62, 0.50, 0.16) : k < 0.55 ? vec3(0.42, 0.47, 0.13) : k < 0.8 ? vec3(0.70, 0.60, 0.25) : vec3(0.33, 0.24, 0.12);
        diffuseColor.rgb = mix(diffuseColor.rgb, field, vInfo.z * 0.62 * (1.0 - smoothstep(0.8, 1.0, vInfo.y)));
        int tileId = int(vTile + 0.5);
        vec4 lens = texelFetch(lensMap, ivec2(tileId % 128, tileId / 128), 0);
        diffuseColor.rgb = mix(diffuseColor.rgb, lens.rgb, lensOn * lens.a);
        float line = smoothstep(1.0 - gridWidth, 1.0 - gridWidth * 0.35, vInfo.y);
        diffuseColor.rgb *= 1.0 - line * gridOn;`);
  };
  const mesh = new THREE.Mesh(g, material);
  mesh.receiveShadow = true;
  return { mesh, uniforms, lens, side };
}

// Everything that stands on the terrain: rivers, roads, borders, trees, houses, landmarks.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CORNERS, SIZE, center, hash, key } from './data.js';
import { metresAt } from './terrain.js';

export const REGION_COLORS = ['#c9423a', '#e39a2d', '#6fa03c', '#e3cf4f', '#3f86c4', '#8a62b8', '#2fa39a', '#d8659a', '#8c6d46', '#5c74c4', '#b7b23c', '#4fa36c', '#b5533c', '#9a4f86'];

const random = (seed) => { let i = 0; return () => hash(seed, ++i * 7919); };
const rgba = (hex, a = 1) => [...new THREE.Color(hex).toArray(), a];
const flat = () => ({ pos: [], col: [], idx: [] });

function ribbon(out, pts, width, lift, height, color) {
  const start = out.pos.length / 3;
  pts.forEach(([x, z], i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = (-(b[1] - a[1]) / l) * width, nz = ((b[0] - a[0]) / l) * width;
    const y = Math.max(height(x, z), height(x + nx, z + nz), height(x - nx, z - nz)) + lift;
    out.pos.push(x + nx, y, z + nz, x - nx, y, z - nz);
    out.col.push(...color, ...color);
    if (i) { const o = start + i * 2; out.idx.push(o - 2, o, o - 1, o - 1, o, o + 1); }
  });
}

function ribbonMesh({ pos, col, idx }, { transparent = false, order = 1, lit = true } = {}) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setIndex(idx);
  const Material = lit ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial;
  const mesh = new THREE.Mesh(g, new Material({ vertexColors: true, transparent, depthWrite: !transparent, side: lit ? THREE.FrontSide : THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -order * 2, polygonOffsetUnits: -order * 4 }));
  mesh.renderOrder = order;
  mesh.receiveShadow = lit;
  return mesh;
}

function smooth(pts, times = 2) {
  for (let k = 0; k < times; k++) {
    const out = [pts[0]];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    out.push(pts.at(-1));
    pts = out;
  }
  return pts;
}

export function buildRivers(map, height) {
  const out = flat();
  for (const r of map.rivers) {
    const pts = [];
    for (let i = 0; i < r.path.length; i += 3) {
      const [s, q, row] = r.path.slice(i, i + 3), [x, z] = center(q, row);
      pts.push([x, z + (s ? SIZE : -SIZE)]);
    }
    const inside = pts.filter(([x, z]) => [0.01, -0.01].some((d) => (map.at(x, z + d)?.ring ?? 9) < 3));
    if (inside.length > 1) ribbon(out, smooth(inside), [0, 0.032, 0.05, 0.085][r.width], 0.014, height, rgba('#4a8fb5'));
  }
  return ribbonMesh(out);
}

export function buildRoads(map, height) {
  const styles = { road: [0.014, '#a58f6a', 0.013], rail: [0.012, '#4b4038', 0.016], motorway: [0.028, '#ecdfc3', 0.02] };
  const group = new THREE.Group();
  let order = 2;
  for (const [type, [width, color, lift]] of Object.entries(styles)) {
    const nodes = new Map(), node = (q, r) => {
      const k = key(q, r);
      if (!nodes.has(k)) nodes.set(k, { p: center(q, r), links: [] });
      return nodes.get(k);
    };
    for (const [q1, r1, q2, r2] of map.roads[type]) { const a = node(q1, r1), b = node(q2, r2); a.links.push(b); b.links.push(a); }
    // A road that runs along a hex boundary zigzags between centres. Relaxing the nodes straightens it.
    for (let pass = 0; pass < 3; pass++) {
      for (const n of nodes.values()) {
        const k = n.links.length;
        n.next = k < 2 ? n.p : [0, 1].map((i) => n.p[i] * 0.5 + (n.links.reduce((s, l) => s + l.p[i], 0) / k) * 0.5);
      }
      for (const n of nodes.values()) n.p = n.next;
    }
    const out = flat(), side = type === 'rail' ? 0.075 : type === 'road' ? -0.03 : 0;
    const mid = (a, b) => [(a.p[0] + b.p[0]) / 2, (a.p[1] + b.p[1]) / 2];
    const draw = (from, via, to) => ribbon(out, Array.from({ length: 9 }, (_, i) => {
      const t = i / 8, u = 1 - t;
      return [0, 1].map((k) => u * u * from[k] + 2 * u * t * via[k] + t * t * to[k] + side);
    }), width, lift, height, rgba(color));
    for (const n of nodes.values()) {
      if (n.links.length === 2) draw(mid(n, n.links[0]), n.p, mid(n, n.links[1]));
      else for (const l of n.links) { const m = mid(n, l); draw(n.p, [(n.p[0] + m[0]) / 2, (n.p[1] + m[1]) / 2], m); }
    }
    group.add(ribbonMesh(out, { order: order++ }));
  }
  return group;
}

// A band that follows one hex edge, from distance d0 to d1 inside it.
function edgeBand(out, t, i, height, d0, d1, c0, c1, lift, steps = 5) {
  const a = CORNERS[i], b = CORNERS[(i + 1) % 6], start = out.pos.length / 3;
  for (let s = 0; s <= steps; s++) for (const [d, c] of [[d0, c0], [d1, c1]]) {
    const u = s / steps, x = t.x + (a[0] + (b[0] - a[0]) * u) * (1 - d), z = t.z + (a[1] + (b[1] - a[1]) * u) * (1 - d);
    out.pos.push(x, height(x, z, t) + lift, z);
    out.col.push(...c);
  }
  for (let s = 0; s < steps; s++) { const o = start + s * 2; out.idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
}

/** Coloured bands on the inner side of every edge where the owner changes. */
export function buildBorders(map, height, owner, color, inset = 0.24) {
  const out = flat();
  for (const t of map.tiles) if (t.home) for (let i = 0; i < 6; i++) {
    const n = t.near[i];
    if (n && owner(n) === owner(t)) continue;
    const c = color(t);
    edgeBand(out, t, i, height, 0.01, 0.07, rgba(c), rgba(c), 0.022);
    edgeBand(out, t, i, height, 0.07, inset, rgba(c, 0.5), rgba(c, 0), 0.022);
  }
  return ribbonMesh(out, { transparent: true, order: 5, lit: false });
}

export function hexOutline(t, height, color, width = 0.07) {
  const out = flat();
  for (let i = 0; i < 6; i++) edgeBand(out, t, i, height, 0.01, width, rgba(color), rgba(color), 0.03, 6);
  const m = ribbonMesh(out, { transparent: true, order: 8, lit: false });
  m.material.depthTest = false;
  return m;
}

// --- Small models, painted with vertex colours ---
function paint(g, hex) {
  g = g.index ? g.toNonIndexed() : g;
  g.deleteAttribute('uv');
  const c = new THREE.Color(hex).toArray();
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count * 3 }, (_, i) => c[i % 3]), 3));
  g.computeVertexNormals();
  return g;
}
const box = (w, h, d, hex, x = 0, y = 0, z = 0) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), hex);
const cone = (r, h, n, hex, x = 0, y = 0, z = 0) => paint(new THREE.ConeGeometry(r, h, n).translate(x, y + h / 2, z), hex);
const tube = (top, bottom, h, n, hex, x = 0, y = 0, z = 0) => paint(new THREE.CylinderGeometry(top, bottom, h, n).translate(x, y + h / 2, z), hex);
function roof(w, h, d, hex, y, x = 0, z = 0) {
  const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
  return paint(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2).translate(x, y, z), hex);
}
const coolingTower = (x, z) => paint(new THREE.LatheGeometry([[0.055, 0], [0.042, 0.06], [0.034, 0.11], [0.038, 0.15]].map((p) => new THREE.Vector2(...p)), 12).translate(x, 0, z), '#e8e4da');

const MODELS = {
  conifer: () => [cone(0.034, 0.075, 5, '#2f5b3c', 0, 0.012), cone(0.024, 0.06, 5, '#3b6b45', 0, 0.05)],
  broadleaf: () => [tube(0.005, 0.007, 0.03, 4, '#5e4630'), paint(new THREE.IcosahedronGeometry(0.034, 0).translate(0, 0.052, 0), '#54803a')],
  house: () => [box(0.056, 0.03, 0.036, '#f1e6cf'), roof(0.06, 0.024, 0.044, '#b5523a', 0.03)],
  // Panel housing estate block
  block: () => [box(0.085, 0.085, 0.032, '#d8d3c6'), ...[0.022, 0.044, 0.066].map((y) => box(0.086, 0.008, 0.033, '#a9b7bd', 0, y))],
  chapel: () => [box(0.07, 0.04, 0.04, '#f6efe0'), roof(0.074, 0.03, 0.05, '#8d4433', 0.04), box(0.026, 0.085, 0.026, '#f6efe0', 0.045), cone(0.022, 0.05, 4, '#5a6b62', 0.045, 0.085)],
  castle: () => [
    tube(0.13, 0.17, 0.06, 7, '#8a8177'), box(0.13, 0.08, 0.09, '#e2d3b2', 0, 0.06), roof(0.136, 0.045, 0.1, '#a34a35', 0.14),
    ...[[-0.08, -0.055, 0], [0.08, -0.055, 0.05], [-0.08, 0.055, 0], [0.08, 0.055, 0.05]].flatMap(([x, z, h]) => [tube(0.024, 0.026, 0.12 + h, 7, '#d3c29c', x, 0.05, z), cone(0.032, 0.055, 7, '#8d3f2f', x, 0.17 + h, z)]),
  ],
  church: () => [box(0.11, 0.05, 0.07, '#6b4a30'), roof(0.12, 0.06, 0.09, '#4a3222', 0.05), box(0.04, 0.13, 0.04, '#6b4a30', 0.065), cone(0.038, 0.07, 4, '#3d2a1d', 0.065, 0.13)],
  power: () => [coolingTower(-0.09, 0), coolingTower(0.02, -0.07), coolingTower(0.05, 0.07), box(0.1, 0.05, 0.06, '#b9c3c4', 0.13)],
  factory: () => [box(0.2, 0.05, 0.12, '#c4c9c8'), ...[-0.06, 0, 0.06].map((x) => roof(0.12, 0.03, 0.058, '#6f8791', 0.05, 0, x).rotateY(Math.PI / 2)), tube(0.011, 0.014, 0.17, 7, '#a8513d', 0.12, 0, 0.05), tube(0.011, 0.014, 0.14, 7, '#a8513d', 0.12, 0, 0)],
  airport: () => [box(0.4, 0.006, 0.05, '#5b5d5f'), box(0.34, 0.002, 0.006, '#f4f0e4', 0, 0.006), box(0.1, 0.03, 0.05, '#dfe5e6', 0, 0, -0.07), tube(0.012, 0.012, 0.08, 6, '#f1eee2', 0.09, 0, -0.07), tube(0.022, 0.016, 0.02, 6, '#4c7388', 0.09, 0.08, -0.07)],
  culture: () => [tube(0.075, 0.085, 0.02, 8, '#cfc5ae'), tube(0.055, 0.06, 0.02, 8, '#e6dcc4', 0, 0.02), box(0.022, 0.15, 0.022, '#efe7d3', 0, 0.04), cone(0.018, 0.03, 4, '#c7a24b', 0, 0.19)],
};
MODELS.unesco = MODELS.culture;

export function buildProps(map, height, density) {
  const spots = {};
  const put = (kind, x, z, scale, turn, tint = 1) => (spots[kind] ??= []).push([x, height(x, z) - 0.004, z, scale, turn, tint]);
  for (const t of map.tiles) {
    if (!t.home || t.base === 4) continue;
    const rnd = random(key(t.q, t.r)), taken = [], free = (x, z) => !taken.some((s) => Math.hypot(s[0] - x, s[1] - z) < s[2]);
    const mark = t.landmarks.find((l) => MODELS[l.type] && !/jask|pral/i.test(l.sk));
    if (mark) {
      const kind = /hrad/i.test(mark.sk) ? 'castle' : mark.type;
      let spot = [t.x, t.z + 0.2];
      // Castles take the highest ground nearby.
      if (kind === 'castle') for (let i = 0; i < 24; i++) {
        const x = t.x + (rnd() - 0.5) * 0.5, z = t.z + (rnd() - 0.5) * 0.5;
        if (height(x, z) > height(...spot)) spot = [x, z];
      }
      put(kind, ...spot, 1.25, 0.4);
      taken.push([...spot, 0.24]);
    }
    const p = t.pop, homes = p < 150 ? 0 : p < 600 ? 2 : p < 1500 ? 4 : p < 4000 ? 7 : p < 10000 ? 13 : p < 25000 ? 22 : 32;
    const spread = 0.09 + 0.31 * Math.sqrt(homes / 32), blocks = p < 4000 ? 0 : p < 12000 ? 0.15 : p < 30000 ? 0.4 : 0.62;
    if (homes > 2 && t.counts[0] && free(t.x, t.z)) { put('chapel', t.x, t.z, 1, rnd() * 3); taken.push([t.x, t.z, 0.06]); }
    for (let i = 0, tries = 0; i < homes && tries < homes * 8; tries++) {
      const a = rnd() * 6.283, d = Math.sqrt(rnd()) * spread, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d;
      if (!free(x, z)) continue;
      const tall = rnd() < blocks;
      put(tall ? 'block' : 'house', x, z, tall ? 0.8 + rnd() * 0.7 : 0.85 + rnd() * 0.35, rnd() * 3.14, 0.86 + rnd() * 0.2);
      taken.push([x, z, tall ? 0.075 : 0.062]);
      i++;
    }
    const trees = Math.round((t.shape === 2 ? t.cover * 5 : t.forest > 15 ? 2 + (t.forest / 100) * 15 : t.forest / 8) * density);
    for (let i = 0; i < trees; i++) {
      const x = t.x + (rnd() - 0.5) * 0.94, z = t.z + (rnd() - 0.5) * 1.1;
      if (map.at(x, z) !== t || !free(x, z) || (t.rivers.length && Math.hypot(x - t.x, z - t.z) > 0.42)) continue;
      const metres = metresAt(height(x, z));
      if (metres < 1650) put(rnd() < (metres - 450) / 600 ? 'conifer' : 'broadleaf', x, z, 0.8 + rnd() * 0.6, rnd() * 6, 0.82 + rnd() * 0.36);
    }
  }
  const group = new THREE.Group(), trees = new THREE.Group();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), size = new THREE.Vector3(), c = new THREE.Color();
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  for (const [kind, list] of Object.entries(spots)) {
    const mesh = new THREE.InstancedMesh(mergeGeometries(MODELS[kind]()), material, list.length);
    list.forEach(([x, y, z, s, turn, tint], i) => {
      mesh.setMatrixAt(i, m.compose(at.set(x, y, z), q.setFromAxisAngle(up, turn), size.setScalar(s)));
      mesh.setColorAt(i, c.setScalar(tint));
    });
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    (kind === 'conifer' || kind === 'broadleaf' ? trees : group).add(mesh);
  }
  return { group, trees };
}

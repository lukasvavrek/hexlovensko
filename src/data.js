// Decodes map.json into tile objects and answers "what is at x, z".
// World units: one hex is 1 wide (4 km). x grows east, z grows south.
import { setupAreas } from './areas.js';
import { nameTowns } from './towns.js';

export const SIZE = 1 / Math.sqrt(3);
export const DIRS = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]]; // E SE SW W NW NE
export const key = (q, r) => q * 1000 + r;
export const center = (q, r) => [q + r / 2, r * 1.5 * SIZE];
// Corners NE SE S SW NW N. Edge i joins corners i and i + 1 and faces DIRS[i].
export const CORNERS = [-30, 30, 90, 150, 210, 270].map((a) => [Math.cos((a * Math.PI) / 180) * SIZE, Math.sin((a * Math.PI) / 180) * SIZE]);

export function hexAt(x, z) {
  const rf = z / (1.5 * SIZE), qf = x - rf / 2, sf = -qf - rf;
  let q = Math.round(qf), r = Math.round(rf);
  const s = Math.round(sf), dq = Math.abs(q - qf), dr = Math.abs(r - rf), ds = Math.abs(s - sf);
  if (dq > dr && dq > ds) q = -r - s;
  else if (dr > ds) r = -q - s;
  return [q, r];
}

const plain = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export async function loadMap(url, totalsUrl, censusUrl) {
  const [raw, totals, census] = await Promise.all([url, totalsUrl, censusUrl].map(async (u) => {
    const res = await fetch(u);
    if (!res.ok) throw new Error(u + ': HTTP ' + res.status);
    return res.json();
  }));
  const byKey = new Map(), tiles = [];
  const add = (t) => {
    [t.x, t.z] = center(t.q, t.r);
    t.i = tiles.push(t) - 1;
    byKey.set(key(t.q, t.r), t);
  };
  for (const [q, r, mean, max, shape, base, cover, forest, crop, grass, built, water, district, park, pop, muni, seats, yields, counts, rivers, peak] of raw.tiles)
    add({ q, r, mean, max, shape, base, cover, forest, crop, grass, built, water, district, region: raw.districts[district].region, park, pop, muni, seats, yields, counts, rivers: rivers || [], peak, home: true, ring: 0, landmarks: [], resources: [] });
  for (const [q, r, mean, max, shape, base, cover] of raw.outside)
    add({ q, r, mean, max, shape, base, cover, crop: 0, pop: 0, region: -1, district: -1, park: -1, ring: 99 });
  for (const t of tiles) t.near = DIRS.map(([dq, dr]) => byKey.get(key(t.q + dq, t.r + dr)));
  let wave = tiles.filter((t) => t.home);
  for (let ring = 1; wave.length; ring++) {
    const next = new Set();
    for (const t of wave) for (const n of t.near) if (n && n.ring > ring) { n.ring = ring; next.add(n); }
    wave = [...next];
  }
  const munis = raw.munis.map(([name, q, pop, town, tq, tr, change, pdu, turnout, winner, shares], i) => ({ i, name, change, pdu, turnout, winner, shares, find: plain(name), q, pop, town: !!town, tile: byKey.get(key(tq, tr)) }));
  [...munis].sort((a, b) => b.pop - a.pop).forEach((m, i) => (m.rank = i + 1));
  for (const l of raw.landmarks) (l.tile = byKey.get(key(...l.at))).landmarks.push(l);
  for (const l of raw.resources) (l.tile = byKey.get(key(...l.at))).resources.push(l);
  const map = { ...raw, tiles, munis, byKey, plain, at: (x, z) => byKey.get(key(...hexAt(x, z))) };
  setupAreas(map, totals, census);
  nameTowns(map);
  return map;
}

// --- Deterministic noise, so the map looks the same on every visit ---
export const hash = (a, b = 0) => {
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j;
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const p = hash(i, j), q = hash(i + 1, j), r = hash(i, j + 1), s = hash(i + 1, j + 1);
  return p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b;
}

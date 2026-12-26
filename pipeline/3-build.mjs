// Turns raw sources into public/map.json: one record per hex tile plus rivers, roads and places.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, rawPath, readRaw } from './lib.mjs';
import { COUNTRY, COUNTRY_ID } from './countries.mjs';
import { writeElections } from './elections.mjs';
import { writeHistory } from './history.mjs';
import { writeTotals } from './totals.mjs';
import { writeCensus } from './census.mjs';
import { populationOn } from './statistics.mjs';

const cz = COUNTRY_ID === 'cz';
const { BEARS, LANDMARKS, RESOURCES, RIVERS } = await import(cz ? './curated-cz.mjs' : './curated.mjs');
const { UNEMPLOYMENT_MONTH, addStatistics, districtNames } = await import(cz ? './statistics-cz.mjs' : './statistics.mjs');

// --- Projection: Lambert azimuthal equal-area, kilometres, centred on the country ---
const D = Math.PI / 180, EARTH = 6371.0088, LAT0 = COUNTRY.center[0] * D, LON0 = COUNTRY.center[1] * D;
const project = (lon, lat) => {
  const p = lat * D, l = lon * D - LON0;
  const k = Math.sqrt(2 / (1 + Math.sin(LAT0) * Math.sin(p) + Math.cos(LAT0) * Math.cos(p) * Math.cos(l)));
  return [EARTH * k * Math.cos(p) * Math.sin(l), EARTH * k * (Math.cos(LAT0) * Math.sin(p) - Math.sin(LAT0) * Math.cos(p) * Math.cos(l))];
};
const unproject = (x, y) => {
  const rho = Math.hypot(x, y) || 1e-9, c = 2 * Math.asin(rho / (2 * EARTH));
  return [(LON0 + Math.atan2(x * Math.sin(c), rho * Math.cos(LAT0) * Math.cos(c) - y * Math.sin(LAT0) * Math.sin(c))) / D,
    Math.asin(Math.cos(c) * Math.sin(LAT0) + (y * Math.sin(c) * Math.cos(LAT0)) / rho) / D];
};

// --- Hex grid: pointy-top, axial coordinates, r grows to the south ---
const W = 4, SIZE = W / Math.sqrt(3), MARGIN = 7;
const center = (q, r) => [W * (q + r / 2), -1.5 * SIZE * r];
const hexAt = (x, y) => {
  const rf = -y / (1.5 * SIZE), qf = x / W - rf / 2, sf = -qf - rf;
  let q = Math.round(qf), r = Math.round(rf);
  const s = Math.round(sf), dq = Math.abs(q - qf), dr = Math.abs(r - rf), ds = Math.abs(s - sf);
  if (dq > dr && dq > ds) q = -r - s; else if (dr > ds) r = -q - s;
  return [q, r];
};
const key = (q, r) => q + ',' + r;
const DIRS = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];

// --- Raster samplers ---
const demMeta = readRaw('dem.json'), demBuf = fs.readFileSync(rawPath('dem.bin'));
const dem = new Int16Array(demBuf.buffer, demBuf.byteOffset, demBuf.length / 2);
const elevation = (lon, lat) => {
  const n = 2 ** demMeta.z * 256;
  const x = Math.floor(((lon + 180) / 360) * n) - demMeta.x0 * 256;
  const y = Math.floor(((1 - Math.asinh(Math.tan(lat * D)) / Math.PI) / 2) * n) - demMeta.y0 * 256;
  return dem[y * demMeta.w + x];
};
const covers = fs.readdirSync(rawPath('')).filter((f) => /^wc-.*json$/.test(f))
  .map((f) => ({ ...readRaw(f), data: fs.readFileSync(rawPath(f.replace('json', 'bin'))) }));
const landcover = (lon, lat) => {
  const c = covers.find((c) => lon >= c.lon && lon < c.lon + 3 && lat >= c.lat && lat < c.lat + 3);
  return c.data[Math.floor(((c.lat + 3 - lat) / 3) * c.h) * c.w + Math.floor(((lon - c.lon) / 3) * c.w)];
};

// --- Analysis raster: 200 m cells over the whole map ---
const CELL = 0.2, { x0: X0, y0: Y0, w: GW, h: GH } = COUNTRY.grid;
const raster = () => new Int16Array(GW * GH).fill(-1);
function fill(grid, rings, value) {
  const rows = new Map();
  for (const ring of rings) for (let i = 0; i + 1 < ring.length; i++) {
    const [x1, y1] = ring[i], [x2, y2] = ring[i + 1];
    if (y1 === y2) continue;
    const from = Math.max(0, Math.ceil((Math.min(y1, y2) - Y0) / CELL - 0.5));
    const to = Math.min(GH - 1, Math.ceil((Math.max(y1, y2) - Y0) / CELL - 0.5) - 1);
    for (let j = from; j <= to; j++) {
      const y = Y0 + (j + 0.5) * CELL;
      if (!rows.has(j)) rows.set(j, []);
      rows.get(j).push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
    }
  }
  for (const [j, xs] of rows) {
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const a = Math.max(0, Math.ceil((xs[k] - X0) / CELL - 0.5)), b = Math.min(GW - 1, Math.floor((xs[k + 1] - X0) / CELL - 0.5));
      for (let i = a; i <= b; i++) grid[j * GW + i] = value;
    }
  }
}
const line = (geometry) => geometry.map((p) => project(p.lon, p.lat));
// Even-odd fill only needs every member way as a set of segments; ways need not be stitched.
const ringsOf = (rel) => rel.members.filter((m) => m.type === 'way' && m.geometry && m.role !== 'label').map((m) => line(m.geometry));

const countryGrid = raster(), regionGrid = raster(), districtGrid = raster(), muniGrid = raster(), parkGrid = raster();
fill(countryGrid, ringsOf(readRaw('country.json').elements[0]), 1);

const regions = readRaw('regions.json').elements.map((e) => ({ code: cz ? e.tags['ref:nuts'] : e.tags.ref, sk: e.tags.name, q: e.tags.wikidata, e }))
  .sort((a, b) => a.code.localeCompare(b.code));
const capitalRings = cz && ringsOf(regions.find((r) => r.sk === COUNTRY.capital).e);
regions.forEach((r, i) => { fill(regionGrid, ringsOf(r.e), i); delete r.e; });

// The city districts of Bratislava and Košice are shown as one unit each.
const districts = [];
for (const e of cz ? [] : readRaw('districts.json').elements) {
  if (!e.tags.ref?.startsWith('SK')) continue;
  const name = e.tags.name.replace('okres ', '').replace(/^(Bratislava|Košice) [IV]+$/, '$1');
  let i = districts.findIndex((d) => d.sk === name);
  if (i < 0) i = districts.push({ sk: name, region: regions.findIndex((r) => e.tags.ref.startsWith(r.code)) }) - 1;
  fill(districtGrid, ringsOf(e), i);
}

const parks = [];
for (const e of [...readRaw('parks.json').elements, ...(cz ? [] : readRaw('parks2.json').elements)]) {
  if (e.tags.boundary !== 'national_park' && !/^(Národn[ýí] park|.*národn[ýí] park$)/.test(e.tags.name)) continue;
  if (/pásmo|geomorph/.test(e.tags.name)) continue;
  const i = parks.push({ sk: e.tags.name.replace(/^NP /, 'Národný park ') }) - 1;
  fill(parkGrid, ringsOf(e), i);
}

// --- Municipalities: Wikidata population joined to OSM boundaries ---
const munis = [], byQ = new Map(), people = cz && populationOn(COUNTRY.population);
for (const b of readRaw('wd-municipalities.json').results.bindings) {
  const q = b.m.value.split('/').pop();
  if (byQ.has(q) || !b.pop) continue;
  if (!b.coord && !COUNTRY.spots?.[q]) { console.log('no coordinates', b.skLabel?.value, q); continue; }
  const [lon, lat] = COUNTRY.spots?.[q] ?? b.coord.value.slice(6, -1).split(' ').map(Number);
  const m = { q, sk: b.skLabel?.value ?? b.enLabel?.value, pop: people ? people.get(q) ?? 0 : +b.pop.value, lon, lat, xy: project(lon, lat), built: 0 };
  byQ.set(q, m);
  munis.push(m);
}
munis.sort((a, b) => b.pop - a.pop);
const lauNames = cz && districtNames(), lauIndex = new Map();
function districtOf(code) {
  if (!lauIndex.has(code)) {
    if (!lauNames.has(code)) throw new Error('unknown district ' + code);
    lauIndex.set(code, districts.push({ sk: lauNames.get(code), region: regions.findIndex((r) => code.startsWith(r.code)) }) - 1);
  }
  return lauIndex.get(code);
}
let unmatched = [];
for (const e of readRaw('municipalities.json').elements) {
  let i = munis.indexOf(byQ.get(e.tags.wikidata));
  if (i < 0) {
    const c = e.members.find((m) => m.geometry)?.geometry[0], p = c && project(c.lon, c.lat);
    i = munis.findIndex((m) => m.sk === e.tags.name && p && Math.hypot(m.xy[0] - p[0], m.xy[1] - p[1]) < 15);
  }
  if (i < 0) { unmatched.push(e.tags.name); continue; }
  munis[i].polygon = true;
  munis[i].code = cz ? e.tags.ref.slice(6) : e.tags.ref;
  if (cz) munis[i].lau = e.tags.ref.slice(0, 6);
  munis[i].sk ??= e.tags.name;
  const rings = ringsOf(e);
  fill(muniGrid, rings, i);
  if (cz) fill(districtGrid, rings, districtOf(munis[i].lau));
}
if (cz) {
  // Prague is mapped as a region only.
  const i = munis.findIndex((m) => m.sk === COUNTRY.capital);
  Object.assign(munis[i], { polygon: true, code: '554782', lau: 'CZ0100' });
  fill(muniGrid, capitalRings, i);
  fill(districtGrid, capitalRings, districtOf('CZ0100'));
  // Wikidata also lists a few municipalities that no longer exist.
  for (let k = munis.length; k--; ) if (!munis[k].polygon) {
    if (munis[k].pop) throw new Error('no boundary for ' + munis[k].sk);
    if (k !== munis.length - 1) muniGrid.forEach((v, c) => { if (v > k) muniGrid[c] = v - 1; });
    console.log('dropped', munis.splice(k, 1)[0].sk);
  }
  for (const m of munis) m.sk = m.sk[0].toUpperCase() + m.sk.slice(1);
}
const towns = readRaw('places.json').elements.map((e) => ({ name: e.tags.name, q: e.tags.wikidata, place: e.tags.place, xy: project(e.lon, e.lat) }));
for (const t of towns) {
  // Czech names repeat a lot, so there only the Wikidata id counts.
  const m = byQ.get(t.q) ?? (cz ? null : munis.find((m) => m.sk === t.name));
  if (m) { m.town = true; m.xy = t.xy; } else unmatched.push('town ' + t.name);
}
if (cz) {
  const list = new Set(readRaw('wd-towns.json').results.bindings.map((b) => b.m.value.split('/').pop()));
  for (const m of munis) m.town = list.has(m.q) || m.sk === COUNTRY.capital;
  console.log('towns', munis.filter((m) => m.town).length);
}
for (const m of munis) if (!m.sk) throw new Error('municipality without a name: ' + m.q);
const parties = addStatistics(munis);
if (BEARS) {
  if (Object.values(BEARS.reports).reduce((a, b) => a + b) !== BEARS.total) throw new Error('bear reports do not add up');
  for (const [name, n] of Object.entries(BEARS.reports)) {
    const d = districts.find((d) => d.sk === name);
    if (!d) throw new Error('unknown district ' + name);
    d.bears = n;
  }
}
// Košice and Bratislava boundaries are mapped as city relations, not as municipalities.
const cityOf = districts.map((d) => munis.findIndex((m) => COUNTRY.cities.includes(d.sk) && m.sk === d.sk));

// --- Aggregate cells into tiles ---
const BOX = COUNTRY.bbox;
const tiles = new Map();
const tileAt = (q, r) => {
  const k = key(q, r);
  if (!tiles.has(k)) tiles.set(k, { q, r, n: 0, inside: 0, elev: [], cover: {}, muni: {}, district: {}, park: {}, builtBy: {}, churches: 0, culture: 0, science: 0, industry: 0, vines: 0, pop: 0, motorway: 0, road: 0, rail: 0 });
  return tiles.get(k);
};
for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
  const x = X0 + (i + 0.5) * CELL, y = Y0 + (j + 0.5) * CELL, c = j * GW + i;
  const [lon, lat] = unproject(x, y);
  if (lon < BOX[0] + 0.05 || lon > BOX[2] - 0.05 || lat < BOX[1] + 0.05 || lat > BOX[3] - 0.05) continue;
  const t = tileAt(...hexAt(x, y));
  t.n++;
  t.elev.push(elevation(lon, lat));
  const lc = landcover(lon, lat);
  t.cover[lc] = (t.cover[lc] ?? 0) + 1;
  if (countryGrid[c] < 0) continue;
  t.inside++;
  const d = districtGrid[c];
  if (d >= 0) {
    t.district[d] = (t.district[d] ?? 0) + 1;
    if (cityOf[d] >= 0) muniGrid[c] = cityOf[d];
  }
  const m = muniGrid[c];
  if (m >= 0) {
    t.muni[m] = (t.muni[m] ?? 0) + 1;
    if (lc === 50) { t.builtBy[m] = (t.builtBy[m] ?? 0) + 1; munis[m].built++; }
  }
  if (parkGrid[c] >= 0) t.park[parkGrid[c]] = (t.park[parkGrid[c]] ?? 0) + 1;
}
const best = (o) => Object.entries(o).reduce((a, b) => (b[1] > (a?.[1] ?? 0) ? b : a), null);
const full = (W * W * Math.sqrt(3)) / 2 / CELL ** 2;
for (const [k, t] of tiles) if (t.n < full * 0.95) tiles.delete(k);
for (const t of tiles.values()) t.home = t.inside >= t.n / 2;

// Spread each population over the built-up cells of the municipality.
for (const t of tiles.values()) for (const [m, n] of Object.entries(t.builtBy)) t.pop += (munis[m].pop * n) / munis[m].built;
const homeAt = (x, y) => { const t = tiles.get(key(...hexAt(x, y))); return t?.home ? t : null; };
const nearestHome = (x, y) => homeAt(x, y) ?? [...tiles.values()].filter((t) => t.home)
  .map((t) => [t, Math.hypot(center(t.q, t.r)[0] - x, center(t.q, t.r)[1] - y)]).sort((a, b) => a[1] - b[1])[0][0];
for (const m of munis) if (!m.built) nearestHome(...m.xy).pop += m.pop;
// Border tiles that are mostly abroad hand their Slovak residents to the nearest home tile.
for (const t of tiles.values()) if (!t.home && t.pop) { nearestHome(...center(t.q, t.r)).pop += t.pop; t.pop = 0; }

// --- Point and area features ---
const point = (e) => { const p = e.center ?? e; return project(p.lon, p.lat); };
const count = (file, field, seen = new Set()) => {
  for (const e of readRaw(file).elements) {
    const [x, y] = point(e), t = homeAt(x, y), id = e.tags?.name ? e.tags.name + hexAt(x, y) : e.type + e.id;
    if (t && !seen.has(id)) { seen.add(id); t[field]++; }
  }
};
count('worship.json', 'churches');
count('culture.json', 'culture');
count('science.json', 'science');
const area = (pts) => Math.abs(pts.reduce((s, p, i) => { const n = pts[(i + 1) % pts.length]; return s + p[0] * n[1] - n[0] * p[1]; }, 0)) * 50; // ha
for (const [file, field] of [['industry.json', 'industry'], ['vineyards.json', 'vines']])
  for (const e of readRaw(file).elements) {
    const pts = line(e.geometry), t = homeAt(...pts[0]);
    if (t) t[field] += area(pts);
  }
for (const e of [...readRaw('peaks.json').elements, ...(COUNTRY.summits ?? [])]) {
  const ele = parseFloat(e.tags.ele), t = homeAt(...point(e));
  if (t && ele <= COUNTRY.top && !(t.peak?.ele >= ele)) t.peak = { name: e.tags['name:' + COUNTRY.wiki] ?? e.tags.name, ele: Math.round(ele) };
}

// --- Keep home tiles and a margin of neighbours ---
let frontier = [...tiles.values()].filter((t) => t.home);
frontier.forEach((t) => (t.ring = 0));
for (let ring = 1; ring <= MARGIN; ring++) {
  const next = [];
  for (const t of frontier) for (const [dq, dr] of DIRS) {
    const n = tiles.get(key(t.q + dq, t.r + dr));
    if (n && n.ring === undefined) { n.ring = ring; next.push(n); }
  }
  frontier = next;
}
for (const [k, t] of tiles) if (t.ring === undefined) tiles.delete(k);

// --- Terrain classes ---
const pct = (t, ...codes) => codes.reduce((s, c) => s + (t.cover[c] ?? 0), 0) / t.n;
for (const t of tiles.values()) {
  t.elev.sort((a, b) => a - b);
  const at = (p) => t.elev[Math.floor(p * (t.elev.length - 1))];
  t.mean = Math.round(t.elev.reduce((a, b) => a + b, 0) / t.elev.length);
  t.min = at(0); t.max = at(1);
  t.relief = at(0.95) - at(0.05);
  t.forest = pct(t, 10); t.crop = pct(t, 40); t.grass = pct(t, 20, 30, 100, 60); t.built = pct(t, 50); t.water = pct(t, 80); t.marsh = pct(t, 90);
  t.shape = at(0.95) > 1250 && t.relief > 480 ? 2 : t.relief > 130 ? 1 : 0;
  t.base = t.water > 0.4 ? 4 : t.mean > 1750 ? 3 : t.mean > 1350 ? 2 : t.crop > 0.45 ? 1 : 0;
  t.cover3 = t.base === 4 ? 0 : t.forest > 0.6 ? 2 : t.forest > 0.3 ? 1 : 0;
}

// --- Rivers along hex edges ---
// Every corner is the north (0) or south (1) corner of exactly one hex.
const vKey = (v) => v.join(',');
const vXY = ([s, q, r]) => { const [x, y] = center(q, r); return [x, y + (s ? -SIZE : SIZE)]; };
const vNext = ([s, q, r]) => (s ? [[0, q - 1, r + 1], [0, q, r + 1], [0, q - 1, r + 2]] : [[1, q + 1, r - 1], [1, q, r - 1], [1, q + 1, r - 2]]);
const corners = (q, r) => [[0, q, r], [1, q + 1, r - 1], [0, q, r + 1], [1, q, r], [0, q - 1, r + 1], [1, q, r - 1]];
const known = new Set([...tiles.values()].flatMap((t) => corners(t.q, t.r).map(vKey)));
const snap = (x, y) => {
  const c = corners(...hexAt(x, y)).filter((v) => known.has(vKey(v)));
  return c.map((v) => [v, Math.hypot(vXY(v)[0] - x, vXY(v)[1] - y)]).sort((a, b) => a[1] - b[1])[0]?.[0];
};
const parse = (k) => k.split(',').map(Number);
function route(from, goals, cost, limit = 400) {
  const dist = new Map([[from, 0]]), prev = new Map(), open = new Set([from]);
  while (open.size) {
    let k = null;
    for (const o of open) if (k === null || dist.get(o) < dist.get(k)) k = o;
    if (goals.has(k)) { const p = [k]; while (prev.has(p[0])) p.unshift(prev.get(p[0])); return p; }
    open.delete(k);
    if (dist.get(k) > limit) return null;
    for (const v of vNext(parse(k))) {
      const n = vKey(v), d = dist.get(k) + cost(k, n);
      if (known.has(n) && d < (dist.get(n) ?? Infinity)) { dist.set(n, d); prev.set(n, k); open.add(n); }
    }
  }
  return null;
}
const riverWays = new Map();
for (const e of [...readRaw('rivers.json').elements, ...(cz ? [] : readRaw('danube.json').elements)]) {
  const names = [e.tags['name:' + COUNTRY.wiki], ...(e.tags.name ?? '').split(/\s*[/]\s*|\s+-\s+/)].filter(Boolean);
  if (!riverWays.has(e.id)) riverWays.set(e.id, { names, pts: line(e.geometry) });
}
const rivers = [];
for (const width of [3, 2, 1]) for (const name of RIVERS[width]) {
  const ways = [...riverWays.values()].filter((w) => w.names.includes(name));
  if (!ways.length) { console.log('no river', name); continue; }
  const samples = [];
  const adj = new Map(), link = (a, b) => { if (!adj.has(a)) adj.set(a, new Set()); adj.get(a).add(b); };
  for (const w of ways) {
    let last = null;
    for (let i = 0; i < w.pts.length; i++) {
      const [x1, y1] = w.pts[i], [x2, y2] = w.pts[i + 1] ?? w.pts[i], steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 0.5) || 1;
      for (let s = 0; s < steps; s++) {
        const x = x1 + ((x2 - x1) * s) / steps, y = y1 + ((y2 - y1) * s) / steps, v = snap(x, y);
        samples.push([x, y]);
        if (!v) { last = null; continue; }
        const k = vKey(v);
        if (last && last !== k) {
          const p = route(last, new Set([k]), (a, b) => { const [ax, ay] = vXY(parse(a)), [bx, by] = vXY(parse(b)); return 1 + Math.hypot((ax + bx) / 2 - x, (ay + by) / 2 - y); });
          for (let j = 0; p && j + 1 < p.length; j++) { link(p[j], p[j + 1]); link(p[j + 1], p[j]); }
        }
        last = k;
      }
    }
  }
  // Keep the longest path through the largest connected part: this drops spurs and side arms.
  const bfs = (from) => {
    const prev = new Map([[from, null]]), queue = [from];
    for (const k of queue) for (const n of adj.get(k) ?? []) if (!prev.has(n)) { prev.set(n, k); queue.push(n); }
    const path = [];
    for (let k = queue.at(-1); k; k = prev.get(k)) path.push(k);
    return { path, seen: queue };
  };
  // Reservoirs and canals leave gaps in the mapped line, so bridge nearby parts first.
  const parts = [];
  for (const left = new Set(adj.keys()); left.size; ) {
    const { seen } = bfs([...left][0]);
    seen.forEach((k) => left.delete(k));
    parts.push(seen);
  }
  parts.sort((a, b) => b.length - a.length);
  const whole = parts.shift() ?? [];
  for (let gap; parts.length; ) {
    gap = null;
    parts.forEach((part, i) => { for (const a of part) for (const b of whole) {
      const [ax, ay] = vXY(parse(a)), [bx, by] = vXY(parse(b)), d = Math.hypot(ax - bx, ay - by);
      if (d < (gap?.d ?? 25)) gap = { d, a, b, i };
    } });
    if (!gap) break;
    const p = route(gap.a, new Set([gap.b]), (_, n) => 1 + Math.min(...samples.filter((_, i) => i % 5 === 0).map((s) => Math.hypot(s[0] - vXY(parse(n))[0], s[1] - vXY(parse(n))[1]))) / 4);
    for (let j = 0; p && j + 1 < p.length; j++) { link(p[j], p[j + 1]); link(p[j + 1], p[j]); }
    whole.push(...parts.splice(gap.i, 1)[0], ...(p ?? []));
  }
  let main = [];
  if (whole.length) main = bfs(bfs(whole[0]).path[0]).path;
  if (main.length < 3) { console.log('short river', name, main.length); continue; }
  rivers.push({ name, width, path: main, samples });
}
// Join a mouth to the river it flows into when both really meet there.
for (const r of rivers) for (const end of ['at0', 'at1']) {
  const tip = end === 'at0' ? r.path[0] : r.path.at(-1), [x, y] = vXY(parse(tip));
  const others = rivers.filter((o) => o !== r && o.width >= r.width);
  if (others.some((o) => o.path.includes(tip))) continue;
  const near = r.samples.filter((s) => Math.hypot(s[0] - x, s[1] - y) < 6);
  const target = others.find((o) => o.samples.some((s) => Math.hypot(s[0] - x, s[1] - y) < 8 && near.some((n) => Math.hypot(n[0] - s[0], n[1] - s[1]) < 0.7)));
  const p = target && route(tip, new Set(target.path), () => 1, 5);
  if (p) r.path = end === 'at0' ? [...p.slice(1).reverse(), ...r.path] : [...r.path, ...p.slice(1)];
}
for (const r of rivers) for (let i = 0; i + 1 < r.path.length; i++) {
  const [a, b] = [r.path[i], r.path[i + 1]];
  for (const t of new Set([a, b].flatMap((k) => { const [s, q, rr] = parse(k); return s ? [[q, rr], [q - 1, rr + 1], [q, rr + 1]] : [[q, rr], [q, rr - 1], [q + 1, rr - 1]]; }).map((h) => key(...h)))) {
    const tile = tiles.get(t);
    if (!tile) continue;
    const c = corners(tile.q, tile.r).map(vKey);
    if (c.includes(a) && c.includes(b)) (tile.rivers ??= new Set()).add(r.name);
  }
}

// --- Roads and railways between hex centres ---
function network(elements, minKm) {
  const km = new Map(), cross = new Map();
  for (const e of elements) {
    let last = null;
    const pts = line(e.geometry);
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], len = Math.hypot(x2 - x1, y2 - y1), steps = Math.ceil(len / 0.1) || 1;
      for (let s = 0; s <= steps; s++) {
        const h = hexAt(x1 + ((x2 - x1) * s) / steps, y1 + ((y2 - y1) * s) / steps), k = key(...h);
        if (!tiles.get(k)?.home) { last = null; continue; }
        km.set(k, (km.get(k) ?? 0) + len / (steps + 1));
        if (last && last !== k) cross.set([last, k].sort().join('|'), true);
        last = k;
      }
    }
  }
  const nb = new Map(), add = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) { if (!nb.has(p)) nb.set(p, new Set()); nb.get(p).add(q); } };
  for (const k of cross.keys()) add(...k.split('|'));
  const adjacent = (a, b) => { const [q1, r1] = parse(a), [q2, r2] = parse(b); return DIRS.some(([dq, dr]) => q1 + dq === q2 && r1 + dr === r2); };
  // Drop hexes the line only clips, and reconnect their neighbours.
  for (const k of [...nb.keys()].sort((a, b) => km.get(a) - km.get(b))) {
    if (km.get(k) >= minKm) break;
    const around = [...nb.get(k)];
    const pairs = around.flatMap((a, i) => around.slice(i + 1).map((b) => [a, b]));
    if (around.length > 1 && !pairs.every(([a, b]) => adjacent(a, b))) continue;
    for (const a of around) nb.get(a).delete(k);
    nb.delete(k);
    for (const [a, b] of pairs) add(a, b);
  }
  // Break small triangles so junctions stay readable.
  for (const [a, set] of nb) for (const b of [...set]) for (const c of [...set]) {
    if (b < c && nb.get(b)?.has(c) && set.has(b) && set.has(c)) { nb.get(b).delete(c); nb.get(c).delete(b); }
  }
  const edges = [];
  for (const [a, set] of nb) for (const b of set) if (a < b) edges.push([a, b]);
  return edges;
}
const nets = {
  motorway: network(readRaw('motorways.json').elements, 1.6),
  road: network(readRaw('primary.json').elements, 1.6),
  rail: network(readRaw('rail.json').elements, 1.6),
};
for (const [type, edges] of Object.entries(nets)) for (const e of edges) for (const k of e) tiles.get(k)[type] = 1;

// --- Landmarks and resources ---
const wiki = readRaw('wiki-geo.json'), castles = readRaw('castles.json').elements;
const muniNamed = (name) => munis.find((m) => m.sk === name);
const resolve = (ref) => {
  const name = ref.slice(2);
  if (ref[0] === 'w' && wiki[name]?.lat) return { xy: project(wiki[name].lon, wiki[name].lat), q: wiki[name].q };
  if (ref[0] === 'm') { const m = muniNamed(name); if (m) return { xy: m.xy, q: m.q }; }
  if (ref[0] === 'x') return {};
  if (ref[0] === 'c') { const p = castles.find((p) => p.tags.name.includes(name)); if (p) return { xy: point(p), q: p.tags.wikidata }; }
  throw new Error('unresolved ' + ref);
};
const landmarks = LANDMARKS.map(([type, ref, sk, en, skText, enText, lat, lon]) => {
  const p = resolve(ref), t = nearestHome(...(lat ? project(lon, lat) : p.xy));
  if (type === 'factory' || type === 'power') t.plant = true;
  if (type === 'castle' || type === 'unesco' || type === 'culture') t.culture++;
  return { type, [COUNTRY.wiki]: sk, en, [COUNTRY.wiki + 'Text']: skText, enText, q: p.q, at: [t.q, t.r] };
});
const resources = RESOURCES.map(([type, name, lat, lon, near]) => {
  const m = muniNamed(near ?? name);
  if (!m && !lat) throw new Error('unresolved resource ' + name);
  const t = nearestHome(...(lat ? project(lon, lat) : m.xy));
  return { type, place: name, at: [t.q, t.r] };
});
// Wine comes straight from mapped vineyard area: the richest tiles, kept apart from each other.
const dist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2;
const wine = [];
for (const t of [...tiles.values()].filter((t) => t.home && t.vines > 40).sort((a, b) => b.vines - a.vines))
  if (wine.length < 22 && wine.every((w) => dist(w, t) > 3)) wine.push(t);
for (const t of wine) resources.push({ type: 'wine', place: munis[best(t.muni)[0]].sk, at: [t.q, t.r] });

// --- Yields: small whole numbers from measured quantities, see the in-app notes ---
const log = (n, k) => Math.round(Math.log2(1 + n) * k);
for (const t of tiles.values()) if (t.home) {
  t.yields = [
    Math.round(4 * t.crop + 2 * t.grass + (t.water > 0.2 ? 2 : 0)) + (t.rivers ? 1 : 0),
    Math.round(2 * t.forest) + (t.shape === 1 ? 1 : 0) + Math.min(4, log(t.industry / 40, 1)) + (t.plant ? 3 : 0),
    Math.min(8, log(t.pop / 1000, 1.2)) + t.motorway + t.rail,
    Math.min(8, log(t.science, 1.6)),
    Math.min(8, log(t.culture, 1.2)),
    Math.min(6, log(t.churches, 0.8)),
  ];
}

// --- Output ---
const list = [...tiles.values()].sort((a, b) => a.r - b.r || a.q - b.q);
const usedMunis = [], muniOut = new Map();
const muniId = (i) => {
  i = +i;
  if (!muniOut.has(i)) { muniOut.set(i, usedMunis.length); usedMunis.push(munis[i]); }
  return muniOut.get(i);
};
const seats = new Map();
munis.forEach((m, i) => { const t = nearestHome(...m.xy); m.tile = t; if (!seats.has(t)) seats.set(t, []); seats.get(t).push(i); });
const r2 = (v) => Math.round(v * 100);
const out = {
  meta: { built: new Date().toISOString().slice(0, 10), country: COUNTRY_ID, capital: COUNTRY.capital, population: COUNTRY.population, unemployment: UNEMPLOYMENT_MONTH, bears: BEARS?.date, hexKm: W, lat0: COUNTRY.center[0], lon0: COUNTRY.center[1] },
  regions: regions.map(({ code, sk, q }) => ({ code, sk, q })),
  districts, parks: parks.map((p) => p.sk),
  // [q, r, mean m, max m, relief class, base, cover, forest %, crop %, grass %, built %, water %]
  outside: list.filter((t) => !t.home).map((t) => [t.q, t.r, t.mean, t.max, t.shape, t.base, t.cover3]),
  tiles: list.filter((t) => t.home).map((t) => {
    const seat = seats.get(t) ?? [], d = best(t.district)?.[0] ?? 0, p = best(t.park);
    return [t.q, t.r, t.mean, t.max, t.shape, t.base, t.cover3, r2(t.forest), r2(t.crop), r2(t.grass), r2(t.built), r2(t.water),
      +d, p && p[1] > t.n * 0.35 ? +p[0] : -1, Math.round(t.pop), muniId(seat[0] ?? best(t.muni)?.[0] ?? munis.indexOf(munis.reduce((a, m) => (Math.hypot(m.xy[0] - center(t.q, t.r)[0], m.xy[1] - center(t.q, t.r)[1]) < Math.hypot(a.xy[0] - center(t.q, t.r)[0], a.xy[1] - center(t.q, t.r)[1]) ? m : a)))),
      seat.map(muniId), t.yields, [t.churches, t.culture, t.science, Math.round(t.industry), Math.round(t.vines)],
      t.rivers ? [...t.rivers] : 0, t.peak ? [t.peak.name, t.peak.ele] : 0];
  }),
  rivers: rivers.map((r) => ({ name: r.name, width: r.width, path: r.path.flatMap(parse) })),
  roads: Object.fromEntries(Object.entries(nets).map(([k, e]) => [k, e.map(([a, b]) => [...parse(a), ...parse(b)])])),
  landmarks, resources,
  parties: parties.map((p) => p.share),
};
out.munis = usedMunis.map((m) => [m.sk, m.q, m.pop, m.town ? 1 : 0, m.tile.q, m.tile.r, m.change, m.pdu, m.turnout, m.winner, m.shares]);
const file = path.join(ROOT, COUNTRY.out);
fs.writeFileSync(file, JSON.stringify(out));
const earlier = writeElections(usedMunis);
writeTotals(usedMunis, districts, lauIndex, [...earlier, {
  year: cz ? 2025 : 2023, votes: new Map(usedMunis.map((m) => [m, m.votes])), people: new Map(usedMunis.map((m) => [m, m.listed ? [m.listed, m.came] : undefined])),
  parties: parties.map((p) => p.name), total: parties.total, all: parties.people,
}]);
writeCensus(usedMunis, regions, districts);
writeHistory({
  home: list.filter((t) => t.home), raster, fill, ringsOf,
  near: (t) => DIRS.map(([q, r]) => tiles.get(key(t.q + q, t.r + r))).filter((n) => n?.home),
  tileOfCell: (c) => homeAt(X0 + ((c % GW) + 0.5) * CELL, Y0 + (Math.floor(c / GW) + 0.5) * CELL),
  tileFor: (lon, lat) => { const t = nearestHome(...project(lon, lat)); return [t.q, t.r]; },
});

const home = list.filter((t) => t.home), tally = (f) => home.reduce((a, t) => ((a[f(t)] = (a[f(t)] ?? 0) + 1), a), {});
console.log({ tiles: home.length, outside: list.length - home.length, kB: Math.round(fs.statSync(file).size / 1024), munis: usedMunis.length, pop: Math.round(home.reduce((s, t) => s + t.pop, 0)), official: munis.reduce((s, m) => s + m.pop, 0) });
console.log('shape', tally((t) => t.shape), 'base', tally((t) => t.base), 'cover', tally((t) => t.cover3), 'parks', parks.map((p) => p.sk));
console.log('unmatched', unmatched.length, unmatched.slice(0, 40).join(', '), '| no polygon', munis.filter((m) => !m.polygon).map((m) => m.sk).slice(0, 30).join(', '));
console.log('rivers', rivers.map((r) => r.name + ':' + r.path.length).join(' '));
console.log('roads', Object.entries(nets).map(([k, e]) => k + ':' + e.length).join(' '));
const stack = {};
for (const f of [...landmarks, ...resources]) (stack[f.at] ??= []).push(f.en ?? f.type + ' ' + f.place);
console.log('shared tiles', Object.values(stack).filter((s) => s.length > 1).map((s) => s.join(' + ')).join(' | '));
console.log('yield max', [0, 1, 2, 3, 4, 5].map((i) => Math.max(...home.map((t) => t.yields[i]))));

// HTML labels over the 3D map: town banners, landmark and resource icons.
import * as THREE from 'three';
import { LANDMARK_ICONS, RESOURCE_ICONS } from './icons.js';
import { REGION_COLORS } from './props.js';
import { KINDS, siteName } from './history.js';
import { LANDMARK_NAMES, RESOURCE_NAMES, getLang, pick, t } from './i18n.js';

/** Classic city size: a size n city stands for 1,000 * n^2.8 people. */
export const citySize = (pop) => Math.max(1, Math.round((pop / 1000) ** (1 / 2.8)));

export function createLabels(map, height, layer) {
  const items = [];
  const add = (tile, cls, html, rank, far, lift, dz = 0) => {
    const el = document.createElement('div');
    el.className = cls;
    el.innerHTML = html;
    el.style.display = 'none';
    layer.append(el);
    items.push({ el, tile, rank, far, shown: false, w: 0, h: 0, p: new THREE.Vector3(tile.x, height(tile.x, tile.z + dz, tile) + lift, tile.z + dz) });
    return items.at(-1);
  };
  for (const m of map.munis.filter((m) => m.town).sort((a, b) => b.pop - a.pop)) {
    const far = m.pop > 45000 ? 999 : m.pop > 18000 ? 62 : m.pop > 8000 ? 40 : 26;
    const cls = 'banner' + (m.name === map.meta.capital ? ' capital' : '') + (m.pop > 45000 ? ' big' : '');
    const it = add(m.tile, cls, '<b style="background:' + REGION_COLORS[map.districts[m.district].region] + '">' + citySize(m.pop) + '</b><span>' + m.name + '</span><i class="kind">' + (m.kind?.icon ?? '') + '</i>' + (Math.abs(m.change ?? 0) >= 5 ? '<em class="' + (m.change > 0 ? 'up' : 'down') + '"></em>' : ''), m.pop, far, 0.3, -0.24);
    it.muni = m;
  }
  for (const l of map.landmarks) {
    const major = l.type === 'unesco' || l.type === 'nature' ? 38 : 27;
    const it = add(l.tile, 'mark ' + l.type, '<i>' + LANDMARK_ICONS[l.type] + '</i><span></span>', major === 38 ? 900 : 700, major, l.type === 'nature' ? 0.34 + l.tile.amp0 * 0.6 : 0.02, l.type === 'nature' ? 0.2 : 0.5);
    it.landmark = l;
  }
  for (const r of map.resources) {
    const it = add(r.tile, 'res', RESOURCE_ICONS[r.type], 300, 22, 0.12, 0.3);
    it.resource = r;
  }
  for (const m of map.munis) if (!m.town && m.pop > 1200) {
    const it = add(m.tile, 'village', m.name, m.pop / 100, 11, 0.16, -0.1);
    it.muni = m;
  }

  // Region names lie on the map in the far view, where the region is widest and away from the large towns.
  const cities = map.munis.filter((m) => m.pop > 45000).map((m) => m.tile);
  for (const [r, area] of map.areas.regions.entries()) {
    if (area.tiles.length < 60) continue;
    const rim = map.tiles.filter((x) => x.region !== r && x.near.some((n) => n?.region === r));
    const room = (x) => Math.min(...rim.map((o) => Math.hypot(o.x - x.x, (o.z - x.z) * 1.6))) + 12 * Math.min(1.1, ...cities.map((c) => Math.max(Math.abs(c.x - x.x) / 7, Math.abs(c.z + 0.6 - x.z) / 2)));
    const spot = area.tiles.map((x) => [room(x), x]).reduce((a, b) => (b[0] > a[0] ? b : a))[1];
    add(spot, 'region', '', -1, 999, 0.05).region = area;
  }

  let shown = [];
  const off = new Set();
  /** Hides or shows 'landmark' or 'resource' labels. */
  const toggle = (kind, on) => (on ? off.delete(kind) : off.add(kind));
  /** Labels of strongholds, fortresses and pledged towns, shown only in their moment of the history view. */
  function showSites(list) {
    shown = list;
    for (const s of list) if (!items.some((i) => i.site === s)) {
      const it = add(s.tile, 'site', '', 1e8 - s.kind, 999, 0.25);
      it.site = s;
      it.el.style.background = KINDS[s.kind][0];
    }
    relabel();
  }
  const relabel = () => {
    for (const i of items) {
      if (i.site) i.el.textContent = siteName(i.site);
      if (i.region) i.el.textContent = i.region.name();
      if (i.muni?.town) i.el.title = [i.muni.kind && pick(i.muni.kind.name), Math.abs(i.muni.change ?? 0) >= 5 && t(i.muni.change > 0 ? 'growing' : 'shrinking')].filter(Boolean).join(', ');
      if (i.landmark) { i.el.lastChild.textContent = i.landmark[getLang()]; i.el.title = pick(LANDMARK_NAMES[i.landmark.type]); }
      if (i.resource) i.el.title = pick(RESOURCE_NAMES[i.resource.type]);
      i.w = 0;
    }
  };
  relabel();

  const v = new THREE.Vector3();
  let placed = [];
  function update(camera, width, height, distance) {
    placed = [];
    const show = [];
    for (const i of items) {
      let ok = distance < i.far && (!i.site || shown.includes(i.site)) && !(i.landmark && off.has('landmark')) && !(i.resource && off.has('resource')) && !(i.region && distance < 48);
      if (ok) {
        v.copy(i.p).project(camera);
        i.x = ((v.x + 1) / 2) * width;
        i.y = ((1 - v.y) / 2) * height;
        ok = v.z < 1 && i.x > -80 && i.x < width + 80 && i.y > -20 && i.y < height + 40;
      }
      if (ok) show.push(i);
      else if (i.shown) { i.el.style.display = 'none'; i.shown = false; }
    }
    layer.classList.toggle('close', distance < 19);
    const mid = distance < 45;
    if (mid !== layer.mid) { layer.mid = mid; layer.classList.toggle('mid', mid); for (const i of items) if (i.muni?.town) i.w = 0; }
    const near = layer.classList.contains('close');
    if (near !== layer.near) { layer.near = near; for (const i of items) if (i.landmark) i.w = 0; }
    // Measure in one pass, then place by importance and hide what would overlap.
    for (const i of show) if (!i.shown) { i.el.style.display = ''; i.shown = true; i.el.style.visibility = 'hidden'; }
    for (const i of show) if (!i.w) { i.w = i.el.offsetWidth; i.h = i.el.offsetHeight; }
    show.sort((a, b) => b.rank - a.rank);
    for (const i of show) {
      // Keep a label whole when its tile is near the side of the screen.
      const x = i.x > 0 && i.x < width ? Math.min(width - i.w / 2 - 4, Math.max(i.w / 2 + 4, i.x)) : i.x;
      const box = [x - i.w / 2, i.y - i.h, x + i.w / 2, i.y];
      const free = !placed.some(([b]) => box[0] < b[2] + 3 && box[2] > b[0] - 3 && box[1] < b[3] + 2 && box[3] > b[1] - 2);
      i.el.style.visibility = free ? '' : 'hidden';
      if (!free) continue;
      i.el.style.transform = 'translate(' + Math.round(box[0]) + 'px,' + Math.round(box[1]) + 'px)';
      placed.push([box, i]);
    }
  }
  const hit = (x, y) => placed.find(([b]) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3])?.[1];
  return { update, hit, relabel, showSites, toggle };
}

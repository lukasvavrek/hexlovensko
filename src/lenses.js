import { REGION_COLORS } from './props.js';
import { hash } from './data.js';
import { num, parkName, pick, regionName, t } from './i18n.js';

const parse = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const ramp = (stops) => {
  const c = stops.map(parse);
  return (x) => {
    const p = Math.min(0.9999, Math.max(0, x)) * (c.length - 1), i = Math.floor(p);
    return c[i].map((v, k) => v + (c[i + 1][k] - v) * (p - i));
  };
};
const css = (stops) => 'linear-gradient(90deg,' + stops.join(',') + ')';
const PEOPLE = ['#fbf3d0', '#f6cf7b', '#e8924a', '#c14a3c', '#7a1f45', '#3a0f3a'];
const HEIGHT = ['#3f7d4e', '#8db35c', '#e6d98a', '#c78d4d', '#8a5638', '#f7f4f0'];
const WOOD = ['#f1ecd6', '#b9cf97', '#6fa05f', '#33704a', '#123f33'];
const FIELD = ['#efe9d8', '#ecd68c', '#dcae45', '#ad7424', '#6b3f14'];
const PARKS = ['#4f8f6b', '#d08a3c', '#7a62ad', '#c7564b', '#3c8fa8', '#5c74c4', '#a5a03a', '#b56a94', '#2f7d7d'];
const chips = (list) => ({ chips: list });

/** Each lens gives a tile colour [r, g, b] or null, and a legend. */
export const LENSES = [
  { id: 'terrain', name: ['Terén', 'Terrain'] },
  { id: 'regions', name: ['Kraje', 'Regions'], alpha: 0.84, color: (x) => parse(REGION_COLORS[x.region]), legend: (m) => chips(m.regions.map((r, i) => [REGION_COLORS[i], regionName(r)])) },
  { id: 'districts', name: ['Okresy', 'Districts'], alpha: 0.78,
    color: (x) => { const v = 0.62 + hash(x.district, 5) * 0.62; return parse(REGION_COLORS[x.region]).map((c) => Math.min(255, c * v)); },
    legend: (m) => ({ note: pick(['Bratislava a Košice sú zobrazené ako jeden celok.', 'Bratislava and Košice are each shown as one unit.']), count: m.districts.length }) },
  { id: 'population', name: ['Obyvatelia', 'Population'], alpha: 0.9, color: (x) => ramp(PEOPLE)(Math.max(0, (Math.log10(1 + x.pop) - 1) / 3.7) ** 1.5), legend: () => ({ bar: css(PEOPLE), from: '0', to: num(50000) + '+', note: pick(['Ľudia na jednom poli, logaritmická stupnica', 'People per tile, logarithmic scale']) }) },
  { id: 'elevation', name: ['Výška', 'Elevation'], alpha: 0.88, color: (x) => ramp(HEIGHT)(Math.sqrt(Math.max(0, x.mean - 95) / 1900)), legend: () => ({ bar: css(HEIGHT), from: '95 m', to: num(2000) + ' m', note: pick(['Priemerná nadmorská výška poľa', 'Average elevation of the tile']) }) },
  { id: 'forest', name: ['Lesy', 'Forest'], alpha: 0.9, color: (x) => ramp(WOOD)(x.forest / 100), legend: () => ({ bar: css(WOOD), from: '0 %', to: '100 %', note: pick(['Podiel lesa na poli', 'Share of the tile covered by trees']) }) },
  { id: 'crop', name: ['Polia', 'Cropland'], alpha: 0.9, color: (x) => ramp(FIELD)(x.crop / 100), legend: () => ({ bar: css(FIELD), from: '0 %', to: '100 %', note: pick(['Podiel ornej pôdy na poli', 'Share of the tile used as cropland']) }) },
  { id: 'parks', name: ['Národné parky', 'National parks'], alpha: 0.82, color: (x) => (x.park < 0 ? [226, 216, 194] : parse(PARKS[x.park])), legend: (m) => chips([...m.parks.map((p, i) => [PARKS[i], parkName(p)]), ['#e2d8c2', t('noPark')]]) },
];

export function applyLens(map, terrain, lens) {
  const data = terrain.lens.image.data;
  data.fill(0);
  if (lens.color) for (const x of map.tiles) if (x.home) data.set([...lens.color(x).map(Math.round), 255 * lens.alpha], x.i * 4);
  terrain.lens.needsUpdate = true;
  terrain.uniforms.lensOn.value = lens.color ? 1 : 0;
}

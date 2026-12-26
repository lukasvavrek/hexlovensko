import { REGION_COLORS } from './props.js';
import { hash } from './data.js';
import { COUNTRY, num, parkName, pick, regionName, t } from './i18n.js';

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
const CHANGE = ['#8c3b1f', '#d98d5b', '#f1ead9', '#6fb0a6', '#17635f'];
const JOBS = ['#f3efdc', '#f0cf86', '#e08d4b', '#b8433a', '#5f1634'];
const BEARS = ['#f0e3c4', '#dbb277', '#b57840', '#7c4524', '#3b1c10'];
const NONE = [190, 182, 166];
/** Order matches `parties` in the build: by national result. */
export const PARTIES = COUNTRY === 'cz' ? [
  ['ANO', '#3b3f9e'], ['SPOLU', '#35a7dd'], ['STAN', '#6aa84f'], ['Piráti', '#4a4a4a'], ['SPD', '#c98a2b'], ['Motoristé', '#d95f8f'], ['Stačilo!', '#b3262e'], ['Přísaha', '#7fd0c0'],
] : [
  ['Smer', '#b3262e'], ['Progresívne Slovensko', '#35a7dd'], ['Hlas', '#7d3a78'], ['OĽANO a priatelia', '#a3c644'], ['KDH', '#f1c232'], ['SaS', '#4f8a3a'],
  ['SNS', '#28407f'], ['Republika', '#80603f'], ['Maďarská aliancia', '#e98a2b'], ['Demokrati', '#58c2b0'], ['Sme rodina', '#d977a8'],
];
export const partyOf = (m) => PARTIES[m.winner] ?? [m.winner === -2 ? t('tie') : m.winner === -3 ? t('otherParty') : t('noData'), '#beb6a6'];
export const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n), 1) + ' %';
export const percent = (n) => num(n, 1) + ' %';
const muni = (map, x) => map.munis[x.muni];
const day = (iso) => new Date(iso + 'T12:00').toLocaleDateString(pick(['sk-SK', 'en-GB']), { day: 'numeric', month: 'long', year: 'numeric' });
const month = (ym) => new Date(ym + '-15').toLocaleDateString(pick(['sk-SK', 'en-GB']), { month: 'long', year: 'numeric' });
const chips = (list) => ({ chips: list });

/** Bear reports exist for Slovakia only. */
export const lensesFor = (map) => LENSES.filter((l) => l.id !== 'bears' || map.meta.bears);

/** Each lens gives a tile colour [r, g, b] or null, and a legend. `value` is the line shown in the tooltip. */
export const LENSES = [
  { id: 'terrain', name: ['Terén', 'Terrain'] },
  { id: 'elevation', name: ['Výška', 'Elevation'], alpha: 0.88, color: (x) => ramp(HEIGHT)(Math.sqrt(Math.max(0, x.mean - 95) / 1900)), legend: () => ({ bar: css(HEIGHT), from: '95 m', to: num(2000) + ' m', note: pick(['Priemerná nadmorská výška poľa', 'Average elevation of the tile']) }) },
  { id: 'forest', name: ['Lesy', 'Forest'], alpha: 0.9, color: (x) => ramp(WOOD)(x.forest / 100), legend: () => ({ bar: css(WOOD), from: '0 %', to: '100 %', note: pick(['Podiel lesa na poli', 'Share of the tile covered by trees']) }) },
  { id: 'crop', name: ['Polia', 'Cropland'], alpha: 0.9, color: (x) => ramp(FIELD)(x.crop / 100), legend: () => ({ bar: css(FIELD), from: '0 %', to: '100 %', note: pick(['Podiel ornej pôdy na poli', 'Share of the tile used as cropland']) }) },
  { id: 'parks', name: ['Národné parky', 'National parks'], alpha: 0.82, color: (x) => (x.park < 0 ? [226, 216, 194] : parse(PARKS[x.park])), legend: (m) => chips([...m.parks.map((p, i) => [PARKS[i], parkName(p)]), ['#e2d8c2', t('noPark')]]) },
  { id: 'bears', name: ['Medvede', 'Bears'], alpha: 0.9, color: (x, m) => ramp(BEARS)(Math.log10(1 + (m.districts[x.district].bears ?? 0)) / 2.85), value: (x, m) => t('bears') + ': ' + num(m.districts[x.district].bears ?? 0),
    legend: (m) => ({ bar: css(BEARS), from: '0', to: num(700), note: pick(['Hlásenia od ľudí za okres v roku 2026 do ' + day(m.meta.bears) + ', logaritmická stupnica. Nie je to počet medveďov.', 'Public reports per district in 2026 up to ' + day(m.meta.bears) + ', logarithmic scale. Not a count of bears.']) }) },
  { id: 'regions', name: ['Kraje', 'Regions'], alpha: 0.84, color: (x) => parse(REGION_COLORS[x.region]), legend: (m) => chips(m.regions.map((r, i) => [REGION_COLORS[i], regionName(r)])) },
  { id: 'districts', name: ['Okresy', 'Districts'], alpha: 0.78,
    color: (x) => { const v = 0.62 + hash(x.district, 5) * 0.62; return parse(REGION_COLORS[x.region]).map((c) => Math.min(255, c * v)); },
    legend: (m) => ({ note: pick(['Bratislava a Košice sú zobrazené ako jeden celok.', 'Bratislava and Košice are each shown as one unit.']), count: m.districts.length }) },
  { id: 'population', name: ['Obyvatelia', 'Population'], alpha: 0.9, color: (x) => ramp(PEOPLE)(Math.max(0, (Math.log10(1 + x.pop) - 1) / 3.7) ** 1.5), legend: () => ({ bar: css(PEOPLE), from: '0', to: num(50000) + '+', note: pick(['Ľudia na jednom poli, logaritmická stupnica', 'People per tile, logarithmic scale']) }) },
  { id: 'change', name: ['Vývoj', 'Change'], alpha: 0.9, color: (x, m) => { const v = muni(m, x).change; return v === null ? NONE : ramp(CHANGE)(0.5 + v / 30); }, value: (x, m) => { const v = muni(m, x).change; return v === null ? t('noData') : signed(v); },
    legend: () => ({ bar: css(CHANGE), from: '−15 %', to: '+15 %', note: pick(['Zmena počtu obyvateľov obce od sčítania 2021 do konca roka 2025', 'Change in the population of the municipality from the 2021 census to the end of 2025']) }) },
  { id: 'jobs', name: ['Bez práce', 'Jobless'], alpha: 0.9, color: (x, m) => { const v = muni(m, x).pdu; return v === null ? NONE : ramp(JOBS)(Math.sqrt(v / 25)); }, value: (x, m) => { const v = muni(m, x).pdu; return t('pdu') + ': ' + (v === null ? t('noData') : percent(v)); },
    legend: (m) => ({ bar: css(JOBS), from: '0 %', to: '25 %+', note: pick(['Podiel dostupných uchádzačov o prácu na obyvateľoch vo veku 15 až 64 rokov, ', 'Job seekers ready to work as a share of residents aged 15 to 64, ']) + month(m.meta.unemployment) }) },
  { id: 'vote', name: ['Voľby', 'Election'], alpha: 0.88, color: (x, m) => parse(partyOf(muni(m, x))[1]), value: (x, m) => { const o = muni(m, x); return partyOf(o)[0] + (o.winner >= 0 ? ' ' + percent(o.shares[o.winner]) : ''); },
    legend: (m) => {
      const won = PARTIES.map((p, i) => [p[1], p[0] + ' (' + num(m.munis.filter((o) => o.winner === i).length) + ')', m.munis.filter((o) => o.winner === i).length]).filter((c) => c[2]).sort((a, b) => b[2] - a[2]);
      return { ...chips([...won, ['#beb6a6', pick(['rovnosť alebo iná strana', 'tie or another party'])]]), note: pick(['Najsilnejšia strana v obci, voľby do NR SR 2023, a počet obcí. Farba nehovorí, koľko ľudí tam žije.', 'Strongest party in each municipality, 2023 parliamentary election, with the number of municipalities. Colour says nothing about how many people live there.']) };
    } },
];

export function applyLens(map, terrain, lens) {
  const data = terrain.lens.image.data;
  data.fill(0);
  if (lens.color) for (const x of map.tiles) if (x.home) data.set([...lens.color(x, map).map(Math.round), 255 * lens.alpha], x.i * 4);
  terrain.lens.needsUpdate = true;
  terrain.uniforms.lensOn.value = lens.color ? 1 : 0;
}

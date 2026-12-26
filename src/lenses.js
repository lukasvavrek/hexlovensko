import { REGION_COLORS } from './props.js';
import { hash } from './data.js';
import { metricOf, money, percent, signed, years } from './areas.js';
import { NO_WINNER, color, currentParty, currentYear, election, winner } from './elections.js';
import { moment, past, timeChips, timeColor } from './history.js';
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
const AGE = ['#2f7f6b', '#9cc79b', '#f3ecd2', '#c98fb0', '#6a2c6b'];
const LEARNED = ['#f3eeda', '#b9d3d6', '#6ea3bd', '#33688f', '#152f52'];
const EMPTY = ['#f3eedb', '#d8c6a4', '#a98f78', '#6d5a5c', '#2f2836'];
const FRESH = ['#efe7d3', '#e3c98f', '#a9bd6b', '#4f9367', '#14504a'];
const INCOME = ['#f4edd6', '#eccb74', '#c9973a', '#8a6a2a', '#3f3a1c'];
/** Ends of the income scale: euros of wage or crowns of pension. */
const [POOR, RICH] = COUNTRY === 'cz' ? [19500, 22300] : [1250, 2450];
const NONE = [190, 182, 166];
const muni = (map, x) => map.munis[x.muni];
const day = (iso) => new Date(iso + 'T12:00').toLocaleDateString(pick(['sk-SK', 'en-GB']), { day: 'numeric', month: 'long', year: 'numeric' });
const month = (ym) => new Date(ym + '-15').toLocaleDateString(pick(['sk-SK', 'en-GB']), { month: 'long', year: 'numeric' });
const chips = (list) => ({ chips: list });

/** Bear reports exist for Slovakia only. */
export const lensesFor = (map) => LENSES.filter((l) => l.id !== 'bears' || map.meta.bears);

/** The part of the scale to show, 0 to 1, and the area that stays bright while the rest fades. */
export const focus = { lo: 0, hi: 1, area: null };
const FADED = [214, 203, 180], SHADE = [43, 31, 23];

/** Highest value of the party scale: what nearly every municipality stays under, rounded up to tens. */
const tops = new Map();
function partyTop(m) {
  const id = currentParty() + currentYear();
  if (!tops.has(id)) {
    const e = election(), i = e.parties.indexOf(currentParty()), v = m.munis.map((o) => e.of(o)?.shares[i] ?? 0).sort((a, b) => a - b);
    tops.set(id, Math.max(10, Math.ceil(v[Math.floor(v.length * 0.98)] / 10) * 10));
  }
  return tops.get(id);
}
const partyResult = (x, m) => { const e = election(); return e.of(muni(m, x))?.shares[e.parties.indexOf(currentParty())] ?? null; };
/** A view of one census figure. `top` is the value at the end of the bar. A `bend` of 2 gives low values more of the bar. */
const censusLens = (id, group, name, stops, from, top, bend, note) => {
  const text = id === 'age' ? years : percent, of = (x, m) => muni(m, x).census[id];
  return { id, group, name, alpha: 0.9, scale: () => ({ stops, of, pos: (v) => (Math.max(0, v - from) / (top - from)) ** (1 / bend), back: (p) => from + (top - from) * p ** bend, text }),
    value: (x, m) => { const v = of(x, m); return pick(metricOf(id).name) + ': ' + (v === null ? t('noData') : text(v)); },
    legend: () => ({ from: num(from) + (id === 'age' ? '' : ' %'), to: num(top) + (id === 'age' ? '+' : ' %+'), note: pick(note) }) };
};
const metres = (v) => num(v) + ' m', whole = (v) => num(v) + ' %';

/**
 * A lens with a \`scale\` shows a number: \`of\` reads it, \`pos\` puts it on the colour bar (0 to 1) and \`back\` turns a place on the bar into the number.
 * Other lenses give a tile colour [r, g, b]. \`value\` is the line shown in the tooltip.
 */
export const LENSES = [
  { id: 'terrain', group: 0, name: ['Terén', 'Terrain'] },
  { id: 'elevation', group: 0, name: ['Výška', 'Elevation'], alpha: 0.88, scale: () => ({ stops: HEIGHT, of: (x) => x.mean, pos: (v) => Math.sqrt(Math.max(0, v - 95) / 1900), back: (p) => 95 + 1900 * p * p, text: metres }), legend: () => ({ from: '95 m', to: num(2000) + ' m', note: pick(['Priemerná nadmorská výška poľa', 'Average elevation of the tile']) }) },
  { id: 'forest', group: 0, name: ['Lesy', 'Forest'], alpha: 0.9, scale: () => ({ stops: WOOD, of: (x) => x.forest, pos: (v) => v / 100, back: (p) => p * 100, text: whole }), legend: () => ({ from: '0 %', to: '100 %', note: pick(['Podiel lesa na poli', 'Share of the tile covered by trees']) }) },
  { id: 'crop', group: 0, name: ['Polia', 'Cropland'], alpha: 0.9, scale: () => ({ stops: FIELD, of: (x) => x.crop, pos: (v) => v / 100, back: (p) => p * 100, text: whole }), legend: () => ({ from: '0 %', to: '100 %', note: pick(['Podiel ornej pôdy na poli', 'Share of the tile used as cropland']) }) },
  { id: 'parks', group: 0, name: ['Národné parky', 'National parks'], alpha: 0.82, color: (x) => (x.park < 0 ? [226, 216, 194] : parse(PARKS[x.park])), legend: (m) => chips([...m.parks.map((p, i) => [PARKS[i], parkName(p)]), ['#e2d8c2', t('noPark')]]) },
  { id: 'bears', group: 0, name: ['Medvede', 'Bears'], alpha: 0.9, scale: () => ({ stops: BEARS, of: (x, m) => m.districts[x.district].bears ?? 0, pos: (v) => Math.log10(1 + v) / 2.85, back: (p) => 10 ** (2.85 * p) - 1, text: (v) => num(v) }), value: (x, m) => t('bears') + ': ' + num(m.districts[x.district].bears ?? 0),
    legend: (m) => ({ from: '0', to: num(700), note: pick(['Hlásenia od ľudí za okres v roku 2026 do ' + day(m.meta.bears) + ', logaritmická stupnica. Nie je to počet medveďov.', 'Public reports per district in 2026 up to ' + day(m.meta.bears) + ', logarithmic scale. Not a count of bears.']) }) },
  { id: 'regions', group: 1, name: ['Kraje', 'Regions'], alpha: 0.84, color: (x) => parse(REGION_COLORS[x.region]), legend: (m) => chips(m.areas.regions.map((r, i) => [REGION_COLORS[i], r.name(), 'area', r.id])) },
  { id: 'districts', group: 1, name: ['Okresy', 'Districts'], alpha: 0.78,
    color: (x) => { const v = 0.62 + hash(x.district, 5) * 0.62; return parse(REGION_COLORS[x.region]).map((c) => Math.min(255, c * v)); }, value: (x, m) => m.districts[x.district].sk,
    legend: (m) => ({ note: pick(['Bratislava a Košice sú zobrazené ako jeden celok.', 'Bratislava and Košice are each shown as one unit.']), count: m.districts.length }) },
  { id: 'population', group: 2, name: ['Obyvatelia', 'Population'], alpha: 0.9, scale: () => ({ stops: PEOPLE, of: (x) => x.pop, pos: (v) => Math.max(0, (Math.log10(1 + v) - 1) / 3.7) ** 1.5, back: (p) => (p ? 10 ** (1 + 3.7 * p ** (2 / 3)) - 1 : 0), text: (v) => num(+v.toPrecision(2)) }), value: (x) => num(x.pop) + ' ' + t('people'), legend: () => ({ from: '0', to: num(50000) + '+', note: pick(['Ľudia na jednom poli, logaritmická stupnica', 'People per tile, logarithmic scale']) }) },
  { id: 'change', group: 2, name: ['Vývoj', 'Change'], alpha: 0.9, scale: () => ({ stops: CHANGE, of: (x, m) => muni(m, x).change, pos: (v) => 0.5 + v / 30, back: (p) => (p - 0.5) * 30, text: signed }), value: (x, m) => { const v = muni(m, x).change; return v === null ? t('noData') : signed(v); },
    legend: () => ({ from: '−15 %', to: '+15 %', note: pick(['Zmena počtu obyvateľov obce od sčítania 2021 do konca roka 2025', 'Change in the population of the municipality from the 2021 census to the end of 2025']) }) },
  { id: 'jobs', group: 2, name: ['Bez práce', 'Jobless'], alpha: 0.9, scale: () => ({ stops: JOBS, of: (x, m) => muni(m, x).pdu, pos: (v) => Math.sqrt(v / 25), back: (p) => 25 * p * p, text: percent }), value: (x, m) => { const v = muni(m, x).pdu; return t('pdu') + ': ' + (v === null ? t('noData') : percent(v)); },
    legend: (m) => ({ from: '0 %', to: '25 %+', note: pick(['Podiel dostupných uchádzačov o prácu na obyvateľoch vo veku 15 až 64 rokov, ', 'Job seekers ready to work as a share of residents aged 15 to 64, ']) + month(m.meta.unemployment) }) },
  { id: 'income', group: 2, name: ['Mzdy', 'Wages'], alpha: 0.9, scale: () => ({ stops: INCOME, of: (x, m) => m.areas.districts[muni(m, x).district].income, pos: (v) => (v - POOR) / (RICH - POOR), back: (p) => POOR + p * (RICH - POOR), text: money }),
    value: (x, m) => { const a = m.areas.districts[muni(m, x).district]; return a.name() + ': ' + money(a.income); }, legend: () => ({ from: money(POOR), to: money(RICH), note: pick(metricOf('income').note) }) },
  censusLens('age', 2, ['Vek', 'Age'], AGE, 32, 50, 1, ['Priemerný vek obyvateľov obce pri sčítaní 2021', 'Average age of residents in the 2021 census']),
  censusLens('degrees', 2, ['Vzdelanie', 'Education'], LEARNED, 0, 40, 1.3, ['Podiel ľudí s vysokoškolským vzdelaním medzi obyvateľmi od 15 rokov, sčítanie 2021', 'Share of residents aged 15 and over with a university degree, 2021 census']),
  { id: 'vote', group: 2, name: ['Voľby', 'Election'], alpha: 0.88, color: (x, m) => parse(winner(muni(m, x)).color),
    scale: (m) => { if (!currentParty()) return null; const top = partyTop(m); return { stops: ['#f6f0e0', color(currentParty()), '#1d1512'], of: partyResult, pos: (v) => v / top, back: (p) => p * top, text: percent }; },
    value: (x, m) => { if (currentParty()) { const v = partyResult(x, m); return currentParty() + ' ' + (v === null ? t('noData') : percent(v)); } const w = winner(muni(m, x)); return w.name + (w.share === undefined ? '' : ' ' + percent(w.share)); },
    legend: (m) => {
      const e = election();
      if (currentParty()) {
        const v = m.areas.country.vote(e.year);
        return { year: e.year, title: currentParty(), from: '0 %', to: partyTop(m) + ' %+', party: true, note: pick(['Podiel hlasov v obci. Celá krajina: ', 'Share of the vote in each municipality. Whole country: ']) + percent(v.shares[v.parties.indexOf(currentParty())]) };
      }
      const wins = e.parties.map(() => 0);
      for (const o of m.munis) { const w = e.of(o)?.winner; if (w >= 0) wins[w]++; }
      const won = e.parties.map((p, i) => [color(p), p + ' (' + num(wins[i]) + ')', 'party', p, wins[i]]).sort((a, b) => b[4] - a[4]);
      return { year: e.year, ...chips([...won, [NO_WINNER, pick(['rovnosť alebo bez údajov', 'tie or no data'])]]), note: pick(['Farba ukazuje najsilnejšiu stranu v obci, číslo počet takých obcí. Kliknite na stranu a uvidíte jej výsledky všade.', 'Colour shows the strongest party in each municipality, the number how many it won. Click a party to see its result everywhere.']) };
    } },
  censusLens('empty', 3, ['Prázdne byty', 'Empty homes'], EMPTY, 0, 60, 1, ['Podiel bytov vrátane rodinných domov, v ktorých pri sčítaní 2021 nikto obvykle nebýval. Patria sem aj chalupy.', 'Share of homes, houses included, where nobody usually lived in the 2021 census. Holiday cottages count too.']),
  censusLens('fresh', 3, ['Nové domy', 'New houses'], FRESH, 0, 60, 2, ['Podiel domov postavených po roku 2000 medzi všetkými domami so známym rokom výstavby, sčítanie 2021', 'Share of houses built after 2000 among all houses with a known year of construction, 2021 census']),
  { id: 'history', group: 4, name: ['História', 'History'], alpha: 0.86, color: timeColor, value: (x, m) => past(x, m), legend: (m) => ({ time: true, title: pick(moment().title), ...chips(timeChips(m)), note: pick(moment().note) }) },
];
export const LENS_GROUPS = [['Krajina', 'Land'], ['Správa', 'Administration'], ['Ľudia', 'People'], ['Bývanie', 'Housing'], ['Čas', 'Time']];
/** Lenses with their own button. The rest are in the menu. */
export const PINNED = ['terrain', 'regions', 'population', 'vote', 'history'];
export const bar = (scale) => css(scale.stops);
export const filtered = () => focus.lo > 0 || focus.hi < 1;

/** Colour of a tile for one drawing of the map, or null for plain terrain. The ends of the bar take in everything beyond them. */
export function painter(lens, map) {
  const scale = lens.scale?.(map);
  if (!scale) return lens.color ? (x) => lens.color(x, map) : null;
  const mix = ramp(scale.stops);
  return (x) => {
    const v = scale.of(x, map);
    if (v === null) return filtered() ? FADED : NONE;
    const p = Math.min(1, Math.max(0, scale.pos(v)));
    return p < focus.lo - 1e-9 || p > focus.hi + 1e-9 ? FADED : mix(p);
  };
}
/** Tiles inside the chosen part of the scale. */
export function countShown(lens, map) {
  const s = lens.scale(map);
  return map.tiles.filter((x) => { if (!x.home) return false; const v = s.of(x, map), p = v === null ? -1 : Math.min(1, Math.max(0, s.pos(v))); return p >= focus.lo - 1e-9 && p <= focus.hi + 1e-9; }).length;
}

export function applyLens(map, terrain, lens) {
  const data = terrain.lens.image.data, paint = painter(lens, map), inside = focus.area && focus.area.kind !== 'country' ? new Set(focus.area.tiles) : null;
  data.fill(0);
  if (paint || inside) for (const x of map.tiles) if (x.home) {
    const out = inside && !inside.has(x), c = paint?.(x);
    if (c) data.set([...c.map((v, i) => Math.round(out ? v * 0.45 + SHADE[i] * 0.55 : v)), 255 * lens.alpha], x.i * 4);
    else if (out) data.set([...SHADE, 130], x.i * 4);
  }
  terrain.lens.needsUpdate = true;
  terrain.uniforms.lensOn.value = paint || inside ? 1 : 0;
}

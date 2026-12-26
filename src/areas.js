// The country, its regions and districts: exact totals, comparisons and rankings.
import { currentYear, election } from './elections.js';
import { COUNTRY, YIELDS, num, pick, regionName, t } from './i18n.js';
import { YIELD_ICONS, UI } from './icons.js';

export const signed = (n) => { const v = Math.round(n * 10) / 10; return (v > 0 ? '+' : v < 0 ? '−' : '') + num(Math.abs(v), 1, 1) + ' %'; };
export const percent = (n) => num(n, 1, 1) + ' %';
export const money = (n) => num(n) + (COUNTRY === 'cz' ? ' Kč' : ' €');
export const years = (n) => num(n, 1, 1) + ' ' + t('years');
const share = (a, b) => (b ? (100 * a) / b : null);
/** Smaller municipalities stay out of rankings by share: a few families moving would put them first. */
export const MIN_PEOPLE = 1000;
/** Part of the residents that must have a census figure before an area shows its change. Partizánske has none, and it is half its district. */
const COVERED = 0.9;

/** Shares from the counts of the 2021 census. Null without data. Adults are 15 and older. */
function censusOf(row) {
  if (!row?.[0]) return { age: null, seniors: null, degrees: null, empty: null, fresh: null };
  const [people, sum, kids, seniors, degrees, homes, empty, houses, fresh] = row;
  return { age: sum / people, seniors: share(seniors, people), degrees: share(degrees, people - kids), empty: share(empty, homes), fresh: share(fresh, houses) };
}

/** Adds `areas` to the map: { country, regions, districts, list }. Each municipality gets its official district. */
export function setupAreas(map, totals, census) {
  map.munis.forEach((m, i) => { m.district = totals.of[i]; m.census = censusOf(census.munis[i]); });
  const make = (kind, id, name, inside, part) => {
    const rows = totals.areas.filter((_, d) => part(d)), raw = rows.reduce((a, r) => a.map((v, i) => v + r[i]));
    const tiles = map.tiles.filter((x) => x.home && inside(x)), munis = map.munis.filter((m) => part(m.district)).sort((a, b) => b.pop - a.pop);
    const votes = new Map(totals.elections.map((e) => [e.year, kind === 'country' ? e.country : e.districts.filter((_, d) => part(d)).reduce((a, r) => a.map((v, i) => v + r[i]))]));
    return {
      kind, id, name, tiles, munis, pop: raw[0], change: raw[1] < raw[0] * COVERED ? null : share(raw[1] - raw[2], raw[2]), pdu: (kind === 'country' && totals.rate) || share(raw[3], raw[4]),
      census: censusOf(munis.map((m) => census.munis[m.i]).filter(Boolean).reduce((a, r) => a.map((v, i) => v + r[i]), census.fields.map(() => 0))),
      yields: YIELDS.map((_, i) => tiles.reduce((s, x) => s + x.yields[i], 0)),
      cover: Object.fromEntries(['forest', 'crop', 'grass', 'built', 'water'].map((k) => [k, Math.round(tiles.reduce((s, x) => s + x[k], 0) / tiles.length)])),
      vote(y) {
        const v = votes.get(y), e = totals.elections.find((o) => o.year === y);
        if (!v?.[2]) return null;
        return { parties: e.parties ?? election(y).parties, turnout: share(v[1], v[0]), shares: v.slice(3).map((n) => share(n, v[2])) };
      },
    };
  };
  const country = make('country', 'all', () => t('country'), () => true, () => true);
  const regions = map.regions.map((r, i) => make('region', r.code, () => regionName(r), (x) => x.region === i, (d) => map.districts[d].region === i));
  const districts = map.districts.map((d, i) => Object.assign(make('district', 'd-' + map.plain(d.sk).replace(/[^a-z]+/g, '-'), () => d.sk, (x) => x.district === i, (k) => k === i), { region: regions[d.region], bears: d.bears }));
  country.income = census.income.country;
  regions.forEach((a, i) => { a.income = census.income.regions[i]; });
  districts.forEach((a, i) => { a.income = census.income.districts[i]; });
  map.areas = { country, regions, districts, list: new Map([country, ...regions, ...districts].map((a) => [a.id, a])) };
}

/** Share of one party in an area or municipality result, or null when it did not run or there is no data. */
const partyShare = (r, parties, party) => { const i = parties.indexOf(party); return r && i >= 0 ? r.shares[i] : null; };
const perTile = (a, i) => a.yields[i] / a.tiles.length;

/** A figure from the 2021 census. */
const counted = (id, group, name, text) => ({ id, group, name, icon: UI[id], lens: id === 'seniors' ? 'age' : id, census: true, of: (a) => a.census[id], muni: (m) => m.census[id], text, small: true });

/** What the rankings can sort by. `of` reads an area, `muni` a municipality. `lens` is the view that shows the same thing. */
export const METRICS = [
  { id: 'people', group: 0, name: ['Obyvatelia', 'Population'], icon: UI.population, lens: 'population', of: (a) => a.pop, muni: (m) => m.pop, text: (v) => num(v) },
  { id: 'change', group: 0, name: ['Zmena počtu obyvateľov od 2021', 'Population change since 2021'], icon: UI.change, lens: 'change', of: (a) => a.change, muni: (m) => m.change, text: signed, small: true },
  { id: 'jobs', group: 0, name: ['Nezamestnanosť', 'Unemployment'], icon: UI.jobs, lens: 'jobs', of: (a) => a.pdu, muni: (m) => m.pdu, text: percent, small: true },
  // Wages in Slovakia, old-age pensions in Czechia. The Czech and English texts in cs.js say so.
  { id: 'income', group: 0, name: ['Priemerná mzda', 'Average wage'], icon: UI.income, lens: 'income', of: (a) => a.income, text: money, note: ['Hrubá mesačná mzda v roku 2025 podľa miesta práce. Bratislava a Košice sú priemerom svojich okresov.', 'Gross monthly wage in 2025, by place of work. Bratislava and Košice are averages of their districts.'] },
  counted('age', 0, ['Priemerný vek', 'Average age'], years),
  counted('seniors', 0, ['Ľudia vo veku 65 a viac rokov', 'People aged 65 and over'], percent),
  counted('degrees', 0, ['Vysokoškolské vzdelanie', 'University degree'], percent),
  counted('empty', 1, ['Neobývané byty', 'Empty homes'], percent),
  counted('fresh', 1, ['Domy postavené po roku 2000', 'Houses built after 2000'], percent),
  { id: 'turnout', group: 2, year: true, name: ['Účasť', 'Turnout'], icon: UI.vote, of: (a) => a.vote(currentYear())?.turnout ?? null, muni: (m) => election().of(m)?.turnout ?? null, text: percent, small: true },
  { id: 'party', group: 2, year: true, name: ['Výsledok strany', 'Result of a party'], icon: UI.vote, lens: 'vote', of: (a, party) => { const v = a.vote(currentYear()); return v && partyShare(v, v.parties, party); }, muni: (m, party) => partyShare(election().of(m), election().parties, party), text: percent, small: true },
  { id: 'forest', group: 3, name: ['Lesy', 'Forest'], icon: UI.forest, lens: 'forest', of: (a) => a.cover.forest, text: percent },
  { id: 'crop', group: 3, name: ['Polia', 'Cropland'], icon: UI.crop, lens: 'crop', of: (a) => a.cover.crop, text: percent },
  ...YIELDS.map((y, i) => ({ id: y.id, group: 4, name: y.name, icon: YIELD_ICONS[y.id], color: y.color, yield: i, of: (a) => perTile(a, i), text: (v) => num(v, 1) })),
];
export const GROUPS = [['Ľudia', 'People'], ['Bývanie', 'Housing'], ['Voľby', 'Election'], ['Krajina', 'Land'], ['Výnosy na pole', 'Yields per tile']];
export const metricOf = (id) => METRICS.find((m) => m.id === id);

/** Sorted rows { item, value } for 'region', 'district' or 'muni'. */
export function ranking(map, metric, level, up = false, party = null) {
  const muni = level === 'muni', list = muni ? map.munis.filter((m) => !metric.small || m.pop >= MIN_PEOPLE) : map.areas[level + 's'];
  return list.map((item) => ({ item, value: muni ? metric.muni(item, party) : metric.of(item, party) })).filter((r) => r.value !== null && r.value !== undefined)
    .sort((a, b) => (up ? a.value - b.value : b.value - a.value));
}
/** Place of an area among its kind, counted from the highest value: [place, of how many]. */
export function placeOf(map, metric, area) {
  const rows = ranking(map, metric, area.kind), at = rows.find((r) => r.item === area);
  return at && [rows.filter((r) => r.value > at.value).length + 1, rows.length];
}

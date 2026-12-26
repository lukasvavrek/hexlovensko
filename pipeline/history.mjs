// Historical borders and strongholds for the history view, written to public/history*.json.
// Borders come from OpenHistoricalMap, which is in the public domain (CC0).
import fs from 'node:fs';
import path from 'node:path';
import { COUNTRY, COUNTRY_ID } from './countries.mjs';
import { ROOT, cached, get, readRaw } from './lib.mjs';

const cz = COUNTRY_ID === 'cz';
const DAYS = { 1910: '1910-07-01', 1918: '1918-12-01' };
/** OpenHistoricalMap has no Ung county after 1876, so its earlier outline fills the tiles no other county covers. */
const UNG = 2829531;

/** Known strongholds of the 9th century. The borders of Great Moravia are not known, so there are none here. Coordinates: Slovak and Czech Wikipedia. */
const SITES = cz ? [
  ['Mikulčice', 'Mikulčice', 48.8041, 17.0868], ['Staré Město', 'Staré Město', 49.0752, 17.4334], ['Pohansko', 'Pohansko', 48.729, 16.8966], ['Rajhrad', 'Rajhrad', 49.0902, 16.6039],
  ['Staré Zámky u Líšně', 'Staré Zámky near Líšeň', 49.2174, 16.7134], ['Znojmo-Hradiště', 'Znojmo-Hradiště', 48.8583, 16.0347], ['Olomouc', 'Olomouc', 49.5981, 17.2625],
  ['Levý Hradec', 'Levý Hradec', 50.1692, 14.3736], ['Budeč', 'Budeč', 50.1911, 14.2442], ['Pražský hrad', 'Prague Castle', 50.09, 14.4], ['Stará Kouřim', 'Stará Kouřim', 50, 14.99],
] : [
  ['Nitra', 'Nitra', 48.3186, 18.0864], ['Devín', 'Devín', 48.1736, 16.9783], ['Bratislavský hrad', 'Bratislava Castle', 48.1422, 17.1], ['Bojná – Valy', 'Bojná – Valy', 48.6111, 17.9958],
  ['Pobedim', 'Pobedim', 48.649, 17.8027], ['Ducové – Kostolec', 'Ducové – Kostolec', 48.6225, 17.8728], ['Majcichov', 'Majcichov', 48.2833, 17.6333], ['Kopčany', 'Kopčany', 48.7962, 17.1088], ['Čingov', 'Čingov', 48.9415, 20.4836],
];

/** Hungarian county name: [Slovak, English]. */
const COUNTIES = {
  Pozsony: ['Prešporská župa', 'Pressburg County'], Nyitra: ['Nitrianska župa', 'Nitra County'], Trencsén: ['Trenčianska župa', 'Trenčín County'], Turóc: ['Turčianska župa', 'Turiec County'], Árva: ['Oravská župa', 'Orava County'],
  Liptó: ['Liptovská župa', 'Liptov County'], Bars: ['Tekovská župa', 'Tekov County'], Hont: ['Hontianska župa', 'Hont County'], Zólyom: ['Zvolenská župa', 'Zvolen County'], Nógrád: ['Novohradská župa', 'Novohrad County'],
  'Gömör és Kishont': ['Gemersko-malohontská župa', 'Gemer-Malohont County'], Szepes: ['Spišská župa', 'Spiš County'], 'Abaúj-Torna': ['Abovsko-turnianska župa', 'Abov-Turňa County'], Sáros: ['Šarišská župa', 'Šariš County'],
  Zemplén: ['Zemplínska župa', 'Zemplín County'], Ung: ['Užská župa', 'Uh County'], Komárom: ['Komárňanská župa', 'Komárno County'], Esztergom: ['Ostrihomská župa', 'Esztergom County'], Győr: ['Rábska župa', 'Győr County'], Moson: ['Mošonská župa', 'Moson County'],
};
/** Lands by their OpenHistoricalMap name: [Czech, English, 1 if outside Czechoslovakia in 1918]. */
const LANDS = {
  1910: { Čechy: ['Čechy', 'Bohemia'], Morava: ['Morava', 'Moravia'], 'Rakouské Slezsko': ['Rakouské Slezsko', 'Austrian Silesia'], 'Provinz Schlesien': ['Pruské Slezsko', 'Prussian Silesia'], 'Österreich unter der Enns': ['Dolní Rakousy', 'Lower Austria'] },
  1918: { 'Země Česká': ['Země Česká', 'Land of Bohemia'], 'Země Moravská': ['Země Moravská', 'Land of Moravia'], 'Země Slezská': ['Země Slezská', 'Land of Silesia'], 'Provinz Schlesien': ['Německo', 'Germany', 1], 'Österreich unter der Enns': ['Rakousko', 'Austria', 1] },
};

const ohm = (query) => get('https://overpass-api.openhistoricalmap.org/api/interpreter', {
  method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent('[out:json][timeout:260];' + query),
});
const day = (s, missing) => (s ? (s + '-01-01').slice(0, 10) : missing);
const validOn = (e, d) => day(e.tags.start_date, '0000') <= d && day(e.tags.end_date, '9999') > d;
const county = (e) => (e.tags.name ?? e.tags['name:hu'] ?? (e.tags['name:sk'] === 'Šarišská župa' ? 'Sáros vármegye' : '')).replace(/ vármegye?$/, '');

export async function fetchHistory() {
  const [w, s, e, n] = COUNTRY.bbox;
  await cached('ohm-tags.json', () => ohm('rel[boundary=administrative][admin_level~"^[2-6]$"](' + [s, w, n, e] + ');out tags;'));
  for (const year of cz ? [1910, 1918] : [1910]) await cached('ohm-' + year + '.json', () => {
    const ids = readRaw('ohm-tags.json').elements.filter((x) => validOn(x, DAYS[year]) && x.tags.admin_level === (cz ? '4' : '5')).map((x) => x.id);
    return ohm('rel(id:' + (cz ? ids : [...ids, UNG]) + ');out geom;');
  });
}

/** `home` lists the tiles in map order. `near` gives their neighbours. The other helpers belong to the build script. */
export function writeHistory({ home, near, raster, fill, ringsOf, tileOfCell, tileFor }) {
  /** Gives every tile the unit that covers most of it. Tiles with none, and specks from imprecise borders, take the unit around them. */
  function assign(elements, name) {
    const names = [...new Set(elements.map(name))], count = new Map(home.map((t) => [t, new Map()]));
    const last = (e) => (e.id === UNG ? 0 : 1);
    const grid = raster();
    for (const e of [...elements].sort((a, b) => last(a) - last(b))) fill(grid, ringsOf(e), names.indexOf(name(e)));
    grid.forEach((v, c) => { const o = v >= 0 && count.get(tileOfCell(c)); if (o) o.set(v, (o.get(v) ?? 0) + 1); });
    const most = (o) => [...o].sort((a, b) => b[1] - a[1])[0]?.[0] ?? -1;
    const of = new Map(home.map((t) => [t, most(count.get(t))])), seen = new Set();
    for (const t of home) if (!seen.has(t)) {
      const part = [t];
      seen.add(t);
      for (const p of part) for (const n of near(p)) if (!seen.has(n) && of.get(n) === of.get(t)) { seen.add(n); part.push(n); }
      if (part.length < 3) for (const p of part) of.set(p, -1);
    }
    for (let left = home.length; home.some((t) => of.get(t) < 0); ) {
      const open = home.filter((t) => of.get(t) < 0);
      if (open.length >= left) throw new Error('tiles without a unit');
      left = open.length;
      const next = open.map((t) => { const o = new Map(); for (const n of near(t)) if (of.get(n) >= 0) o.set(of.get(n), (o.get(of.get(n)) ?? 0) + 1); return [t, most(o)]; });
      for (const [t, v] of next) of.set(t, v);
    }
    return { names, tiles: home.map((t) => of.get(t)) };
  }
  const moments = (cz ? [1910, 1918] : [1910]).map((year) => {
    const all = readRaw('ohm-' + year + '.json').elements, table = cz ? LANDS[year] : COUNTIES, name = cz ? (e) => e.tags.name : county;
    const { names, tiles } = assign(all.filter((e) => name(e) in table && (e.id === UNG || validOn(e, DAYS[year]))), name);
    const missing = names.filter((_, i) => !tiles.includes(i)), used = names.filter((n) => !missing.includes(n)), index = names.map((n) => used.indexOf(n));
    const out = tiles.map((i) => index[i]);
    console.log('history', year, used.map((n, i) => n + ' ' + out.filter((v) => v === i).length).join(', '));
    return { year, units: used.map((n) => (cz ? table[n] : [...table[n], n])), tiles: out };
  });
  // Slovakia kept the counties after 1918. Only the land south of the Danube, in Moson county, joined later.
  if (!cz) moments.push({ ...moments[0], year: 1918, units: moments[0].units.map((u) => (u[2] === 'Moson' ? [...u, 1] : u)) });
  const sites = SITES.map(([native, en, lat, lon]) => [native, en, ...tileFor(lon, lat)]);
  fs.writeFileSync(path.join(ROOT, COUNTRY.history), JSON.stringify({ sites, moments }));
}

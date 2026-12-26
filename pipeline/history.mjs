// Historical borders and strongholds for the history view, written to public/history*.json.
// Borders come from OpenHistoricalMap, which is in the public domain (CC0).
import fs from 'node:fs';
import path from 'node:path';
import { COUNTRY, COUNTRY_ID } from './countries.mjs';
import { ROOT, cached, get, readRaw } from './lib.mjs';

const cz = COUNTRY_ID === 'cz';
const DAYS = { 1582: '1582-07-01', 1910: '1910-07-01', 1918: '1918-12-01', 1942: '1942-07-01' };
/** OpenHistoricalMap has no Ung county after 1876, so its earlier outline fills the tiles no other county covers. */
const UNG = 2829531;

/** Known strongholds of the 9th century. The borders of Great Moravia are not known, so there are none here. Coordinates: Slovak and Czech Wikipedia. */
const SITES = cz ? [
  ['Mikulčice', 'Mikulčice', 48.8041, 17.0868], ['Staré Město', 'Staré Město', 49.0752, 17.4334], ['Pohansko', 'Pohansko', 48.729, 16.8966],
  ['Staré Zámky u Líšně', 'Staré Zámky near Líšeň', 49.2174, 16.7134], ['Znojmo-Hradiště', 'Znojmo-Hradiště', 48.8583, 16.0347], ['Olomouc', 'Olomouc', 49.5981, 17.2625],
  ['Levý Hradec', 'Levý Hradec', 50.1692, 14.3736], ['Budeč', 'Budeč', 50.1911, 14.2442], ['Pražský hrad', 'Prague Castle', 50.09, 14.4], ['Stará Kouřim', 'Stará Kouřim', 50, 14.99],
] : [
  ['Nitra', 'Nitra', 48.3186, 18.0864], ['Devín', 'Devín', 48.1736, 16.9783], ['Bratislavský hrad', 'Bratislava Castle', 48.1422, 17.1], ['Bojná – Valy', 'Bojná – Valy', 48.6111, 17.9958],
  ['Pobedim', 'Pobedim', 48.649, 17.8027], ['Ducové – Kostolec', 'Ducové – Kostolec', 48.6225, 17.8728], ['Majcichov', 'Majcichov', 48.2833, 17.6333], ['Čingov', 'Čingov', 48.9415, 20.4836],
];

/** Slovakia in 1582: [name, latitude, longitude]. Coordinates: Wikidata. There was no firm Ottoman border: many villages paid taxes to both sides. */
const OTTOMAN = [['Fiľakovo', 48.2717, 19.8253], ['Hajnáčka', 48.2181, 19.9553], ['Divín', 48.4483, 19.533], ['Modrý Kameň', 48.2436, 19.3331], ['Šomoška', 48.1714, 19.8569], ['Štúrovo', 47.7992, 18.7181]];
/** From the 1582 list of fortresses in Pálffy, Hadtörténelmi Közlemények 1995. */
const ROYAL = [['Komárno', 47.7633, 18.1283], ['Nové Zámky', 47.986, 18.1632], ['Šurany', 48.0872, 18.1861], ['Levice', 48.2217, 18.6008], ['Krupina', 48.35, 19.0669], ['Čabraď', 48.244, 19.1061], ['Bzovík', 48.3152, 19.0899], ['Zvolen', 48.5783, 19.1247],
  ['Vígľaš', 48.5556, 19.2947], ['Muráň', 48.7403, 20.0469], ['Veľký Blh', 48.445, 20.1172], ['Pukanec', 48.3533, 18.7228], ['Ľubietová', 48.75, 19.3667]];
/** Pledged to Poland from 1412 to 1772. Ruskinovce is left out: its position is not certain. */
const PLEDGED = [['Stará Ľubovňa', 49.3167, 20.6833], ['Podolínec', 49.2572, 20.5308], ['Hniezdne', 49.3, 20.6333], ['Spišská Nová Ves', 48.95, 20.5667], ['Poprad', 49.05, 20.3], ['Spišské Podhradie', 48.9989, 20.7531], ['Spišské Vlachy', 48.9497, 20.7972], ['Spišská Belá', 49.1858, 20.4567],
  ['Ľubica', 49.1206, 20.4483], ['Vrbov', 49.0889, 20.4236], ['Tvarožná', 49.0856, 20.4758], ['Spišská Sobota', 49.0656, 20.3169], ['Veľká', 49.0667, 20.2833], ['Stráže', 49.0572, 20.3253], ['Matejovce', 49.0811, 20.326]];

/** Hungarian county name: [Slovak, English]. */
const COUNTIES = {
  Pozsony: ['Prešporská župa', 'Pressburg County'], Nyitra: ['Nitrianska župa', 'Nitra County'], Trencsén: ['Trenčianska župa', 'Trenčín County'], Turóc: ['Turčianska župa', 'Turiec County'], Árva: ['Oravská župa', 'Orava County'],
  Liptó: ['Liptovská župa', 'Liptov County'], Bars: ['Tekovská župa', 'Tekov County'], Hont: ['Hontianska župa', 'Hont County'], Zólyom: ['Zvolenská župa', 'Zvolen County'], Nógrád: ['Novohradská župa', 'Novohrad County'],
  'Gömör és Kishont': ['Gemersko-malohontská župa', 'Gemer-Malohont County'], Szepes: ['Spišská župa', 'Spiš County'], 'Abaúj-Torna': ['Abovsko-turnianska župa', 'Abov-Turňa County'], Sáros: ['Šarišská župa', 'Šariš County'],
  Zemplén: ['Zemplínska župa', 'Zemplín County'], Ung: ['Užská župa', 'Uh County'], Komárom: ['Komárňanská župa', 'Komárno County'], Esztergom: ['Ostrihomská župa', 'Esztergom County'], Győr: ['Rábska župa', 'Győr County'], Moson: ['Mošonská župa', 'Moson County'],
};
/** Units by their OpenHistoricalMap name: [local name, English, 1 if outside Czechoslovakia in 1918]. Smaller units are drawn over the larger ones that contain them. */
const UNITS = !cz ? {
  1910: COUNTIES,
  1942: { 'Slovenská republika': ['Slovenská republika', 'Slovak Republic'], 'Magyar Királyság': ['Maďarsko', 'Hungary'], 'Deutsches Reich': ['Nemecko', 'Germany'] },
} : {
  1582: { Čechy: ['Čechy', 'Bohemia'], Morava: ['Morava', 'Moravia'], 'Země Koruny české': ['Slezsko', 'Silesia'], 'Österreichischer Reichskreis': ['Dolní Rakousy', 'Lower Austria'] },
  1910: { Čechy: ['Čechy', 'Bohemia'], Morava: ['Morava', 'Moravia'], 'Rakouské Slezsko': ['Rakouské Slezsko', 'Austrian Silesia'], 'Provinz Schlesien': ['Pruské Slezsko', 'Prussian Silesia'], 'Österreich unter der Enns': ['Dolní Rakousy', 'Lower Austria'] },
  1918: { 'Země Česká': ['Země Česká', 'Land of Bohemia'], 'Země Moravská': ['Země Moravská', 'Land of Moravia'], 'Země Slezská': ['Země Slezská', 'Land of Silesia'], 'Provinz Schlesien': ['Německo', 'Germany', 1], 'Österreich unter der Enns': ['Rakousko', 'Austria', 1] },
  1942: { 'Protektorat Böhmen und Mähren': ['Protektorát Čechy a Morava', 'Protectorate of Bohemia and Moravia'], 'Reichsgau Sudetenland': ['Říšská župa Sudety', 'Reichsgau Sudetenland'], 'Reichsgau Oberdonau': ['Říšská župa Horní Podunají', 'Reichsgau Oberdonau'],
    'Alpen- und Donau-Reichsgaue': ['Říšská župa Dolní Podunají', 'Reichsgau Niederdonau'], Bayern: ['Bavorsko', 'Bavaria'], 'Provinz Oberschlesien': ['Horní Slezsko', 'Upper Silesia'] },
};
const YEARS = Object.keys(UNITS).map(Number);
/** Places a unit held that are too small to survive the speck filter: [year, unit, latitude, longitude]. Germany took Petržalka and Devín in 1938. */
const SMALL = cz ? [] : [[1942, 'Deutsches Reich', 48.125, 17.112], [1942, 'Deutsches Reich', 48.1736, 16.9783]];
const nameOf = (e, year) => (UNITS[year] === COUNTIES ? county(e) : e.tags.name);

const ohm = (query) => get('https://overpass-api.openhistoricalmap.org/api/interpreter', {
  method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent('[out:json][timeout:260];' + query),
});
const day = (s, missing) => (s ? (s + '-01-01').slice(0, 10) : missing);
const validOn = (e, d) => day(e.tags.start_date, '0000') <= d && day(e.tags.end_date, '9999') > d;
const county = (e) => (e.tags.name ?? e.tags['name:hu'] ?? (e.tags['name:sk'] === 'Šarišská župa' ? 'Sáros vármegye' : '')).replace(/ vármegye?$/, '');

export async function fetchHistory() {
  const [w, s, e, n] = COUNTRY.bbox;
  await cached('ohm-tags.json', () => ohm('rel[boundary=administrative][admin_level~"^[2-6]$"](' + [s, w, n, e] + ');out tags;'));
  for (const year of YEARS) await cached('ohm-' + year + '.json', () => {
    const ids = readRaw('ohm-tags.json').elements.filter((x) => validOn(x, DAYS[year]) && nameOf(x, year) in UNITS[year]).map((x) => x.id);
    return ohm('rel(id:' + (UNITS[year] === COUNTIES ? [...ids, UNG] : ids) + ');out geom;');
  });
}

/** `home` lists the tiles in map order. `near` gives their neighbours. The other helpers belong to the build script. */
export function writeHistory({ home, near, raster, fill, ringsOf, tileOfCell, tileFor }) {
  /** Gives every tile the unit that covers most of it. Tiles with none, and specks from imprecise borders, take the unit around them. */
  function assign(elements, name) {
    const names = [...new Set(elements.map(name))], count = new Map(home.map((t) => [t, new Map()]));
    const size = (e) => (e.id === UNG ? Infinity : (e.bounds.maxlat - e.bounds.minlat) * (e.bounds.maxlon - e.bounds.minlon));
    const grid = raster();
    for (const e of [...elements].sort((a, b) => (size(a) < size(b) ? 1 : -1))) fill(grid, ringsOf(e), names.indexOf(name(e)));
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
  const moments = YEARS.map((year) => {
    const all = readRaw('ohm-' + year + '.json').elements, table = UNITS[year], name = (e) => nameOf(e, year);
    const { names, tiles } = assign(all.filter((e) => name(e) in table && (e.id === UNG || validOn(e, DAYS[year]))), name);
    for (const [y, n, lat, lon] of SMALL) if (y === year) { const at = tileFor(lon, lat).join(); tiles[home.findIndex((t) => t.q + ',' + t.r === at)] = names.indexOf(n); }
    const missing = names.filter((_, i) => !tiles.includes(i)), used = names.filter((n) => !missing.includes(n)), index = names.map((n) => used.indexOf(n));
    const out = tiles.map((i) => index[i]);
    console.log('history', year, used.map((n, i) => n + ' ' + out.filter((v) => v === i).length).join(', '));
    return { year, units: used.map((n) => (table === COUNTIES ? [...table[n], n] : table[n])), tiles: out };
  });
  // Slovakia kept the counties after 1918. Only the land south of the Danube, in Moson county, joined later.
  if (!cz) moments.push({ ...moments[0], year: 1918, units: moments[0].units.map((u) => (u[2] === 'Moson' ? [...u, 1] : u)) });
  const place = (kind) => ([name, lat, lon]) => [name, name, ...tileFor(lon, lat), kind];
  const sites = { 0: SITES.map(([native, en, lat, lon]) => [native, en, ...tileFor(lon, lat), 0]) };
  if (!cz) sites[1582] = [...OTTOMAN.map(place(1)), ...ROYAL.map(place(2)), ...PLEDGED.map(place(3))];
  fs.writeFileSync(path.join(ROOT, COUNTRY.history), JSON.stringify({ sites, moments }));
}

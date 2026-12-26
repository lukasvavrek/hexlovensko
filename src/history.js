// The history view: strongholds of the 9th century, old counties and lands, and today's regions.
import { REGION_COLORS } from './props.js';
import { COUNTRY, getLang, pick, regionName } from './i18n.js';

const cz = COUNTRY === 'cz';
/** Kinds of marked places: 0 stronghold, 1 Ottoman, 2 royal fortress, 3 town pledged to Poland. */
export const KINDS = [['#b3352b', ['hradisko', 'stronghold']], ['#2f7d4f', ['osmanská pevnosť', 'Ottoman fortress']], ['#b3352b', ['uhorská pevnosť', 'Hungarian fortress']], ['#b07d1e', ['mesto v zálohu Poľska', 'town pledged to Poland']]];
export const EMPTY = '#ddd0b3', ABROAD = '#8f877a';
const COUNTIES = ['#8f5a3c', '#c9a13b', '#7d8f8a', '#5f8f4e', '#b8573f', '#3f7f8c', '#8a6fae', '#d08a4a', '#4a6fa5', '#a3b04a', '#a8476a', '#5aa08a', '#d9b98a', '#6b7a3a', '#c77f8f', '#4f5f8f', '#8c3f35', '#7fb0c8', '#b98fc0', '#3f6b4f'];
const LANDS = { Slezsko: '#4f8f7a', 'Protektorát Čechy a Morava': '#c9a86a', 'Říšská župa Sudety': '#5d5a57', 'Říšská župa Horní Podunají': '#7b6f86', 'Říšská župa Dolní Podunají': '#8f8478', Bavorsko: '#6f8799', 'Horní Slezsko': '#4a5a78', 'Slovenská republika': '#c9a86a', Maďarsko: '#6f8f5a', Nemecko: '#5d5a57',
  Čechy: '#a8473c', Morava: '#d0a040', 'Rakouské Slezsko': '#4f8f7a', 'Pruské Slezsko': '#4a5a78', 'Dolní Rakousy': '#9a8fb0', 'Země Česká': '#a8473c', 'Země Moravská': '#d0a040', 'Země Slezská': '#4f8f7a' };
const SHADE = [63, 111, 158];

/** `year` 0 is the 9th century and 9999 is today. */
export const MOMENTS = [
  { year: 0, short: ['9. stor.', '9th c.'], title: ['Veľká Morava, 9. storočie', 'Great Moravia, 9th century'],
    note: ['Mapa ukazuje známe hradiská. Nestáli všetky naraz a mnohé opevnili až koncom storočia. Presné hranice Veľkej Moravy nepoznáme, preto ich nekreslí.', 'The map shows known strongholds. Not all of them stood at the same time, and many were fortified only late in the century. The exact borders of Great Moravia are not known, so it does not draw them.'] },
  { year: 1582, short: ['1582', '1582'], title: ['Osmanské pohraničie, 1582', 'Ottoman frontier, 1582'],
    note: ['Uhorsku vládli Habsburgovci a na juhu susedilo s Osmanskou ríšou. Pevná hranica neexistovala: mnohé dediny platili dane obom stranám. Preto mapa ukazuje len pevnosti. Spišské mestá boli v zálohu Poľska od roku 1412 do roku 1772.', 'Hungary was ruled by the Habsburgs and faced the Ottoman Empire in the south. There was no firm border: many villages paid taxes to both sides. That is why the map shows only fortresses. The Spiš towns were pledged to Poland from 1412 to 1772.'] },
  { year: 1910, short: ['1910', '1910'], title: ['Uhorské kráľovstvo, 1910', 'Kingdom of Hungary, 1910'],
    note: ['Celé územie dnešného Slovenska patrilo Uhorsku a delilo sa na župy. Hranice Užskej župy sú staršie, z rokov 1860 až 1876.', 'All of present-day Slovakia belonged to Hungary and was divided into counties. The borders of Uh County are older, from 1860 to 1876.'] },
  { year: 1918, short: ['1918', '1918'], title: ['Česko-Slovensko, 1918', 'Czechoslovakia, 1918'],
    note: ['Štát vznikol 28. októbra 1918 a územie preberal ešte ďalšie mesiace. Hranicu s Maďarskom určila Trianonská zmluva v roku 1920. Odtiene ukazujú župy, ktoré zostali do konca roka 1922. Petržalka pripadla k republike v roku 1919, Jarovce, Rusovce a Čunovo v roku 1947.', 'The state was founded on 28 October 1918 and took over the territory in the months that followed. The Treaty of Trianon set the border with Hungary in 1920. Shades show the counties, which lasted until the end of 1922. Petržalka joined in 1919, Jarovce, Rusovce and Čunovo in 1947.'] },
  { year: 1942, short: ['1942', '1942'], title: ['Druhá svetová vojna, 1942', 'Second World War, 1942'],
    note: ['Juh s Košicami pripadol Maďarsku po Viedenskej arbitráži v roku 1938, pás na východe v roku 1939. Petržalku a Devín zabralo Nemecko. Slovenská republika bola diktatúra závislá od nacistického Nemecka. V roku 1942 jej úrady deportovali asi 57 000 Židov, väčšinu z nich nacisti zavraždili. Hranica je približná.', 'The south with Košice went to Hungary under the Vienna Award of 1938, a strip in the east in 1939. Germany took Petržalka and Devín. The Slovak Republic was a dictatorship dependent on Nazi Germany. In 1942 its authorities deported about 57,000 Jews, most of whom the Nazis murdered. The border is approximate.'] },
  { year: 9999, short: ['Dnes', 'Today'], title: ['Slovenská republika dnes', 'Slovak Republic today'],
    note: ['Osem krajov. Samostatná republika vznikla 1. januára 1993.', 'Eight regions. The independent republic was founded on 1 January 1993.'] },
];

let data = null, pending = null, at = 0;
export const moment = () => MOMENTS[at];
export const momentIndex = () => at;
export const setMoment = (i) => { at = i; };
export const timeReady = () => !!data;

/** Loads the history file once. A failed download can be tried again. */
export function loadTime(map) {
  return (pending ??= fetch(document.documentElement.dataset.history).then((r) => {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }).then(({ sites, moments }) => {
    const home = map.tiles.filter((x) => x.home), byYear = new Map();
    for (const { year, units, tiles } of moments) byYear.set(year, { units, of: new Map(home.map((x, i) => [x, tiles[i]])) });
    const places = Object.entries(sites).map(([year, list]) => [+year, list.map(([native, en, q, r, kind]) => ({ native, en, kind, tile: map.byKey.get(q * 1000 + r) }))]);
    data = { byYear, sites: new Map(places) };
    return data;
  }).catch((e) => { pending = null; throw e; }));
}

/** Marked places of the current moment. Empty when the moment is drawn with borders. */
export const sites = (year = moment().year) => data?.sites.get(year) ?? [];
export const siteName = (s) => (getLang() === 'en' ? s.en : s.native);
/** The old unit a tile belonged to, or undefined for the 9th century and today. */
export const unitOf = (x, year = moment().year) => { const m = data?.byYear.get(year); return m?.of.get(x); };
const unit = (year, i) => data.byYear.get(year).units[i];
const joined = (u) => !u[cz ? 2 : 3];
const unitColor = (year, i) => {
  const u = unit(year, i);
  if (year === 1918 && !joined(u)) return ABROAD;
  return LANDS[u[0]] ?? COUNTIES[i];
};
const unitName = (u) => u[getLang() === 'en' ? 1 : 0];
const outside = () => pick(['mimo Česko-Slovenska', 'outside Czechoslovakia']);

/** One line about a tile: its county or land in that year. */
export function past(x, map, year = moment().year) {
  if (year === 9999) return regionName(map.regions[x.region]);
  if (!data) return '';
  if (data.sites.has(year)) return sites(year).filter((s) => s.tile === x).map((s) => siteName(s) + (s.kind ? ' (' + pick(KINDS[s.kind][1]) + ')' : '')).join(', ');
  const u = unit(year, unitOf(x, year));
  return unitName(u) + (cz || !u[2] ? '' : ' (' + u[2] + ')') + (year === 1918 && !joined(u) ? ', ' + outside() : '');
}
export function timeColor(x, map) {
  const { year } = moment(), rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  if (year === 9999) return rgb(REGION_COLORS[x.region]);
  if (!data) return rgb(EMPTY);
  if (data.sites.has(year)) { const s = sites().find((p) => p.tile === x); return rgb(s ? KINDS[s.kind][0] : EMPTY); }
  const i = unitOf(x, year), u = unit(year, i);
  if (year === 1918 && !cz && joined(u)) return SHADE.map((c) => c * (0.78 + ((i * 7) % 20) / 38));
  return rgb(unitColor(year, i));
}
export function timeChips(map) {
  const { year } = moment();
  if (year === 9999) return map.regions.map((r, i) => [REGION_COLORS[i], regionName(r)]);
  if (!data) return [];
  if (data.sites.has(year)) return [...new Set(sites().map((s) => s.kind))].map((k) => [KINDS[k][0], pick(KINDS[k][1])]);
  if (year === 1918 && !cz) return [['rgb(' + SHADE + ')', pick(['Česko-Slovensko', 'Czechoslovakia'])], [ABROAD, outside()]];
  return data.byYear.get(year).units.map((u, i) => [unitColor(year, i), cz ? unitName(u) + (year === 1918 && !joined(u) ? ', ' + outside() : '') : unitName(u).replace(/ (župa|County)$/, '')]).sort((a, b) => a[1].localeCompare(b[1]));
}

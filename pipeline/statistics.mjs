// Official statistics per municipality: 2023 election, unemployment, population change. Joined by the
// six-digit municipality code, which OpenStreetMap keeps in the `ref` tag.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { COUNTRY } from './countries.mjs';
import { cached, get, rawPath, readRaw, sparql } from './lib.mjs';

const BROWSER = { headers: { 'User-Agent': 'Mozilla/5.0' } }; // the labour office sends an empty file to unknown clients
const ELECTION = 'https://volby.statistics.sk/nrsr/nrsr2023/files/csv/';
export const UNEMPLOYMENT_MONTH = '2026-11';

/** The statistical office refuses some networks, so fall back to the copy in the Internet Archive. */
const election = (file) => get(ELECTION + file).catch(() => get('https://web.archive.org/web/2024id_/' + ELECTION + file));

export async function fetchStatistics() {
  await cached('nrsr2023-votes.csv', () => election('NRSR2023_SK_tab03e.csv'));
  await cached('nrsr2023-turnout.csv', () => election('NRSR2023_SK_tab02e.csv'));
  const [y, m] = UNEMPLOYMENT_MONTH.split('-');
  await cached('unemployment-' + UNEMPLOYMENT_MONTH + '.xlsx', () => get('https://www.upsvr.gov.sk/buxus/docs/statistic/mesta_a_oibce_-_mesacne/' + y + '/UoZobce_MS_' + y.slice(2) + m + '.xlsx', BROWSER));
  await fetchPopulationHistory();
}

export const fetchPopulationHistory = () => cached('wd-population-history.json', () => sparql(`
SELECT ?m ?pop ?d WHERE {
  { ?m wdt:P31/wdt:P279* ${COUNTRY.municipality} } UNION { VALUES ?m { ${COUNTRY.extra} } }
  ?m p:P1082 ?s . ?s ps:P1082 ?pop ; pq:P585 ?d
}`));
/** Population on one day, by Wikidata id. */
export const populationOn = (day) => new Map(readRaw('wd-population-history.json').results.bindings.filter((b) => b.d.value.startsWith(day)).map((b) => [b.m.value.split('/').pop(), +b.pop.value]));

export function csv(name, comma = ',') {
  const rows = [];
  let row = [], cell = '', quoted = false;
  const text = new TextDecoder().decode(fs.readFileSync(rawPath(name))); // drops the byte order mark
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += c; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === comma) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.trim()); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell.trim()]);
  const head = rows.shift();
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

/** Files of a zip archive as { name: () => Buffer }. */
export function unzip(buf) {
  const files = {};
  const end = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  for (let p = buf.readUInt32LE(end + 16), n = buf.readUInt16LE(end + 10); n--; ) {
    const len = buf.readUInt16LE(p + 28), at = buf.readUInt32LE(p + 42), data = at + 30 + buf.readUInt16LE(at + 26) + buf.readUInt16LE(at + 28);
    const raw = buf.subarray(data, data + buf.readUInt32LE(p + 20));
    files[buf.toString('utf8', p + 46, p + 46 + len)] = () => (buf.readUInt16LE(at + 8) ? zlib.inflateRawSync(raw) : raw);
    p += 46 + len + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
  }
  return files;
}

/** Rows of one worksheet as { column letter: text }. */
function xlsx(name, sheet) {
  const files = unzip(fs.readFileSync(rawPath(name)));
  const plain = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const strings = [...files['xl/sharedStrings.xml']().toString('utf8').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => plain([...m[1].matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((t) => t[1]).join('')));
  return [...files['xl/worksheets/' + sheet + '.xml']().toString('utf8').matchAll(/<row [\s\S]*?<\/row>/g)].map(([row]) =>
    Object.fromEntries([...row.matchAll(/<c r="([A-Z]+)\d+"([^>]*)><v>([^<]*)<\/v>/g)].map(([, col, attrs, v]) => [col, attrs.includes('t="s"') ? strings[v] : v])));
}

export const slug = (s) => s.normalize('NFD').replace(/[^\p{L}\d]/gu, '').toLowerCase();
export const cityOf = (name) => name.match(/^(Bratislava|Košice)\s*-/)?.[1];

/** Adds change (%), pdu (%), turnout (%), shares (% per party) and winner to each municipality. Returns the parties. */
export function addStatistics(munis) {
  const byCode = new Map(munis.map((m) => [m.code, m])), city = Object.fromEntries(['Bratislava', 'Košice'].map((n) => [n, munis.find((m) => m.sk === n)]));
  const find = (code, name) => city[cityOf(name)] ?? byCode.get(code);
  const lost = { votes: new Set(), unemployment: [] }, people = [0, 0], codeAt = new Map(), total = new Map();
  for (const r of csv('nrsr2023-votes.csv')) {
    const name = r['Názov obce'], code = r['Kód obce'], party = r['Názov politického subjektu'], n = +r['Počet platných hlasov'];
    codeAt.set(slug(r['Názov okresu']) + '|' + slug(name), code);
    total.set(party, (total.get(party) ?? 0) + n);
    const m = find(code, name);
    if (!m) { lost.votes.add(name); continue; }
    m.votes ??= new Map();
    m.votes.set(party, (m.votes.get(party) ?? 0) + n);
  }
  for (const r of csv('nrsr2023-turnout.csv')) {
    const m = find(r['Kód obce'], r['Názov obce']);
    people[0] += +r['Počet zapísaných voličov'];
    people[1] += +r['Počet zúčastnených voličov'];
    if (!m) continue;
    m.listed = (m.listed ?? 0) + +r['Počet zapísaných voličov'];
    m.came = (m.came ?? 0) + +r['Počet zúčastnených voličov'];
  }
  let district = '';
  for (const r of xlsx('unemployment-' + UNEMPLOYMENT_MONTH + '.xlsx', 'sheet3')) {
    if (!r.B || !r.H) continue;
    district = r.A ?? district;
    // The table shortens one long name.
    const m = find(codeAt.get(slug(district) + '|' + slug(r.B.replace(/Michalov\.$/, 'Michalovciach'))), r.B);
    if (!m) { lost.unemployment.push(district + ' / ' + r.B); continue; }
    m.seekers = (m.seekers ?? 0) + +r.I;
    m.workers = (m.workers ?? 0) + +r.H;
  }
  return finish(munis, total, people, 11, { lostVotes: [...lost.votes], lostUnemployment: lost.unemployment });
}

const pct = (a, b) => (b ? +((100 * a) / b).toFixed(1) : null);

/** Turns the sums collected on each municipality into the published figures. `total` holds national votes per party, `people` the listed voters and those who came. */
export function finish(munis, total, people, size, lost) {
  const census = populationOn(COUNTRY.census);
  const all = [...total.values()].reduce((a, b) => a + b), parties = [...total].sort((a, b) => b[1] - a[1]).slice(0, size).map(([name, n]) => ({ name, share: +((100 * n) / all).toFixed(2) }));
  for (const m of munis) {
    m.change = census.has(m.q) ? pct(m.pop - census.get(m.q), census.get(m.q)) : null;
    m.pdu ??= pct(m.seekers, m.workers);
    m.turnout = pct(m.came, m.listed);
    const votes = [...(m.votes ?? [])].sort((a, b) => b[1] - a[1]), sum = votes.reduce((s, v) => s + v[1], 0);
    m.shares = parties.map((p) => pct(m.votes?.get(p.name) ?? 0, sum));
    // -1: no data, -2: tie, -3: a party outside the list
    m.winner = !sum ? -1 : votes[0][1] === votes[1]?.[1] ? -2 : parties.findIndex((p) => p.name === votes[0][0]);
    if (sum && m.winner === -1) m.winner = -3;
  }
  console.log('statistics', { votes: all, noVotes: munis.filter((m) => !m.votes).map((m) => m.sk), noPdu: munis.filter((m) => m.pdu === null).map((m) => m.sk), noChange: munis.filter((m) => m.change === null).map((m) => m.sk), ...lost });
  console.log('parties', parties.map((p) => p.name.slice(0, 24) + ' ' + p.share).join(' | '));
  return Object.assign(parties, { total, people });
}

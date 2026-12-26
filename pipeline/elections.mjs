// Earlier parliamentary elections, per municipality. The latest one comes from statistics.mjs and stays in the main map file.
import fs from 'node:fs';
import path from 'node:path';
import XLSX from 'xlsx';
import { COUNTRY, COUNTRY_ID } from './countries.mjs';
import { ROOT, cached, get, rawPath } from './lib.mjs';
import { cityOf, csv, slug, unzip } from './statistics.mjs';

const cz = COUNTRY_ID === 'cz';
/** Parties kept per election: those above this share of the national vote, and any that came first in a municipality. */
const MIN_SHARE = 1;

// The Slovak statistical office refuses some networks, so its files come from the Internet Archive.
const SK = (stamp, file) => 'https://web.archive.org/web/' + stamp + 'id_/https://volby.statistics.sk/nrsr/' + file;
const SLOVAK = {
  2006: { zip: SK('20230804125103', 'nrsr2006/files/nrsr_xls.zip'), table: 'Tab10_Okresy_Obce.xls' },
  2010: { zip: SK('20240703210744', 'nrsr2010/files/xls.zip'), table: 'tab10_okr_w.xls' },
  2012: { zip: SK('20240529074817', 'nrsr2012/files/xls.zip'), table: 'tab10_okr_w.xls' },
  2016: { votes: SK('20170911053148', 'nrsr2016/files/xlsx/Vysledky_pre_PS_obce.xlsx'), turnout: SK('20170823093011', 'nrsr2016/files/xlsx/Suhrnne_vysledky_obce.xlsx') },
  2020: { votes: SK('20220126172204', 'nrsr2020/files/xlsx/NRSR_2020_SK_tab03e.xlsx'), turnout: SK('20220126185437', 'nrsr2020/files/xlsx/NRSR_2020_SK_tab02e.xlsx') },
};
const CZ = 'https://www.volby.cz/opendata/';
const CZECH = {
  2006: ['ps2006/PS2006_reg_20230428_csv.zip', 'ps2006/PS2006_data_20230224_csv.zip'],
  2010: ['ps2010/PS2010_reg_20230428_csv.zip', 'ps2010/PS2010_data_20230224_csv.zip'],
  2013: ['ps2013/PS2013_reg_20230428_csv.zip', 'ps2013/PS2013_data_20230224_csv.zip'],
  2017: ['ps2017nss/PS2017reg20171122_csv.zip', 'ps2017nss/PS2017data20171122_csv.zip'],
  2021: ['ps2021/PS2021reg20211010_csv.zip', 'ps2021/PS2021_data_20211010_csv.zip'],
};

export async function fetchElections() {
  if (cz) for (const [year, [reg, data]] of Object.entries(CZECH)) {
    const part = (zip, file) => cached('ps' + year + '-' + file + '.csv', async () => { const f = unzip(await get(CZ + zip)); return f['csv_od/' + file + '.csv']?.() ?? new TextDecoder('windows-1250').decode(f[file + '.csv']()); });
    await part(reg, 'psrkl');
    await part(data, 'pst4p');
    await part(data, 'pst4');
  }
  else for (const [year, s] of Object.entries(SLOVAK)) {
    if (s.zip) await cached('nrsr' + year + '.xls', async () => unzip(await get(s.zip))[s.table]());
    else for (const k of ['votes', 'turnout']) await cached('nrsr' + year + '-' + k + '.xlsx', () => get(s[k]));
  }
}

const sheets = (name) => { const b = XLSX.read(fs.readFileSync(rawPath(name))); return b.SheetNames.map((n) => XLSX.utils.sheet_to_json(b.Sheets[n], { header: 1, defval: '' })); };
const int = (v) => +String(v).replace(/\s/g, '') || 0;
const clean = (s) => String(s).replace(/\s+/g, ' ').trim();

/** Each reader calls vote(municipality, party, votes) and came(municipality, listed, came). */
function readCzech(year, munis, vote, came) {
  const byCode = new Map(munis.map((m) => [m.code, m])), comma = year === '2017' ? ';' : ',';
  const whole = new Map(csv('ps2025-places.csv').map((r) => [r.OBEC, r.OBEC_PREZ])), find = (r) => byCode.get(whole.get(r.OBEC) ?? r.OBEC);
  const party = new Map(csv('ps' + year + '-psrkl.csv', comma).map((r) => [r.KSTRANA, clean(r.NAZEV_STRK)]));
  for (const r of csv('ps' + year + '-pst4p.csv', comma)) vote(find(r), party.get(r.KSTRANA), +r.POC_HLASU, r.OBEC);
  for (const r of csv('ps' + year + '-pst4.csv', comma)) came(find(r), +r.VOL_SEZNAM, +r.VYD_OBALKY);
}

function readSlovak(year, munis, vote, came) {
  const byCode = new Map(munis.map((m) => [m.code, m])), city = Object.fromEntries(COUNTRY.cities.map((n) => [n, munis.find((m) => m.sk === n)]));
  const find = (code, name) => city[cityOf(name)] ?? byCode.get(String(code));
  if (year === '2016') {
    const [rows] = sheets('nrsr2016-votes.xlsx'), head = rows[2];
    for (const r of rows.slice(4)) if (r[6]) head.forEach((p, i) => { if (i > 8 && p) vote(find(r[6], r[7]), clean(p), int(r[i]), r[7]); });
    for (const r of sheets('nrsr2016-turnout.xlsx')[0].slice(4)) if (r[6]) came(find(r[6], r[7]), int(r[9]), int(r[10]));
    return;
  }
  if (year === '2020') {
    for (const r of sheets('nrsr2020-votes.xlsx')[0].slice(4)) if (r[6]) vote(find(r[6], r[7]), clean(r[9]), int(r[10]), r[7]);
    for (const r of sheets('nrsr2020-turnout.xlsx')[0].slice(4)) if (r[6]) came(find(r[6], r[7]), int(r[9]), int(r[10]));
    return;
  }
  // Older tables have names only. Municipalities come first, then the row of their district, which also serves as a checksum.
  const codes = new Map(csv('nrsr2023-votes.csv').map((r) => [slug(r['Názov okresu']) + '|' + slug(r['Názov obce']), r['Kód obce']]));
  let open = [], districts = 0;
  for (const rows of sheets('nrsr' + year + '.xls')) {
    const head = rows[2];
    for (const r of rows.slice(4)) {
      const name = clean(r[0]);
      if (!name) continue;
      if (!name.startsWith('Okres ')) { open.push(r); continue; }
      const sum = open.reduce((s, o) => s + int(o[1]), 0);
      if (sum !== int(r[1])) throw new Error(year + ' ' + name + ': municipalities have ' + sum + ' votes, the district ' + r[1]);
      districts++;
      for (const o of open) {
        const n = clean(o[0]), m = find(codes.get(slug(name.slice(6)) + '|' + slug(n)), n);
        head.forEach((p, i) => { if (i > 1 && clean(p)) vote(m, clean(p), int(o[i]), name + ' / ' + n); });
      }
      open = [];
    }
  }
  if (districts !== 79) throw new Error(year + ': ' + districts + ' districts');
}

/** Long ballot names to the short names the site uses. The site gives each short name its colour, in src/elections.js. */
const NAMES = cz ? [
  [/^SPOLU/, 'SPOLU'], [/^Občanská demokratická strana$/, 'ODS'], [/sociálně demokratická$/, 'ČSSD'], [/^Komunistická/, 'KSČM'], [/^Křesťan/, 'KDU-ČSL'], [/^Strana zelených/, 'Zelení'], [/^SNK/, 'SNK ED'],
  [/^NEZÁVISLÍ DEMOKRATÉ/, 'Nezávislí demokraté'], [/^Národní strana/, 'Národní strana'], [/^TOP 09/, 'TOP 09'], [/^Věci veřejné/, 'Věci veřejné'], [/ZEMANOVCI/, 'SPOZ'], [/^Suverenita/, 'Suverenita'], [/^Dělnická/, 'DSSS'],
  [/^ANO 2011/, 'ANO'], [/^Úsvit/, 'Úsvit'], [/^Česká pirátská/, 'Piráti'], [/^Strana svobodných/, 'Svobodní'], [/^HLAVU/, 'Hlavu vzhůru'], [/^Svoboda a přímá/, 'SPD'], [/^STAROSTOVÉ/, 'STAN'], [/^PIRÁTI a/, 'Piráti a STAN'],
  [/^PŘÍSAHA/, 'Přísaha'], [/^Trikolora/, 'Trikolora'], [/^VOLNÝ/, 'Volný blok'],
] : [
  [/^SMER/, 'Smer'], [/^SDKÚ/, 'SDKÚ-DS'], [/^(SNS$|Slovenská národná)/, 'SNS'], [/^SMK/, 'SMK'], [/^Magyar/, 'MKS'], [/^ĽS - HZDS/, 'ĽS-HZDS'], [/^(KDH$|Kresťanskodemokratické)/, 'KDH'], [/^KSS/, 'KSS'], [/^SF$/, 'Slobodné fórum'],
  [/^ANO$/, 'ANO'], [/^HZD$/, 'HZD'], [/^NÁDEJ/, 'Nádej'], [/^OKS/, 'OKS'], [/^(SaS$|Sloboda a Solidarita)/, 'SaS'], [/^MOST/, 'Most-Híd'], [/^SDĽ/, 'SDĽ'], [/^(ĽSNS|ĽS Naše|Kotlebovci)/, 'ĽSNS'], [/^SRK/, 'SRK'],
  [/^(OĽaNO$|OBYČAJNÍ ĽUDIA a nez)/, 'OĽaNO'], [/^99/, '99 %'], [/^Zmena zdola/, 'Zmena zdola'], [/^SSS/, 'SSS-NM'], [/^SME RODINA/, 'Sme rodina'], [/^#SIEŤ/, 'Sieť'], [/^Koalícia Progresívne/, 'PS a Spolu'], [/^ZA ĽUDÍ/, 'Za ľudí'],
  [/^DOBRÁ/, 'Dobrá voľba'], [/^VLASŤ/, 'Vlasť'],
];
const short = (name) => { const n = NAMES.find(([re]) => re.test(name)); if (!n) throw new Error('no short name for ' + name); return n[1]; };
const pct = (a, b) => (b ? +((100 * a) / b).toFixed(1) : null);

/** Writes one row per municipality, in the order of the main map file: [turnout, winner, ...shares], or 0 without data. Returns the counts behind them. */
export function writeElections(munis) {
  const out = [], counts = [];
  for (const year of Object.keys(cz ? CZECH : SLOVAK)) {
    const votes = new Map(), people = new Map(), total = new Map(), lost = new Map(), sum = [0, 0];
    (cz ? readCzech : readSlovak)(year, munis, (m, party, n, place) => {
      if (!party) throw new Error(year + ': vote without a party');
      total.set(party, (total.get(party) ?? 0) + n);
      if (!m) { lost.set(place, (lost.get(place) ?? 0) + n); return; }
      if (!votes.has(m)) votes.set(m, new Map());
      votes.get(m).set(party, (votes.get(m).get(party) ?? 0) + n);
    }, (m, listed, came) => { sum[0] += listed; sum[1] += came; if (m) { const p = people.get(m) ?? [0, 0]; people.set(m, [p[0] + listed, p[1] + came]); } });
    const all = [...total.values()].reduce((a, b) => a + b), won = new Map();
    for (const v of votes.values()) {
      const [a, b] = [...v].sort((x, y) => y[1] - x[1]);
      if (a[1] && a[1] !== b?.[1]) won.set(a[0], (won.get(a[0]) ?? 0) + 1);
    }
    const parties = [...total].filter(([n, v]) => won.has(n) || (100 * v) / all >= MIN_SHARE).sort((a, b) => b[1] - a[1]);
    const rows = munis.map((m) => {
      const v = [...(votes.get(m) ?? [])].sort((a, b) => b[1] - a[1]), sum = v.reduce((s, x) => s + x[1], 0);
      if (!sum) return 0;
      const at = v[0][1] === v[1]?.[1] ? -2 : parties.findIndex((p) => p[0] === v[0][0]), p = people.get(m);
      return [p ? pct(p[1], p[0]) : null, at, ...parties.map(([n]) => pct(votes.get(m).get(n) ?? 0, sum))];
    });
    counts.push({ year: +year, votes, people, total, all: sum, parties: parties.map((p) => p[0]), names: parties.map((p) => short(p[0])) });
    out.push({ year: +year, parties: parties.map((p) => short(p[0])), rows });
    const none = munis.filter((m, i) => !rows[i]).map((m) => m.sk);
    console.log('election', year, all, '| no data', none.length, none.slice(0, 40).join(', '), '| lost', [...lost].map((l) => l.join(' ')).join(', '));
    console.log('  ', parties.map(([n, v]) => n + ' ' + ((100 * v) / all).toFixed(2) + ' (' + (won.get(n) ?? 0) + ')').join(' | '));
  }
  fs.writeFileSync(path.join(ROOT, COUNTRY.elections), JSON.stringify(out));
  return counts;
}

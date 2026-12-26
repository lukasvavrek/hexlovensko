// The 2021 census per municipality: age, education and housing, with income per district. Written apart from the map, so the map file does not change.
import fs from 'node:fs';
import path from 'node:path';
import { COUNTRY, COUNTRY_ID } from './countries.mjs';
import { ROOT, cached, get, readRaw } from './lib.mjs';
import { readIncome } from './income.mjs';
import { cityOf, csv } from './statistics.mjs';

const SK = 'https://www.scitanie.sk/themes/web-sodb/assets/public/disem/data/';
const SK_TABLES = { age: 'Z01_08', education: 'Z01_06', homes: 'Z03_12', houses: 'Z02_03' };
const CZ = 'https://csu.gov.cz/docs/107508/';
const CZ_TABLES = {
  mean: '031b90db-def0-5831-d99f-883fee7b338c/sldb2021_prumvek_pohlavi.csv',
  age: '4317620c-7502-7dc1-5c96-0cdb9affb540/sldb2021_vek.csv',
  education: '4c8e648b-043b-98b0-9c42-9096989c1bce/sldb2021_vzdelani.csv',
  homes: '2a0f57cc-df70-e0c9-c4d8-837ed04c7e69/sldb2021_byty_obydlenost.csv',
  houses: '0e8aaad9-ad6f-cbbc-101a-5ec4d7f8b242/sldb2021_obydomy_druh_obdobi.csv',
};

/** The Czech office answers 404 at random, so the retries in `cached` matter. */
export async function fetchCensus() {
  if (COUNTRY_ID === 'cz') for (const [name, file] of Object.entries(CZ_TABLES)) await cached('census-' + name + '.csv', () => get(CZ + file));
  else for (const [name, table] of Object.entries(SK_TABLES)) await cached('census-' + name + '.json', async () => {
    const buf = await get(SK + table + '_SR_SK0_OB.json');
    JSON.parse(buf); // a cut download must not stay in the cache
    return buf;
  });
}

// One row per municipality. `years` is the sum of the ages of all residents, so averages of larger areas come out exact.
const FIELDS = ['people', 'years', 'kids', 'seniors', 'degrees', 'homes', 'empty', 'houses', 'fresh'];
const at = Object.fromEntries(FIELDS.map((f, i) => [f, i]));

function slovak(munis) {
  const byCode = new Map(munis.map((m) => [m.code, m])), rows = new Map(), lost = new Set();
  const each = (name, use) => {
    for (const [code, r] of Object.entries(readRaw('census-' + name + '.json').table.data)) {
      const city = cityOf(r.name), m = city ? munis.find((o) => o.sk === city) : byCode.get(code.slice(-6));
      if (!m) { lost.add(r.name); continue; }
      if (!rows.has(m)) rows.set(m, FIELDS.map(() => 0));
      const row = rows.get(m), t = r.types;
      use((field, n) => (row[at[field]] += n), Array.isArray(t) ? t : (k) => t[k]?.value ?? 0);
    }
  };
  // [all, men aged 0 to 100, women aged 0 to 100]. People aged 40 are 40.5 on average.
  each('age', (add, t) => {
    add('people', t[0]);
    for (let a = 0; a <= 100; a++) {
      const n = t[1 + a] + t[102 + a];
      add('years', n * (a + 0.5));
      if (a < 15) add('kids', n);
      if (a > 64) add('seniors', n);
    }
  });
  each('education', (add, n) => add('degrees', n('50')));
  each('homes', (add, n) => { add('homes', n('total')); add('empty', n('2')); });
  each('houses', (add, n) => { add('houses', n('total') - n('99')); add('fresh', n('8') + n('10') + n('11')); });
  return { rows, lost };
}

function czech(munis) {
  const byCode = new Map(munis.map((m) => [m.code, m])), rows = new Map(), lost = new Set(), mean = new Map();
  const each = (name, use) => {
    for (const r of csv('census-' + name + '.csv')) {
      if (r.uzemi_cis !== '43') continue;
      const m = byCode.get(r.uzemi_kod);
      if (!m) { lost.add(r.uzemi_txt); continue; }
      if (!rows.has(m)) rows.set(m, FIELDS.map(() => 0));
      const row = rows.get(m);
      use((field) => (row[at[field]] += +r.hodnota), r, m);
    }
  };
  each('mean', (add, r, m) => { if (!r.pohlavi_kod) mean.set(m, +r.hodnota); });
  each('age', (add, r) => { if (!r.vek_kod) add('people'); else if (r.vek_txt.startsWith('0 ')) add('kids'); else if (r.vek_txt.startsWith('65')) add('seniors'); });
  each('education', (add, r) => { if (r.vzdelani_txt === 'Vysokoškolské') add('degrees'); });
  each('homes', (add, r) => { if (!r.obydlenost_kod) add('homes'); else if (r.obydlenost_txt === 'obvykle neobydlen') add('empty'); });
  each('houses', (add, r) => {
    if (r.druh_kod || !r.obdobi_kod || r.obdobi_txt === 'Nezjištěno') return;
    add('houses');
    if (/^20[01]\d/.test(r.obdobi_txt)) add('fresh');
  });
  for (const [m, row] of rows) row[at.years] = row[at.people] * (mean.get(m) ?? 0);
  return { rows, lost };
}

export function writeCensus(munis, regions, districts) {
  const { rows, lost } = COUNTRY_ID === 'cz' ? czech(munis) : slovak(munis), all = FIELDS.map(() => 0);
  for (const r of rows.values()) r.forEach((v, i) => (all[i] += v));
  const share = (a, b) => +((100 * all[at[a]]) / b).toFixed(2), adults = all[at.people] - all[at.kids];
  console.log('census', { people: all[0], age: +(all[at.years] / all[0]).toFixed(2), seniors: share('seniors', all[0]), degrees: share('degrees', adults), empty: share('empty', all[at.homes]), fresh: share('fresh', all[at.houses]), houses: all[at.houses], lost: [...lost], none: munis.filter((m) => !rows.get(m)?.[0]).map((m) => m.sk) });
  const out = { fields: FIELDS, munis: munis.map((m) => (rows.get(m)?.[0] ? rows.get(m).map(Math.round) : 0)), income: readIncome(regions, districts) };
  fs.writeFileSync(path.join(ROOT, COUNTRY.census2021), JSON.stringify(out));
}

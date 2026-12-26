// Income per district. Slovakia: average gross monthly wage in 2025, by place of work. Czechia has no wages per district,
// so its map shows the average old-age pension in December 2025. The two are different things: never compare them.
import fs from 'node:fs';
import XLSX from 'xlsx';
import { COUNTRY, COUNTRY_ID } from './countries.mjs';
import { cached, get, rawPath } from './lib.mjs';
import { csv, slug } from './statistics.mjs';

// The database of the statistical office (table np3110rr) refuses some networks. This copy matches the totals the office gave to the press.
const WAGES = 'https://statistiky.sk/data/mzdy-okresov-2025.csv';
const PENSIONS = 'https://www.cssz.gov.cz/documents/20143/99389/' + encodeURIComponent('2025Průměrná výše sólo důchodů v okresech a krajích ČR.xlsx') + '/d844cbfd-00f6-8364-2b58-2dfc41e16ed4';
/** National wage from the same release. It cannot be worked out from the districts. */
const WAGE = 1864;

export const fetchIncome = () => (COUNTRY_ID === 'cz' ? cached('pensions-2025.xlsx', () => get(PENSIONS)) : cached('wages-2025.csv', () => get(WAGES)));

/** { country, regions, districts }, null where there is no figure. */
export function readIncome(regions, districts) {
  const at = new Map();
  let country = WAGE;
  if (COUNTRY_ID === 'cz') {
    const book = XLSX.read(fs.readFileSync(rawPath('pensions-2025.xlsx')));
    // The sheet holds three tables: everyone, men, women. The first one ends with the national row.
    for (const [name, value] of XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]], { header: 1 }).slice(5)) {
      if (name === 'Česká republika') { country = value; break; }
      if (value) at.set(slug(name.replace('Hlavní město ', '')), value);
    }
  } else {
    const cities = new Map();
    for (const r of csv('wages-2025.csv', ';')) {
      const name = r.okres.replace('Okres ', ''), city = COUNTRY.cities.find((c) => new RegExp('^' + c + ' [IV]+$').test(name)) ?? name;
      cities.set(slug(city), [...(cities.get(slug(city)) ?? []), +r.mzda_2025_eur]);
    }
    // Bratislava and Košice are one unit on the map. The number of employees per district is not known, so this is a plain average.
    for (const [k, v] of cities) at.set(k, Math.round(v.reduce((a, b) => a + b) / v.length));
  }
  const of = (list) => list.map((d) => at.get(slug(d.sk)) ?? null), out = { country, regions: of(regions), districts: of(districts) };
  const none = districts.filter((_, i) => !out.districts[i]);
  if (none.length) throw new Error('no income for ' + none.map((d) => d.sk).join(', '));
  console.log('income', { country, regions: out.regions, low: Math.min(...out.districts), high: Math.max(...out.districts) });
  return out;
}

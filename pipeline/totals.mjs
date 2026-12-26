// Exact sums per district and for the country, so the site never averages percentages.
import fs from 'node:fs';
import path from 'node:path';
import { COUNTRY, COUNTRY_ID } from './countries.mjs';
import { ROOT } from './lib.mjs';
import { cityOf, csv, populationOn, slug } from './statistics.mjs';

/** Index of the official district of each municipality. A tile at a border can lie in another one. */
function officialDistricts(munis, districts, lauIndex) {
  if (COUNTRY_ID === 'cz') return munis.map((m) => lauIndex.get(m.lau));
  const at = new Map(districts.map((d, i) => [slug(d.sk), i])), byCode = new Map();
  for (const r of csv('nrsr2023-votes.csv')) byCode.set(r['Kód obce'], at.get(slug(cityOf(r['Názov obce']) ?? r['Názov okresu'])));
  return munis.map((m) => at.get(COUNTRY.cities.includes(m.sk) ? slug(m.sk) : '') ?? byCode.get(m.code));
}

/**
 * `elections`: [{ year, votes: Map(municipality, Map(party, votes)), people: Map(municipality, [listed, came]), parties: [names], total: Map(party, votes), all: [listed, came], names: [short names, missing for the latest] }]
 * An area row is [residents, residents now, residents at the census, job seekers, residents aged 15 to 64]. The second and third
 * cover only municipalities with both figures. An election row is [listed, came, valid votes, ...votes per party], in the party order of the site.
 */
export function writeTotals(munis, districts, lauIndex, elections) {
  const of = officialDistricts(munis, districts, lauIndex), census = populationOn(COUNTRY.census);
  const none = munis.filter((m, i) => of[i] === undefined);
  if (none.length) throw new Error('no district for ' + none.map((m) => m.sk).join(', '));
  const add = (a, b) => b.forEach((v, i) => (a[i] += v)), rows = (n) => districts.map(() => Array(n).fill(0));
  const areas = rows(5);
  munis.forEach((m, i) => {
    const old = census.get(m.q);
    // A municipality without job seekers has no share to derive its residents aged 15 to 64 from, so take the usual 63 %.
    add(areas[of[i]], [m.pop, old ? m.pop : 0, old ?? 0, m.seekers ?? 0, m.workers ?? (m.pdu === null ? 0 : Math.round(m.pop * 0.63))]);
  });
  const out = {
    of, areas,
    rate: COUNTRY.unemploymentRate,
    elections: elections.map(({ year, votes, people, parties, names, total, all }) => {
      const list = rows(3 + parties.length), sum = (v) => [...v.values()].reduce((a, b) => a + b, 0);
      munis.forEach((m, i) => { const v = votes.get(m); if (v) add(list[of[i]], [...(people.get(m) ?? [0, 0]), sum(v), ...parties.map((p) => v.get(p) ?? 0)]); });
      return { year, parties: names, country: [COUNTRY.listed?.[year] ?? all[0], all[1], sum(total), ...parties.map((p) => total.get(p))], districts: list };
    }),
  };
  const c = areas.reduce((a, r) => { add(a, r); return a; }, [0, 0, 0, 0, 0]);
  console.log('totals', { residents: c[0], change: +((100 * (c[1] - c[2])) / c[2]).toFixed(2), unemployment: +((100 * c[3]) / c[4]).toFixed(2) });
  for (const e of out.elections) console.log('  ', e.year, 'turnout', e.country[0] ? ((100 * e.country[1]) / e.country[0]).toFixed(2) : '-', 'valid', e.country[2], 'first', ((100 * e.country[3]) / e.country[2]).toFixed(2));
  fs.writeFileSync(path.join(ROOT, COUNTRY.totals), JSON.stringify(out));
}

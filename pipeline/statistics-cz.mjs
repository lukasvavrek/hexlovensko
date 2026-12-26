// Czech statistics per municipality: 2025 election, unemployment, population change. Joined by the six-digit code.
import { cached, get } from './lib.mjs';
import { csv, fetchPopulationHistory, finish, unzip } from './statistics.mjs';

const ELECTION = 'https://www.volby.cz/opendata/ps2025/PS2025';
// The last file with figures per municipality. Since January 2025 the labour ministry publishes districts only.
const UNEMPLOYMENT = 'https://csu.gov.cz/docs/107508/0640906c-5e28-b2e6-4e03-327b9b64ad97/250169-24data011425.zip?version=1.0';
export const UNEMPLOYMENT_MONTH = '2024-12';

export async function fetchStatistics() {
  for (const [name, zip, file] of [['votes', 'data', 'pst4p'], ['turnout', 'data', 'pst4'], ['parties', 'reg', 'psrkl'], ['places', 'ciselniky', 'pscoco'], ['districts', 'ciselniky', 'cnumnuts']])
    await cached('ps2025-' + name + '.csv', async () => unzip(await get(ELECTION + zip + '20251005_csv.zip'))['csv_od/' + file + '.csv']());
  for (const [name, code] of [['unemployment', 'NEZ0004'], ['seekers', 'NEZ0001']]) await cached(name + '-' + UNEMPLOYMENT_MONTH + '.csv', async () => {
    const lines = Object.values(unzip(await get(UNEMPLOYMENT)))[0]().toString('utf8').split(/\r?\n/), day = UNEMPLOYMENT_MONTH.replace('-', '');
    return [lines[0], ...lines.filter((l) => l.includes('"' + code + '"') && l.includes('"' + day) && l.includes(',"43",'))].join('\n');
  });
  await fetchPopulationHistory();
}

/** District names by code, such as CZ0635. */
export const districtNames = () => new Map(csv('ps2025-districts.csv').map((r) => [r.NUTS, r.NAZEVNUTS]));

export function addStatistics(munis) {
  const byCode = new Map(munis.map((m) => [m.code, m]));
  // Parts of large cities vote separately. OBEC_PREZ names the city they belong to.
  const whole = new Map(csv('ps2025-places.csv').map((r) => [r.OBEC, r.OBEC_PREZ])), find = (code) => byCode.get(whole.get(code) ?? code);
  const party = new Map(csv('ps2025-parties.csv').map((r) => [r.KSTRANA, r.NAZEV_STRK])), total = new Map(), people = [0, 0], lost = new Set();
  for (const r of csv('ps2025-votes.csv')) {
    const name = party.get(r.KSTRANA), n = +r.POC_HLASU, m = find(r.OBEC);
    total.set(name, (total.get(name) ?? 0) + n);
    if (!m) { lost.add(r.OBEC); continue; }
    m.votes ??= new Map();
    m.votes.set(name, (m.votes.get(name) ?? 0) + n);
  }
  for (const r of csv('ps2025-turnout.csv')) {
    const m = find(r.OBEC);
    people[0] += +r.VOL_SEZNAM;
    people[1] += +r.VYD_OBALKY;
    if (!m) continue;
    m.listed = (m.listed ?? 0) + +r.VOL_SEZNAM;
    m.came = (m.came ?? 0) + +r.VYD_OBALKY;
  }
  const noPlace = [], seekers = new Map(csv('seekers-' + UNEMPLOYMENT_MONTH + '.csv').map((r) => [r.uzemi_kod, +r.hodnota]));
  for (const r of csv('unemployment-' + UNEMPLOYMENT_MONTH + '.csv')) {
    const m = byCode.get(r.uzemi_kod);
    if (!m) { noPlace.push(r.uzemi_txt); continue; }
    m.pdu = +(+r.hodnota).toFixed(1);
    m.seekers = seekers.get(m.code) ?? 0;
    if (+r.hodnota) m.workers = Math.round((100 * m.seekers) / +r.hodnota);
  }
  return finish(munis, total, people, 8, { lostVotes: [...lost], lostUnemployment: noPlace });
}

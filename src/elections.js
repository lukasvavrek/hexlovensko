// Parliamentary elections by year. The latest comes with the map, the earlier ones load on first use.
import { COUNTRY, t } from './i18n.js';

const cz = COUNTRY === 'cz';
/** One colour per party in every year. A successor under another name keeps the colour. */
const COLORS = cz ? {
  ANO: '#3b3f9e', SPOLU: '#35a7dd', STAN: '#6aa84f', Piráti: '#4a4a4a', SPD: '#c98a2b', Motoristé: '#d95f8f', 'Stačilo!': '#b3262e', Přísaha: '#7fd0c0',
  ODS: '#2f6fb5', ČSSD: '#e98a2b', KSČM: '#b3262e', 'KDU-ČSL': '#f1c232', Zelení: '#7fae3c', 'SNK ED': '#8fa9c4', 'Nezávislí demokraté': '#8a7a5c', 'Národní strana': '#5c4a3a', 'TOP 09': '#7d3a78', 'Věci veřejné': '#5fc0d8',
  SPOZ: '#c9705c', Suverenita: '#a08fc4', DSSS: '#5a2d22', Úsvit: '#c98a2b', Svobodní: '#3f8f7c', 'Hlavu vzhůru': '#93a35c', 'Piráti a STAN': '#4a4a4a', Trikolora: '#a34a6c', 'Volný blok': '#80603f',
} : {
  Smer: '#b3262e', 'Progresívne Slovensko': '#35a7dd', Hlas: '#7d3a78', 'OĽANO a priatelia': '#a3c644', KDH: '#f1c232', SaS: '#4f8a3a', SNS: '#28407f', Republika: '#80603f', 'Maďarská aliancia': '#e98a2b', Demokrati: '#58c2b0', 'Sme rodina': '#d977a8',
  'SDKÚ-DS': '#4a7fc9', SMK: '#e98a2b', MKS: '#e98a2b', 'Most-Híd': '#f5b57a', 'ĽS-HZDS': '#4f8f8a', KSS: '#6b1a1a', 'Slobodné fórum': '#9fb3c8', ANO: '#7a8fd0', HZD: '#7fb8a8', Nádej: '#c8b04a', OKS: '#2d5f73', SDĽ: '#c9705c', ĽSNS: '#2f5230',
  SRK: '#a08fc4', OĽaNO: '#a3c644', '99 %': '#8a7a5c', 'Zmena zdola': '#6fb5a0', 'SSS-NM': '#93a35c', Sieť: '#3fa7a0', 'PS a Spolu': '#35a7dd', 'Za ľudí': '#2f9fb8', 'Dobrá voľba': '#c4a15a', Vlasť: '#5a2d22',
};
const LATEST = cz
  ? { year: 2025, parties: ['ANO', 'SPOLU', 'STAN', 'Piráti', 'SPD', 'Motoristé', 'Stačilo!', 'Přísaha'] }
  : { year: 2023, parties: ['Smer', 'Progresívne Slovensko', 'Hlas', 'OĽANO a priatelia', 'KDH', 'SaS', 'SNS', 'Republika', 'Maďarská aliancia', 'Demokrati', 'Sme rodina'] };
export const YEARS = [...(cz ? [2006, 2010, 2013, 2017, 2021] : [2006, 2010, 2012, 2016, 2020]), LATEST.year];
export const NO_WINNER = '#beb6a6';

const loaded = new Map([[LATEST.year, { ...LATEST, of: (m) => (m.winner === -1 ? null : m) }]]);
let year = LATEST.year, party = null, pending = null;

export const currentYear = () => year;
/** The party whose share the election view shows, or null for the winners. */
export const currentParty = () => party;
export const setParty = (name) => { party = name; };
export const election = (y = year) => loaded.get(y);
export const color = (party) => COLORS[party] ?? NO_WINNER;
/** The winner in one municipality: { name, color, share }. */
export function winner(m, y = year) {
  const e = election(y), r = e.of(m);
  if (!r) return { name: t('noData'), color: NO_WINNER };
  if (r.winner < 0) return { name: t(r.winner === -2 ? 'tie' : 'otherParty'), color: NO_WINNER };
  return { name: e.parties[r.winner], color: color(e.parties[r.winner]), share: r.shares[r.winner] };
}
export const historyReady = () => loaded.size === YEARS.length;

/** Loads all earlier elections once. A failed download can be tried again. */
export function loadHistory(map) {
  return (pending ??= fetch(document.documentElement.dataset.elections).then((r) => {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }).then((list) => {
    for (const { year: y, parties, rows } of list) {
      const by = new Map(map.munis.map((m, i) => [m, rows[i] && { turnout: rows[i][0], winner: rows[i][1], shares: rows[i].slice(2) }]));
      loaded.set(y, { year: y, parties, of: (m) => by.get(m) || null });
    }
  }).catch((e) => { pending = null; throw e; }));
}
export async function setYear(map, y) {
  if (!loaded.has(y)) await loadHistory(map);
  year = y;
  if (party && !election().parties.includes(party)) party = null;
}

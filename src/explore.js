// The panels about an area (country, region, district) and the rankings.
import { GROUPS, METRICS, MIN_PEOPLE, metricOf, money, percent, placeOf, ranking, signed } from './areas.js';
import { color, currentYear, election } from './elections.js';
import { LANDMARK_ICONS, YIELD_ICONS } from './icons.js';
import { REGION_COLORS } from './props.js';
import { YIELDS, getLang, num, pick, t } from './i18n.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const LEVELS = ['region', 'district', 'muni'];
const SHOWN = 15;

/** "▲ Slovakia 4 %": how a value stands against the whole country. */
export function versus(map, value, whole, text) {
  if (value === null || whole === null || value === undefined) return '';
  return '<small class="vs">' + (text(value) === text(whole) ? '=' : value > whole ? '▲' : '▼') + ' ' + map.areas.country.name() + ' ' + text(whole) + '</small>';
}
const areaColor = (map, a) => (a.kind === 'country' ? '#e8c33f' : REGION_COLORS[a.tiles[0].region]);
export const areaTitle = (a) => (a.kind !== 'district' ? a.name() : getLang() === 'en' ? a.name() + ' district' : 'okres ' + a.name());
const button = (attrs, left, right) => '<li><button type="button" ' + attrs + '><span>' + esc(left) + '</span><b>' + right + '</b></button></li>';
const place = (p) => (p ? num(p[0]) + (getLang() === 'en' ? ' of ' : '. z ') + num(p[1]) : '');

export function areaPanel(map, a, { cover, ballot }) {
  const country = map.areas.country, whole = a === country;
  const stat = (id, v, text) => {
    const m = metricOf(id), of = !whole && placeOf(map, m, a);
    return '<button type="button" class="stat" data-rank="' + id + '"><span>' + pick(m.name) + '</span><b>' + (v === null ? t('noData') : text(v)) + '</b>' + (whole ? '' : '<small>' + (id === 'people' ? '' : versus(map, v, m.of(country), text)) + '</small><small>' + place(of) + '</small>') + '</button>';
  };
  const sights = whole ? [] : a.tiles.flatMap((x) => x.landmarks);
  const inner = whole ? map.areas.regions : a.kind === 'region' ? map.areas.districts.filter((d) => d.region === a) : [];
  return '<header style="--region:' + areaColor(map, a) + '"><p>' + t(whole ? 'overview' : a.kind) + '</p><h1>' + esc(a.name()) + '</h1><p class="pop"><b>' + num(a.pop) + '</b> ' + t('people') + ' · ' + num(a.munis.length) + ' ' + t(a.munis.length === 1 ? 'villageOne' : a.munis.length < 5 ? 'villagesFew' : 'villages') + '</p>'
    + (whole ? '' : '<p>' + (a.region ? '<button type="button" class="link" data-area="' + a.region.id + '">' + esc(a.region.name()) + '</button>, ' : '') + '<button type="button" class="link" data-area="all">' + t('country') + '</button></p>') + '</header>'
    + '<h3>' + t(whole ? 'inFigures' : 'compared') + '</h3><div class="stats">' + stat('people', a.pop, num) + stat('change', a.change, signed) + stat('jobs', a.pdu, percent) + (a.income ? stat('income', a.income, money) : '') + '</div>'
    + '<h3>' + t('census') + '</h3><div class="stats">' + METRICS.filter((m) => m.census).map((m) => stat(m.id, m.of(a), m.text)).join('') + '</div>'
    + '<h3>' + t('yieldsHere') + '</h3><div class="yields">' + YIELDS.map((y, i) => '<button type="button" data-rank="' + y.id + '" style="color:' + y.color + '" title="' + pick(y.name) + ': ' + num(a.yields[i] / a.tiles.length, 1) + ' ' + t('perTile') + '">' + YIELD_ICONS[y.id] + '<b>' + num(a.yields[i]) + '</b><small>' + (whole ? pick(y.name) : place(placeOf(map, metricOf(y.id), a))) + '</small></button>').join('') + '</div>' + (whole ? '' : '<p class="fine">' + t('placeNote') + '</p>')
    + '<h3>' + t('cover') + '</h3>' + cover(a.cover)
    + '<section id="ballot">' + ballot({ area: a }) + '</section>'
    + (inner.length ? '<h3>' + t(whole ? 'regions' : 'districts') + '</h3><ul class="rows">' + [...inner].sort((p, q) => q.pop - p.pop).map((d) => button('data-area="' + d.id + '"', d.name(), num(d.pop))).join('') + '</ul>' : '')
    + '<h3>' + t('biggest') + '</h3><ul class="rows">' + a.munis.slice(0, 8).map((m) => button('data-muni="' + m.i + '"', m.name, num(m.pop))).join('') + '</ul>'
    + (sights.length ? '<h3>' + t('sights') + '</h3><ul class="rows sights">' + sights.map((l) => '<li><button type="button" data-tile="' + l.tile.i + '"><i class="mark ' + l.type + '">' + LANDMARK_ICONS[l.type] + '</i><span>' + esc(l[getLang()]) + '</span></button></li>').join('') + '</ul>' : '');
}

/** `r` is { metric, level, up }. Metrics about land have no figures per municipality. */
export function rankPanel(map, r, years) {
  const metric = metricOf(r.metric), levels = LEVELS.filter((l) => (l === 'muni' ? metric.muni : l === 'district' || metric.id !== 'income' || map.areas.regions[0].income));
  if (!levels.includes(r.level)) r.level = 'district';
  const rows = ranking(map, metric, r.level, r.up, r.party), top = Math.max(...rows.map((o) => Math.abs(o.value)), 0.001), c = metric.id === 'party' ? color(r.party) : metric.color ?? '#d9b45b', whole = metric.of(map.areas.country, r.party);
  const option = (m) => '<option value="' + m.id + '"' + (m === metric ? ' selected' : '') + '>' + pick(m.name) + '</option>';
  const note = [metric.note && pick(metric.note), metric.yield !== undefined && t('yieldNote'), metric.small && r.level === 'muni' && t('smallNote') + num(MIN_PEOPLE) + '.'].filter(Boolean).join(' ');
  return '<header class="plain"><h1>' + t('ranks') + '</h1></header><select id="metric" aria-label="' + t('ranks') + '">' + GROUPS.map((g, i) => '<optgroup label="' + pick(g) + '">' + METRICS.filter((m) => m.group === i).map(option).join('') + '</optgroup>').join('') + '</select>'
    + (metric.year ? years() : '') + (metric.id === 'party' ? '<select id="party" aria-label="' + pick(metric.name) + '">' + election().parties.map((p) => '<option' + (p === r.party ? ' selected' : '') + '>' + esc(p) + '</option>').join('') + '</select>' : '')
    + '<div class="tabs" role="group">' + levels.map((l) => '<button type="button" data-level="' + l + '" aria-pressed="' + (l === r.level) + '">' + t(l === 'muni' ? 'munis' : l + 's') + '</button>').join('') + '</div>'
    + '<p class="order"><span>' + (whole === null ? '' : map.areas.country.name() + ': <b>' + metric.text(whole) + '</b>') + '</span><button type="button" class="link" data-up>' + t(r.up ? 'fromLow' : 'fromHigh') + '</button></p>'
    + (rows.length ? '<ol class="rank">' + rows.slice(0, r.count ?? SHOWN).map(({ item, value }, i) => '<li><button type="button" ' + (r.level === 'muni' ? 'data-muni="' + item.i + '"' : 'data-area="' + item.id + '"') + '><i>' + (i + 1) + '</i><span>' + esc(r.level === 'muni' ? item.name : item.name()) + (r.level === 'muni' ? ' <small>' + esc(map.districts[item.district].sk) + '</small>' : '') + '</span><b>' + metric.text(value) + '</b><u style="width:' + (100 * Math.abs(value)) / top + '%;background:' + (value < 0 ? '#c9705c' : c) + '"></u></button></li>').join('') + '</ol>' + (rows.length > (r.count ?? SHOWN) ? '<button type="button" class="link more" data-count="' + ((r.count ?? SHOWN) + 50) + '">' + t('showMore') + '</button>' : '') : '<p>' + t('noData') + '</p>')
    + (note ? '<p class="fine">' + note + '</p>' : '') + (metric.lens ? '<button type="button" class="make" data-lens="' + metric.lens + '">' + t('fly') + '</button>' : '');
}

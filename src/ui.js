import { LANDMARK_ICONS, RESOURCE_ICONS, UI, YIELD_ICONS } from './icons.js';
import { YEARS, color, currentParty, currentYear, election, historyReady, loadHistory, setParty, setYear, winner } from './elections.js';
import { METRICS, metricOf, money, percent, signed } from './areas.js';
import { areaPanel, areaTitle, esc, rankPanel, versus } from './explore.js';
import { MOMENTS, loadTime, moment, momentIndex, past, setMoment, timeReady } from './history.js';
import { LENSES, LENS_GROUPS, PINNED, bar, countShown, filtered, focus, lensesFor } from './lenses.js';
import { REGION_COLORS } from './props.js';
import { citySize } from './labels.js';
import { openCard } from './card.js';
import { reportUrl } from './report.js';
import { ABOUT_CS } from './cs.js';
import { key } from './data.js';
import { COUNTRY, LANGS, LANDMARK_NAMES, RESOURCE_NAMES, YIELDS, getLang, num, parkName, pick, setLang, t, terrainName } from './i18n.js';

const $ = (s) => document.querySelector(s);
const wiki = (q) => (q ? '<a class="wiki" target="_blank" rel="noopener" href="https://www.wikidata.org/wiki/Special:GoToLinkedPage/' + getLang() + 'wiki/' + q + '">' + t('wiki') + '</a>' : '');
const COVER = [['forest', '#4f7d43'], ['crop', '#d3ae4c'], ['grass', '#a6bf6b'], ['built', '#b9634c'], ['water', '#4a8fb5']];

export function createUI(map, actions) {
  let current = null, view = null, lens = LENSES[0];
  const layers = { road: true, rail: true, landmark: true, resource: true };

  function renderStatic() {
    document.title = t('title');
    const totals = YIELDS.map((_, i) => map.tiles.reduce((s, x) => s + (x.home ? x.yields[i] : 0), 0));
    $('#stats').innerHTML = [[num(map.munis.reduce((s, m) => s + m.pop, 0)), t('people')], [num(map.munis.length), t('villages')], [num(map.tiles.filter((x) => x.home).length), t('tilesCount')]]
      .map(([n, l]) => '<span><b>' + n + '</b> ' + l + '</span>').join('');
    $('#stats').title = t('overview');
    $('#totals').innerHTML = YIELDS.map((y, i) => '<button type="button" data-rank="' + y.id + '" style="color:' + y.color + '" title="' + pick(y.name) + ', ' + t('ranks') + '">' + YIELD_ICONS[y.id] + '<b>' + num(totals[i]) + '</b></button>').join('');
    $('#q').placeholder = t('search');
    $('#q').setAttribute('aria-label', t('search'));
    for (const [id, icon, text] of [['zoom-in', 'plus', 'zoomIn'], ['zoom-out', 'minus', 'zoomOut'], ['whole', 'home', 'home'], ['grid', 'grid', 'grid'], ['about', 'help', 'help'], ['ranks', 'ranks', 'ranks'], ['link', 'link', 'copyView']]) {
      const b = $('#' + id);
      b.innerHTML = UI[icon];
      b.title = t(text);
      b.setAttribute('aria-label', t(text));
    }
    $('#lang').textContent = getLang() !== 'en' ? 'EN' : COUNTRY.toUpperCase();
    $('#lang').title = t('language');
    $('#lang').setAttribute('aria-label', t('language'));
    $('#other').textContent = t('other');
    $('#mini').setAttribute('aria-label', t('minimap'));
    $('#lenses').setAttribute('aria-label', t('lenses'));
    renderLenses();
    $('#hint').textContent = t('pick');
    renderLegend();
    renderAbout();
  }

  const lensButton = (l) => '<button type="button" data-lens="' + l.id + '" aria-pressed="' + (l === lens) + '">' + UI[l.id] + '<span>' + pick(l.name) + '</span></button>';
  /** The main views have their own button. The last button opens the rest and shows the one in use. */
  function renderLenses() {
    const all = lensesFor(map), extra = PINNED.includes(lens.id) ? null : lens;
    $('#lenses').innerHTML = all.filter((l) => PINNED.includes(l.id)).map(lensButton).join('') + '<button type="button" id="open-more" aria-expanded="' + !$('#more').hidden + '" aria-controls="more" aria-pressed="' + !!extra + '">' + UI[extra ? extra.id : 'more'] + '<span>' + (extra ? pick(extra.name) : t('more')) + '</span></button>';
    $('#more').innerHTML = LENS_GROUPS.map((g, i) => '<h3>' + pick(g) + '</h3><div>' + all.filter((l) => l.group === i).map(lensButton).join('') + '</div>').join('')
      + '<h3>' + t('onMap') + '</h3><div class="layers">' + Object.keys(layers).map((k) => '<button type="button" data-layer="' + k + '" aria-pressed="' + layers[k] + '">' + t('layer-' + k) + '</button>').join('') + '</div>';
  }
  function openMore(open) { $('#more').hidden = !open; $('#open-more').setAttribute('aria-expanded', String(open)); }

  /** Buttons for the election year. With a municipality, each one carries the colour of the party that won there. */
  function years(of) {
    return '<div class="years" role="group" aria-label="' + t('electionYear') + '">' + YEARS.map((y) => {
      const w = of?.muni ? election(y) && winner(of.muni, y) : of?.area && first(of.area.vote(y));
      const party = of ? of.rank?.metric === 'party' && of.rank.party : currentParty(), v = party && map.areas.country.vote(y), i = v ? v.parties.indexOf(party) : -1;
      return '<button type="button" data-year="' + y + '" aria-pressed="' + (y === currentYear()) + '"' + (w ? ' title="' + esc(w.name) + (w.share === undefined ? '' : ' ' + percent(w.share)) + '" style="--won:' + w.color + '"' : '') + '>' + y + (v ? '<small>' + (i < 0 ? '–' : num(v.shares[i]) + ' %') + '</small>' : '') + '</button>';
    }).join('') + '</div>';
  }
  const first = (v) => { if (!v) return null; const i = v.shares.indexOf(Math.max(...v.shares)); return { name: v.parties[i], share: v.shares[i], color: color(v.parties[i]) }; };
  /** Results of a municipality or an area, each next to the result of the whole country. */
  function ballot(of) {
    const y = currentYear(), whole = map.areas.country.vote(y), r = of.muni ? election().of(of.muni) : of.area.vote(y), parties = of.muni ? election().parties : r?.parties, same = of.area === map.areas.country;
    const everywhere = (p) => { const i = whole.parties.indexOf(p); return same || i < 0 ? '' : ' <small title="' + map.areas.country.name() + '">' + percent(whole.shares[i]) + '</small>'; };
    return '<h3>' + t('election') + ' ' + y + '</h3>' + years(of) + (!r ? '<p>' + t('noData') + '</p>'
      : '<ul class="votes">' + r.shares.map((s, i) => [s, parties[i]]).sort((a, b) => b[0] - a[0]).slice(0, of.area ? 8 : 5).filter(([s]) => s > 0).map(([s, p]) => '<li><button type="button" class="link" data-party="' + esc(p) + '" title="' + t('fly') + '">' + esc(p) + '</button><b>' + percent(s) + everywhere(p) + '</b><i style="width:' + s + '%;background:' + color(p) + '"></i></li>').join('') + '</ul>'
        + '<p class="turnout">' + t('turnout') + ': ' + (r.turnout === null ? t('noData') : percent(r.turnout) + (same ? '' : versus(map, r.turnout, whole.turnout, percent))) + '</p>' + (same ? '' : '<p class="fine">' + t('greyNote') + '</p>'));
  }
  const municipality = (x) => map.munis[x.seats.length ? x.seats.reduce((a, b) => (map.munis[b].pop > map.munis[a].pop ? b : a)) : x.muni];
  /** The municipality a view is about: the one chosen by name, or the largest on the tile. */
  const subject = (v) => v.muni ?? municipality(v.tile);
  function renderBallot() {
    if (view?.rank) return show(view);
    const box = $('#ballot');
    if (box) box.innerHTML = ballot(view.area ? { area: view.area } : { muni: subject(view) });
  }
  const pastRows = (x) => (timeReady() ? MOMENTS.slice(0, -1).map((m) => [pick(m.short), past(x, map, m.year)]).filter(([, v]) => v).map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + esc(v) + '</dd></div>').join('') : '');
  let wanted = currentYear();
  async function pickYear(b) {
    const box = b.closest('#legend, #panel').id, y = (wanted = +b.dataset.year);
    try { await setYear(map, y); } catch { b.closest('.years').insertAdjacentHTML('afterend', b.closest('.years').nextElementSibling?.matches('.failed') ? '' : '<p class="failed" role="alert">' + t('historyFailed') + '</p>'); return; }
    if (y !== wanted) await setYear(map, wanted);
    refreshVote();
    $('#' + box + ' [data-year="' + wanted + '"]')?.focus({ preventScroll: true });
  }
  /** Draws everything that depends on the election year or the chosen party. */
  function refreshVote() {
    if (lens.id === 'vote') { focus.lo = 0; focus.hi = 1; }
    renderBallot();
    renderLegend();
    actions.lens(lens);
  }
  function pickParty(name) {
    setParty(name || null);
    if (name && view?.rank) view.rank.party = name;
    if (lens.id === 'vote') refreshVote(); else setLens('vote');
  }

  /** The slider stays in place while it is dragged. Only the text below it is drawn again. */
  function renderTime(l) {
    const box = $('#legend');
    if (!box.querySelector('#time')) {
      box.innerHTML = '<div id="moment"></div>';
      box.insertAdjacentHTML('beforeend', '<input id="time" type="range" min="0" max="' + (MOMENTS.length - 1) + '" step="1"><div class="moments"></div>');
      box.querySelector('#time').oninput = (e) => pickMoment(+e.target.value);
    }
    const input = box.querySelector('#time'), name = pick(moment().title);
    input.value = momentIndex();
    input.setAttribute('aria-label', t('time'));
    input.setAttribute('aria-valuetext', name);
    box.querySelector('.moments').innerHTML = MOMENTS.map((m, i) => '<button type="button" tabindex="-1" data-moment="' + i + '"' + (i === momentIndex() ? ' class="on"' : '') + '>' + pick(m.short) + '</button>').join('');
    box.querySelector('#moment').innerHTML = '<h2>' + l.title + '</h2>' + (l.chips.length ? '<ul' + (l.chips.length > 6 ? ' class="two"' : '') + '>' + l.chips.map(chip).join('') + '</ul>' : '') + '<p>' + l.note + '</p>';
  }
  async function pickMoment(i) {
    setMoment(i);
    renderLegend();
    actions.lens(lens);
    if (timeReady()) return;
    try { await loadTime(map); } catch {
      if (lens.id === 'history') $('#moment').insertAdjacentHTML('beforeend', '<p class="failed" role="alert">' + t('timeFailed') + '</p>');
      return;
    }
    if (lens.id !== 'history') return;
    renderLegend();
    actions.lens(lens);
  }
  const chip = ([c, n, kind, key]) => { const s = '<i style="background:' + c + '"></i>' + esc(n); return '<li>' + (kind ? '<button type="button" class="link" data-' + kind + '="' + esc(key) + '">' + s + '</button>' : s) + '</li>'; };
  const fraction = (el) => +el.value / 100;

  function renderLegend() {
    const box = $('#legend'), l = lens.legend?.(map);
    box.hidden = !l;
    if (!l) return;
    if (l.time) return renderTime(l);
    const scale = lens.scale?.(map), metric = METRICS.find((m) => m.lens === lens.id && (m.id !== 'party' || l.party));
    box.innerHTML = '<h2>' + (l.title ? esc(l.title) : pick(lens.name)) + (l.count ? ' (' + l.count + ')' : '') + (l.year ? ' ' + l.year : '') + '</h2>' + (l.year ? years() : '')
      + (scale ? '<div class="range"><div class="bar" style="background:' + bar(scale) + '"></div>' + ['lo', 'hi'].map((k) => '<input type="range" id="' + k + '" min="0" max="100" value="' + Math.round(focus[k] * 100) + '" aria-label="' + t(k === 'lo' ? 'showFrom' : 'showTo') + '">').join('') + '</div><div class="ends"><span>' + l.from + '</span><span>' + l.to + '</span></div><p id="only"></p>' : '')
      + (l.chips ? '<ul' + (l.chips.length > 9 ? ' class="many"' : '') + '>' + l.chips.map(chip).join('') + '</ul>' : '')
      + (l.note ? '<p>' + l.note + '</p>' : '')
      + (metric || l.party ? '<p class="go">' + (l.party ? '<button type="button" class="link" data-party="">' + t('allParties') + '</button>' : '') + (metric ? '<button type="button" class="link" data-rank="' + metric.id + '">' + t('ranks') + '</button>' : '') + '</p>' : '');
    if (!scale) return;
    const lo = box.querySelector('#lo'), hi = box.querySelector('#hi');
    const say = () => {
      for (const [el, k] of [[lo, 'lo'], [hi, 'hi']]) el.setAttribute('aria-valuetext', scale.text(scale.back(focus[k])));
      box.querySelector('.bar').style.clipPath = 'inset(0 ' + (1 - focus.hi) * 100 + '% 0 ' + focus.lo * 100 + '%)';
      box.querySelector('#only').innerHTML = !filtered() ? t('dragBar') : [focus.lo > 0 && t('from') + ' ' + scale.text(scale.back(focus.lo)), focus.hi < 1 && t('to') + ' ' + scale.text(scale.back(focus.hi))].filter(Boolean).join(' ') + ' · ' + t('shownTiles') + ': ' + num(countShown(lens, map)) + ' <button type="button" class="link" data-reset>' + t('reset') + '</button>';
    };
    lo.oninput = hi.oninput = (e) => {
      if (e.target === lo) lo.value = Math.min(+lo.value, +hi.value - 2); else hi.value = Math.max(+hi.value, +lo.value + 2);
      focus.lo = fraction(lo);
      focus.hi = fraction(hi);
      lo.style.zIndex = focus.lo > 0.5 ? 2 : 1;
      say();
      actions.lens(lens);
    };
    say();
  }

  const top = () => '<div class="ornament"></div><button type="button" class="x" aria-label="' + t('close') + '">' + UI.close + '</button>' + (view.from ? '<button type="button" class="link back">' + UI.back + (view.from.rank ? t('ranks') : esc(view.from.area ? areaTitle(view.from.area) : subject(view.from).name)) + '</button>' : '');
  const coverBar = (x) => '<div class="cover">' + COVER.map(([k, c]) => (x[k] ? '<i style="background:' + c + ';flex:' + x[k] + '"></i>' : '')).join('') + '</div><p class="key">' + COVER.filter(([k]) => x[k] >= 1).map(([k, c]) => '<span><i style="background:' + c + '"></i>' + t(k) + ' ' + x[k] + ' %</span>').join('') + '</p>';

  /** Shows { tile }, { area }, { rank } or nothing. `from` in it is the view to go back to. */
  function show(next) {
    const panel = $('#panel'), keep = next && view && next.rank && view.rank ? panel.scrollTop : 0;
    view = next;
    current = next?.tile ?? null;
    panel.hidden = !next;
    document.body.classList.toggle('has-panel', !!next);
    if (!next) return;
    $('#hint').hidden = true;
    if (next.rank?.metric === 'party' && !election().parties.includes(next.rank.party)) next.rank.party = election().parties.includes(currentParty()) ? currentParty() : election().parties[0];
    if (next.tile) renderTile(next.tile);
    else {
      panel.innerHTML = top() + (next.area ? areaPanel(map, next.area, { cover: coverBar, ballot }) : rankPanel(map, next.rank, () => years({ rank: next.rank })));
      for (const id of ['metric', 'party']) if ($('#panel #' + id)) $('#panel #' + id).onchange = (e) => {
        if (id === 'metric') { view.rank.metric = e.target.value; actions.open(view); } else { view.rank.party = e.target.value; if (lens.id === 'vote' && currentParty()) pickParty(e.target.value); else actions.open(view); }
        $('#panel #' + id)?.focus();
      };
    }
    panel.scrollTop = keep;
  }
  const go = (next) => { if (view && (view.rank || view.area)) next.from = view; actions.open(next, true); };
  /** Clicks on anything in the panel, the legend or the top bar that leads to a place, a ranking, a year or a party. */
  function follow(e) {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (b.matches('.x')) actions.open(null);
    else if (b.matches('.back')) actions.open(view.from, true);
    else if (d.year) pickYear(b);
    else if (d.party !== undefined) pickParty(d.party);
    else if (d.moment) pickMoment(+d.moment);
    else if (d.area) go({ area: map.areas.list.get(d.area) });
    else if (d.muni) go({ tile: map.munis[d.muni].tile, muni: map.munis[d.muni] });
    else if (d.tile) go({ tile: map.tiles[d.tile] });
    else if (d.rank) go({ rank: { metric: d.rank, party: currentParty(), level: view?.area?.kind === 'region' || view?.area?.kind === 'country' ? 'region' : 'district', up: false } });
    else if (d.count) { const at = $('#panel').querySelectorAll('.rank li').length; view.rank.count = +d.count; actions.open(view); $('#panel').querySelectorAll('.rank button')[at]?.focus({ preventScroll: true }); }
    else if (d.level) { view.rank.count = undefined; view.rank.level = d.level; actions.open(view); $('#panel [data-level=' + d.level + ']').focus({ preventScroll: true }); }
    else if (d.up !== undefined) { view.rank.up = !view.rank.up; actions.open(view); $('#panel [data-up]').focus({ preventScroll: true }); }
    else if (d.reset !== undefined) { focus.lo = 0; focus.hi = 1; renderLegend(); actions.lens(lens); }
    else if (d.lens && b.closest('#panel')) { if (d.lens === 'vote') pickParty(view.rank.party); else if (lens.id !== d.lens) setLens(d.lens); if (innerWidth <= 760) actions.open(null); }
  }

  function renderTile(x) {
    const panel = $('#panel');
    const seats = x.seats.map((i) => map.munis[i]).sort((a, b) => b.pop - a.pop), m = subject(view);
    const kind = m.name === map.meta.capital && seats.length ? t('capital') : !seats.length ? t('wild') : m.kind ? pick(m.kind.name) : m.town ? t('town') : t('village');
    const own = map.areas.districts[m.district], district = map.districts[x.district], region = own.region;
    const row = (k, v) => (v ? '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>' : '');
    const counted = [[x.counts[0], 'churches'], [x.counts[1], 'culture'], [x.counts[2], 'science'], [x.counts[3], 'industry'], [x.counts[4], 'vines']].filter(([n]) => n > 0);
    panel.innerHTML = top()
      + '<header style="--region:' + REGION_COLORS[map.districts[m.district].region] + '"><p>' + kind + '</p><h1>' + esc(m.name) + '</h1>'
      + (seats.length ? '<p class="pop"><b>' + num(m.pop) + '</b> ' + t('people') + ' · ' + (getLang() === 'en' ? 'no. ' : '') + num(m.rank) + t('rank') + '</p>' : '')
      + '<p><button type="button" class="link" data-area="' + own.id + '">' + esc(areaTitle(own)) + '</button>, <button type="button" class="link" data-area="' + region.id + '">' + esc(region.name()) + '</button></p></header>'
      + '<p class="terrain">' + terrainName(x) + '</p>'
      + '<div class="yields" aria-label="' + t('yields') + '">' + YIELDS.map((y, i) => '<span class="' + (x.yields[i] ? '' : 'zero') + '" style="color:' + y.color + '" title="' + pick(y.name) + '">' + YIELD_ICONS[y.id] + '<b>' + x.yields[i] + '</b><small>' + pick(y.name) + '</small></span>').join('') + '</div><button type="button" class="make">' + t('share') + '</button>'
      + x.landmarks.map((l) => '<section class="card"><i class="mark ' + l.type + '">' + LANDMARK_ICONS[l.type] + '</i><div><small>' + pick(LANDMARK_NAMES[l.type]) + '</small><h2>' + esc(l[getLang()]) + '</h2><p>' + esc(l[getLang() + 'Text']) + '</p>' + wiki(l.q) + '</div></section>').join('')
      + x.resources.map((r) => '<section class="card slim"><i class="res">' + RESOURCE_ICONS[r.type] + '</i><div><small>' + t('resource') + '</small><h2>' + pick(RESOURCE_NAMES[r.type]) + '</h2><p>' + esc(r.place) + '</p></div></section>').join('')
      + '<h3>' + t('cover') + '</h3>' + coverBar(x)
      + '<dl>' + row(t('elevation'), num(x.mean) + ' m ' + t('average') + ', ' + num(x.max) + ' m ' + t('top'))
      + row(t('peak'), x.peak && esc(x.peak[0]) + ', ' + num(x.peak[1]) + ' m')
      + row(t('inTile'), num(x.pop)) + row(t('rivers'), x.rivers.map(esc).join(', ')) + row(t('park'), x.park >= 0 && esc(parkName(map.parks[x.park])))
      + row(t('found'), counted.map(([n, k]) => t(k) + ': ' + num(n) + (k === 'industry' || k === 'vines' ? ' ha' : '')).join('<br>')) + '</dl>'
      + '<h3>' + t('inNumbers') + (seats.length > 1 || !seats.length ? ': ' + esc(m.name) : '') + '</h3><dl>' + row(t('change'), m.change === null ? t('noData') : signed(m.change) + versus(map, m.change, map.areas.country.change, signed)) + row(t('pdu'), m.pdu === null ? t('noData') : percent(m.pdu) + versus(map, m.pdu, map.areas.country.pdu, percent))
      + row(t('incomeHere'), money(own.income) + versus(map, own.income, map.areas.country.income, money))
      + (map.meta.bears ? row(t('bears'), num(district.bears ?? 0)) : '') + '</dl>'
      + '<h3>' + t('census') + '</h3><dl>' + METRICS.filter((k) => k.census).map((k) => row(pick(k.name), k.muni(m) === null ? t('noData') : k.text(k.muni(m)) + versus(map, k.muni(m), k.of(map.areas.country), k.text))).join('') + '</dl>'
      + '<section id="ballot">' + ballot({ muni: m }) + '</section>'
      + '<h3>' + t('past') + '</h3><dl id="past">' + pastRows(x) + '</dl>'
      + (seats.length > 1 ? '<h3>' + t('seats') + '</h3><ul class="seats">' + seats.map((s) => '<li><button type="button" class="link" data-muni="' + s.i + '">' + esc(s.name) + '</button> <b>' + num(s.pop) + '</b></li>').join('') + '</ul>' : '')
      + '<footer>' + wiki(m.q) + '<a class="report" target="_blank" rel="noopener" href="' + esc(reportUrl(map, x, m)) + '">' + t('report') + '</a></footer>';
    if (!historyReady()) loadHistory(map).then(() => view?.tile && renderBallot(), () => {}); // the year buttons show the message if this fails
    if (!timeReady()) loadTime(map).then(() => { if ($('#past') && current) $('#past').innerHTML = pastRows(current); }, () => { if ($('#past')) $('#past').textContent = t('timeFailed'); });
    panel.querySelector('.make').onclick = (e) => { const b = e.currentTarget; b.disabled = true; openCard(map, x, m, actions.capture).finally(() => (b.disabled = false)); };
  }

  function renderAbout() {
    const sk = getLang() !== 'en', cz = COUNTRY === 'cz', link = (u, n) => '<a target="_blank" rel="noopener" href="' + u + '">' + n + '</a>';
    const osm = link('https://www.openstreetmap.org/copyright', 'OpenStreetMap'), wd = link('https://www.wikidata.org', 'Wikidata'), wc = link('https://esa-worldcover.org', 'ESA WorldCover 2021'), dem = link('https://registry.opendata.aws/terrain-tiles/', 'AWS Terrain Tiles');
    $('#about-box').innerHTML = '<div class="ornament"></div><button type="button" class="x" aria-label="' + t('close') + '">' + UI.close + '</button><h1>' + (cz ? 'Hexčesko' : 'Hexlovensko') + '</h1>' + (sk && cz ? ABOUT_CS : sk
      ? '<p>Slovensko nakreslené ako mapa z ťahovej strategickej hry. Terén, lesy, polia, rieky, cesty, sídla aj hranice vychádzajú z otvorených dát. Jedno pole má na šírku 4 km a plochu asi 13,9 km².</p>'
        + '<h2>Ovládanie</h2><p>Ťahaním posúvate mapu, kolieskom alebo dvoma prstami približujete, pravým tlačidlom otáčate. Klávesy: šípky alebo WASD posun, + a − priblíženie, G mriežka, L ďalší pohľad, R rebríčky, / hľadanie, Esc zavrieť. Odkaz v adresnom riadku vždy otvorí práve to, čo vidíte.</p>'
        + '<h2>Ako vznikli čísla</h2><ul><li><b>Obyvatelia:</b> stav k 31. 12. 2025. Počet za obec pochádza z Wikidat. Počet na poli je odhad: obyvateľov obce rozdelíme podľa zastavanej plochy.</li><li><b>Číslo pri meste</b> je veľkosť mesta v štýle klasických stratégií: mesto veľkosti n má približne 1 000 × n<sup>2,8</sup> obyvateľov. Šípka ukazuje rast alebo pokles aspoň o 5 % od roku 2021. Ikona hovorí, čím je mesto známe, podľa pamiatok, surovín, viníc a priemyslu na jeho poli.</li><li><b>Priemery</b> za okresy, kraje a krajinu počítame z presných počtov ľudí a hlasov, nie z percent za obce.</li><li><b>Výnosy</b> sú herná skratka, nie oficiálna štatistika. Potrava vychádza z polí, lúk a vody, výroba z lesov, kopcov a priemyselných plôch, zlato z obyvateľov, diaľnic a železníc, veda z vysokých škôl a výskumu, kultúra z pamiatok, múzeí a divadiel, viera z kostolov.</li><li><b>Suroviny</b> označujú známe ložiská, pramene a výrobky. Niektoré bane sú už zatvorené. Víno je tam, kde je zmapovaných najviac viníc.</li><li><b>Domy, stromy a modely</b> sú ilustračné, ich hustota sleduje dáta.</li></ul><h2>Zdroje</h2>'
      : '<p>' + (cz ? 'Czechia' : 'Slovakia') + ' drawn as the map of a turn-based strategy game. Terrain, forests, fields, rivers, roads, settlements and borders come from open data. One tile is 4 km wide and covers about 13.9 km².</p>'
        + '<h2>Controls</h2><p>Drag to move, scroll or pinch to zoom, right-drag to rotate. Keys: arrows or WASD to move, + and − to zoom, G for the grid, L for the next view, R for rankings, / to search, Esc to close. The link in the address bar always opens exactly what you see.</p>'
        + '<h2>Where the numbers come from</h2><ul><li><b>Population:</b> as of ' + (cz ? '1 January 2025' : '31 December 2025') + '. The figure for a municipality comes from Wikidata. The figure for a tile is an estimate that spreads residents over built-up land.</li><li><b>The number next to a town</b> is its size in the style of classic strategy games: a size n city stands for about 1,000 × n<sup>2.8</sup> people. An arrow marks growth or decline of at least 5% since 2021. The icon says what the town is known for, based on the sights, resources, vineyards and industry on its tile.</li><li><b>Averages</b> for districts, regions and the country come from exact counts of people and votes, not from the percentages of municipalities.</li><li><b>Yields</b> are a game shorthand, not official statistics. Food comes from cropland, grassland and water, production from forests, hills and industrial land, gold from people, motorways and railways, science from universities and research, culture from sights, museums and theatres, faith from places of worship.</li><li><b>Resources</b> mark known deposits, springs and products. Some of the mines have closed. Wine appears where the most vineyards are mapped.</li><li><b>Houses, trees and models</b> are illustrative, but their density follows the data.</li></ul><h2>Sources</h2>')
      + '<ul><li>© ' + osm + ' contributors (ODbL): ' + pick(['hranice, rieky, cesty, železnice, vrchy, pamiatky', 'boundaries, rivers, roads, railways, peaks, sights']) + '. ' + pick(['Odvodené dáta mapy', 'The derived map data']) + ' (<a href="' + document.documentElement.dataset.map + '">' + document.documentElement.dataset.map.split('/').pop() + '</a>) ' + pick(['sú tiež pod licenciou ODbL.', 'are also under the ODbL.']) + '</li><li>' + wd + ' (CC0), Wikipedia: ' + pick(['obyvatelia a súradnice', 'population and coordinates']) + '</li>' + (cz
        ? '<li>' + link('https://www.volby.cz/opendata/opendata.htm', sk ? 'Český statistický úřad' : 'Czech Statistical Office') + ': ' + (sk ? 'volby do Poslanecké sněmovny 2006 až 2025 a nezaměstnanost podle obcí (prosinec 2024, z dat Úřadu práce ČR)' : 'parliamentary elections 2006 to 2025 and unemployment by municipality (December 2024, from Labour Office data)') + ', ' + link('https://csu.gov.cz/produkty/vysledky-scitani-2021-otevrena-data', pick(['sčítanie 2021', '2021 census'])) + ': ' + pick(['vek, vzdelanie, byty a domy podľa obcí', 'age, education, homes and houses by municipality']) + '</li><li>' + link('https://www.cssz.gov.cz/duchodova-statistika', sk ? 'Česká správa sociálního zabezpečení' : 'Czech Social Security Administration') + ': ' + (sk ? 'průměrný starobní důchod podle okresů, prosinec 2025' : 'average old-age pension by district, December 2025') + '</li>'
        : '<li>' + link('https://volby.statistics.sk/', pick(['Štatistický úrad SR', 'Statistical Office of the Slovak Republic'])) + ': ' + pick(['voľby do NR SR 2006 až 2023', 'parliamentary elections 2006 to 2023']) + ', ' + link('https://www.scitanie.sk/', pick(['sčítanie 2021', '2021 census'])) + ': ' + pick(['vek, vzdelanie, byty a domy podľa obcí', 'age, education, homes and houses by municipality']) + ', ' + link('https://statistiky.sk/', pick(['mzdy podľa okresov v roku 2025', 'wages by district in 2025'])) + ' (CC BY 4.0)</li><li>' + link('https://www.upsvr.gov.sk/statistiky/mesacne-statistiky-miest-a-obci.html', pick(['Ústredie práce, sociálnych vecí a rodiny', 'Central Office of Labour, Social Affairs and Family'])) + ': ' + pick(['nezamestnanosť podľa obcí', 'unemployment by municipality']) + '</li><li>' + link('https://www.pozormedved.sk/aktualna-mapa-hlaseni/', pick(['Štátna ochrana prírody SR', 'State Nature Conservancy of the Slovak Republic'])) + ': ' + pick(['hlásenia medveďa', 'bear reports']) + '</li>') + '<li>' + wc + ' (CC BY 4.0): © ESA WorldCover project / ' + pick(['obsahuje upravené dáta Copernicus Sentinel (2021)', 'contains modified Copernicus Sentinel data (2021)']) + '</li><li>' + dem + ' (Mapzen; SRTM, EU-DEM): ' + pick(['nadmorská výška', 'elevation']) + '</li><li>' + link('https://www.openhistoricalmap.org/', 'OpenHistoricalMap') + ' (CC0): ' + pick(['historické hranice', 'historical borders']) + '</li></ul>'
      + '<p class="fine">' + pick(['Nezávislý projekt. Nie je spojený so žiadnou hernou značkou ani jej vydavateľom. Dáta zostavené ', 'An independent project, not affiliated with any game brand or publisher. Data built ']) + map.meta.built + '.</p>';
    $('#about-box .x').onclick = () => $('#about-box').close();
  }

  // --- Search ---
  const index = [
    ...map.landmarks.map((l) => ({ names: [l[LANGS[0]], l.en], keys: [map.plain(l[LANGS[0]]), map.plain(l.en)], tile: l.tile, weight: 5e4, note: () => pick(LANDMARK_NAMES[l.type]) })),
    ...map.munis.map((m) => ({ names: [m.name, m.name], keys: [m.find], tile: m.tile, muni: m, weight: m.pop, note: () => map.districts[m.district].sk + ' · ' + num(m.pop) })),
    ...[...map.areas.regions, ...map.areas.districts].map((a) => ({ area: a, get keys() { return [map.plain(a.name()), map.plain(areaTitle(a)), ...(a.kind === 'district' ? ['okres ' + map.plain(a.name())] : [])]; }, weight: 0, note: () => t(a.kind) })),
    ...map.tiles.filter((x) => x.home && x.peak).map((x) => ({ names: [x.peak[0], x.peak[0]], keys: [map.plain(x.peak[0])], tile: x, weight: x.peak[1], note: () => num(x.peak[1]) + ' m' })),
  ];
  const input = $('#q'), list = $('#results');
  let found = [], active = 0;
  const draw = () => {
    list.hidden = !input.value.trim();
    input.setAttribute('aria-expanded', String(!list.hidden));
    list.innerHTML = found.length ? found.map((f, i) => '<li role="option" id="r' + i + '" data-i="' + i + '" aria-selected="' + (i === active) + '">' + esc(f.area ? areaTitle(f.area) : f.names[getLang() !== 'en' ? 0 : 1]) + '<small>' + esc(f.note()) + '</small></li>').join('') : '<li class="none">' + t('nothing') + '</li>';
    if (found.length) input.setAttribute('aria-activedescendant', 'r' + active); else input.removeAttribute('aria-activedescendant');
  };
  const pickFound = (f) => { if (!f) return; input.value = ''; found = []; draw(); input.blur(); actions.open(f.area ? { area: f.area } : { tile: f.tile, muni: f.muni }, true); };
  input.oninput = () => {
    const q = map.plain(input.value.trim());
    active = 0;
    found = !q ? [] : index.map((e) => { const k = Math.min(...e.keys.map((s) => (s === q ? 0 : s.startsWith(q) ? 1 : s.includes(' ' + q) ? 2 : s.includes(q) ? 3 : 9))); return [k, e]; })
      .filter(([k]) => k < 9).sort((a, b) => a[0] - b[0] || b[1].weight - a[1].weight).slice(0, 8).map(([, e]) => e);
    draw();
  };
  input.onkeydown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); active = (active + (e.key === 'ArrowDown' ? 1 : found.length - 1)) % (found.length || 1); draw(); }
    if (e.key === 'Enter') pickFound(found[active]);
    if (e.key === 'Escape') { input.value = ''; draw(); input.blur(); }
    e.stopPropagation();
  };
  list.onpointerdown = (e) => { e.preventDefault(); pickFound(found[e.target.closest('li')?.dataset.i]); };
  input.onblur = () => (list.hidden = true);
  input.onfocus = () => input.value.trim() && draw();

  function setLens(id) {
    lens = LENSES.find((l) => l.id === id);
    focus.lo = 0;
    focus.hi = 1;
    renderLenses();
    $('#legend').replaceChildren();
    if (lens.id === 'history') return pickMoment(momentIndex());
    renderLegend();
    actions.lens(lens);
  }
  $('#dock').onclick = (e) => {
    const b = e.target.closest('#lenses button, #more button');
    if (!b) return;
    if (b.id === 'open-more') return openMore($('#more').hidden);
    if (b.dataset.layer) {
      const on = (layers[b.dataset.layer] = !layers[b.dataset.layer]);
      b.setAttribute('aria-pressed', String(on));
      return actions.layer(b.dataset.layer, on);
    }
    openMore(false);
    const back = b.closest('#more') ? '#open-more' : '#lenses [data-lens=' + b.dataset.lens + ']';
    if (b.dataset.lens === 'vote' && lens.id !== 'vote') setParty(null);
    setLens(lens.id === b.dataset.lens ? 'terrain' : b.dataset.lens);
    $(back).focus({ preventScroll: true });
  };
  addEventListener('pointerdown', (e) => { if (!$('#more').hidden && !e.target.closest('#more, #open-more')) openMore(false); });
  for (const id of ['#legend', '#panel', '#totals']) $(id).addEventListener('click', follow);
  $('#stats').onclick = () => actions.open({ area: map.areas.country }, true);
  $('#ranks').onclick = () => (view?.rank ? actions.open(null) : actions.open({ rank: { metric: METRICS.find((m) => m.lens === lens.id && (m.id !== 'party' || currentParty()))?.id ?? 'people', party: currentParty(), level: 'district', up: false } }));
  $('#link').onclick = async () => {
    const b = $('#link');
    let text = 'copied';
    try { await navigator.clipboard.writeText(actions.link()); } catch { text = 'copyFailed'; }
    $('#hint').textContent = t(text);
    $('#hint').hidden = false;
    b.classList.add('done');
    setTimeout(() => { b.classList.remove('done'); $('#hint').hidden = true; }, 1800);
  };
  $('#lang').onclick = () => { setLang(getLang() === 'en' ? LANGS[0] : 'en'); renderStatic(); if (view) show(view); actions.language(); };
  $('#about').onclick = () => $('#about-box').showModal();
  $('#about-box').onclick = (e) => e.target === e.currentTarget && e.currentTarget.close();
  $('#zoom-in').onclick = () => actions.zoom(0.7);
  $('#zoom-out').onclick = () => actions.zoom(1.4);
  $('#whole').onclick = () => actions.whole();
  $('#grid').onclick = () => $('#grid').setAttribute('aria-pressed', String(actions.grid()));
  renderStatic();

  const tip = $('#tip');
  return {
    show,
    /** What the address bar should keep. */
    state: () => ({
      tile: current ? current.q + ',' + current.r : null, muni: view?.muni && view.muni !== municipality(current) ? view.muni.q : null, area: view?.area?.id, rank: view?.rank && [view.rank.metric, view.rank.level, ...(view.rank.up ? ['up'] : [])].join('.'),
      lens: lens.id === 'terrain' ? null : lens.id, period: lens.id === 'history' ? moment().year : null, year: currentYear() === YEARS.at(-1) ? null : currentYear(), of: view?.rank?.metric === 'party' ? view.rank.party : null,
      party: lens.id === 'vote' ? currentParty() : null, only: filtered() ? Math.round(focus.lo * 100) + '-' + Math.round(focus.hi * 100) : null,
    }),
    /** Brings back a state from a link. Unknown parts are ignored. Returns the view it opened, if any. */
    async restore(s) {
      const id = lensesFor(map).some((l) => l.id === s.lens) ? s.lens : 'terrain';
      setParty(null);
      await setYear(map, YEARS.includes(+s.year) ? +s.year : YEARS.at(-1)).catch(() => {});
      wanted = currentYear();
      if (id === 'vote' && election().parties.includes(s.party)) setParty(s.party);
      if (id === 'history') setMoment(Math.max(0, MOMENTS.findIndex((m) => m.year === +s.period)));
      setLens(id);
      const only = /^(\d+)-(\d+)$/.exec(s.only ?? '');
      if (only && lens.scale?.(map) && +only[1] < +only[2] && +only[2] <= 100) { focus.lo = only[1] / 100; focus.hi = only[2] / 100; renderLegend(); actions.lens(lens); }
      const [metric, level, up] = (s.rank ?? '').split('.'), tile = /^-?\d+,-?\d+$/.test(s.tile ?? '') && map.byKey.get(key(...s.tile.split(',').map(Number)));
      const muni = s.muni && tile?.seats?.map((i) => map.munis[i]).find((m) => m.q === s.muni);
      const next = tile?.home ? { tile, muni } : map.areas.list.has(s.area) ? { area: map.areas.list.get(s.area) } : metricOf(metric) ? { rank: { metric, level: ['region', 'district', 'muni'].includes(level) ? level : 'district', up: up === 'up', party: s.of } } : null;
      actions.open(next);
      return next;
    },
    cycle(step) { const all = lensesFor(map); if (lens.id !== 'vote') setParty(null); setLens(all[(all.indexOf(lens) + step + all.length) % all.length].id); },
    closeMore() { const open = !$('#more').hidden; openMore(false); return open; },
    clicksArea: () => lens.id === 'regions' || lens.id === 'districts' ? lens.id : null,
    view: () => view,
    tip(x, px, py) {
      tip.hidden = !x;
      if (!x) return;
      const y = YIELDS.map((k, i) => (x.yields[i] ? '<span style="color:' + k.color + '">' + YIELD_ICONS[k.id] + x.yields[i] + '</span>' : '')).join('');
      tip.innerHTML = '<b>' + esc(map.munis[x.seats[0] ?? x.muni].name) + '</b><small>' + terrainName(x) + '</small>' + (lens.value ? '<strong>' + esc(lens.value(x, map)) + '</strong>' : '<div>' + y + '</div>');
      tip.style.transform = 'translate(' + Math.min(px + 16, innerWidth - 210) + 'px,' + Math.min(py + 18, innerHeight - 90) + 'px)';
    },
    citySize,
  };
}

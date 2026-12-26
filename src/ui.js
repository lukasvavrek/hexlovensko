import { LANDMARK_ICONS, RESOURCE_ICONS, UI, YIELD_ICONS } from './icons.js';
import { YEARS, color, currentYear, election, historyReady, loadHistory, setYear, winner } from './elections.js';
import { MOMENTS, loadTime, moment, momentIndex, past, setMoment, timeReady } from './history.js';
import { LENSES, lensesFor, percent, signed } from './lenses.js';
import { REGION_COLORS } from './props.js';
import { citySize } from './labels.js';
import { openCard } from './card.js';
import { reportUrl } from './report.js';
import { ABOUT_CS } from './cs.js';
import { COUNTRY, LANGS, LANDMARK_NAMES, RESOURCE_NAMES, YIELDS, getLang, num, parkName, pick, regionName, setLang, t, terrainName } from './i18n.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const wiki = (q) => (q ? '<a class="wiki" target="_blank" rel="noopener" href="https://www.wikidata.org/wiki/Special:GoToLinkedPage/' + getLang() + 'wiki/' + q + '">' + t('wiki') + '</a>' : '');
const COVER = [['forest', '#4f7d43'], ['crop', '#d3ae4c'], ['grass', '#a6bf6b'], ['built', '#b9634c'], ['water', '#4a8fb5']];

export function createUI(map, actions) {
  let current = null, lens = LENSES[0];

  function renderStatic() {
    document.title = t('title');
    const totals = YIELDS.map((_, i) => map.tiles.reduce((s, x) => s + (x.home ? x.yields[i] : 0), 0));
    $('#stats').innerHTML = [[num(map.munis.reduce((s, m) => s + m.pop, 0)), t('people')], [num(map.munis.length), t('villages')], [num(map.tiles.filter((x) => x.home).length), t('tilesCount')]]
      .map(([n, l]) => '<span><b>' + n + '</b> ' + l + '</span>').join('');
    $('#totals').innerHTML = YIELDS.map((y, i) => '<span style="color:' + y.color + '" title="' + pick(y.name) + '">' + YIELD_ICONS[y.id] + '<b>' + num(totals[i]) + '</b></span>').join('');
    $('#q').placeholder = t('search');
    $('#q').setAttribute('aria-label', t('search'));
    for (const [id, icon, text] of [['zoom-in', 'plus', 'zoomIn'], ['zoom-out', 'minus', 'zoomOut'], ['whole', 'home', 'home'], ['grid', 'grid', 'grid'], ['about', 'help', 'help']]) {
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
    $('#lenses').innerHTML = lensesFor(map).map((l) => '<button type="button" data-lens="' + l.id + '" aria-pressed="' + (l === lens) + '">' + UI[l.id] + '<span>' + pick(l.name) + '</span></button>').join('');
    $('#hint').textContent = t('pick');
    renderLegend();
    renderAbout();
  }

  /** Buttons for the election year. With a municipality, each one carries the colour of the party that won there. */
  function years(m) {
    return '<div class="years" role="group" aria-label="' + t('electionYear') + '">' + YEARS.map((y) => {
      const w = m && election(y) && winner(m, y);
      return '<button type="button" data-year="' + y + '" aria-pressed="' + (y === currentYear()) + '"' + (w ? ' title="' + esc(w.name) + (w.share === undefined ? '' : ' ' + percent(w.share)) + '" style="--won:' + w.color + '"' : '') + '>' + y + '</button>';
    }).join('') + '</div>';
  }
  function ballot(m) {
    const e = election(), r = e.of(m);
    return '<h3>' + t('election') + ' ' + e.year + '</h3>' + years(m) + (!r ? '<p>' + t('noData') + '</p>'
      : '<ul class="votes">' + r.shares.map((s, i) => [s, e.parties[i]]).sort((a, b) => b[0] - a[0]).slice(0, 5).filter(([s]) => s > 0).map(([s, p]) => '<li><span>' + p + '</span><b>' + percent(s) + '</b><i style="width:' + s + '%;background:' + color(p) + '"></i></li>').join('') + '</ul>'
        + '<p class="turnout">' + t('turnout') + ': ' + (r.turnout === null ? t('noData') : percent(r.turnout)) + '</p>');
  }
  const municipality = (x) => map.munis[x.seats.length ? x.seats.reduce((a, b) => (map.munis[b].pop > map.munis[a].pop ? b : a)) : x.muni];
  function renderBallot() { const box = $('#ballot'); if (box && current) box.innerHTML = ballot(municipality(current)); }
  const pastRows = (x) => (timeReady() ? MOMENTS.slice(0, -1).map((m) => [pick(m.short), past(x, map, m.year)]).filter(([, v]) => v).map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + esc(v) + '</dd></div>').join('') : '');
  let wanted = currentYear();
  async function pickYear(e) {
    const b = e.target.closest('[data-year]');
    if (!b) return;
    const box = b.closest('#legend, #ballot').id, y = (wanted = +b.dataset.year);
    try { await setYear(map, y); } catch { b.closest('.years').insertAdjacentHTML('afterend', b.closest('.years').nextElementSibling?.matches('.failed') ? '' : '<p class="failed" role="alert">' + t('historyFailed') + '</p>'); return; }
    if (y !== wanted) await setYear(map, wanted);
    renderLegend();
    renderBallot();
    if (lens.id === 'vote') actions.lens(lens);
    $('#' + box + ' [data-year="' + wanted + '"]')?.focus({ preventScroll: true });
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
  const chip = ([c, n]) => '<li><i style="background:' + c + '"></i>' + esc(n) + '</li>';

  function renderLegend() {
    const box = $('#legend'), l = lens.legend?.(map);
    box.hidden = !l;
    if (!l) return;
    if (l.time) return renderTime(l);
    box.innerHTML = '<h2>' + pick(lens.name) + (l.count ? ' (' + l.count + ')' : '') + (l.year ? ' ' + l.year : '') + '</h2>' + (l.year ? years() : '')
      + (l.bar ? '<div class="bar" style="background:' + l.bar + '"></div><div class="ends"><span>' + l.from + '</span><span>' + l.to + '</span></div>' : '')
      + (l.chips ? '<ul>' + l.chips.map(chip).join('') + '</ul>' : '')
      + (l.note ? '<p>' + l.note + '</p>' : '');
  }

  function renderTile(x) {
    current = x;
    const panel = $('#panel');
    panel.hidden = !x;
    document.body.classList.toggle('has-panel', !!x);
    if (!x) return;
    $('#hint').hidden = true;
    const seats = x.seats.map((i) => map.munis[i]).sort((a, b) => b.pop - a.pop), m = seats[0] ?? map.munis[x.muni];
    const kind = m.name === map.meta.capital && seats.length ? t('capital') : !seats.length ? t('wild') : m.town ? t('town') : t('village');
    const district = map.districts[x.district], region = map.regions[x.region];
    const row = (k, v) => (v ? '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>' : '');
    const counted = [[x.counts[0], 'churches'], [x.counts[1], 'culture'], [x.counts[2], 'science'], [x.counts[3], 'industry'], [x.counts[4], 'vines']].filter(([n]) => n > 0);
    panel.innerHTML = '<div class="ornament"></div><button type="button" class="x" aria-label="' + t('close') + '">' + UI.close + '</button>'
      + '<header style="--region:' + REGION_COLORS[x.region] + '"><p>' + kind + '</p><h1>' + esc(m.name) + '</h1>'
      + (seats.length ? '<p class="pop"><b>' + num(m.pop) + '</b> ' + t('people') + ' · ' + (getLang() === 'en' ? 'no. ' : '') + num(m.rank) + t('rank') + '</p>' : '')
      + '<p>' + (getLang() !== 'en' ? 'okres ' + esc(district.sk) : esc(district.sk) + ' district') + ', ' + esc(regionName(region)) + '</p></header>'
      + '<p class="terrain">' + terrainName(x) + '</p>'
      + '<div class="yields" aria-label="' + t('yields') + '">' + YIELDS.map((y, i) => '<span class="' + (x.yields[i] ? '' : 'zero') + '" style="color:' + y.color + '" title="' + pick(y.name) + '">' + YIELD_ICONS[y.id] + '<b>' + x.yields[i] + '</b><small>' + pick(y.name) + '</small></span>').join('') + '</div><button type="button" class="make">' + t('share') + '</button>'
      + x.landmarks.map((l) => '<section class="card"><i class="mark ' + l.type + '">' + LANDMARK_ICONS[l.type] + '</i><div><small>' + pick(LANDMARK_NAMES[l.type]) + '</small><h2>' + esc(l[getLang()]) + '</h2><p>' + esc(l[getLang() + 'Text']) + '</p>' + wiki(l.q) + '</div></section>').join('')
      + x.resources.map((r) => '<section class="card slim"><i class="res">' + RESOURCE_ICONS[r.type] + '</i><div><small>' + t('resource') + '</small><h2>' + pick(RESOURCE_NAMES[r.type]) + '</h2><p>' + esc(r.place) + '</p></div></section>').join('')
      + '<h3>' + t('cover') + '</h3><div class="cover">' + COVER.map(([k, c]) => (x[k] ? '<i style="background:' + c + ';flex:' + x[k] + '"></i>' : '')).join('') + '</div><p class="key">'
      + COVER.filter(([k]) => x[k] >= 1).map(([k, c]) => '<span><i style="background:' + c + '"></i>' + t(k) + ' ' + x[k] + ' %</span>').join('') + '</p>'
      + '<dl>' + row(t('elevation'), num(x.mean) + ' m ' + t('average') + ', ' + num(x.max) + ' m ' + t('top'))
      + row(t('peak'), x.peak && esc(x.peak[0]) + ', ' + num(x.peak[1]) + ' m')
      + row(t('inTile'), num(x.pop)) + row(t('rivers'), x.rivers.map(esc).join(', ')) + row(t('park'), x.park >= 0 && esc(parkName(map.parks[x.park])))
      + row(t('found'), counted.map(([n, k]) => t(k) + ': ' + num(n) + (k === 'industry' || k === 'vines' ? ' ha' : '')).join('<br>')) + '</dl>'
      + '<h3>' + t('inNumbers') + (seats.length > 1 || !seats.length ? ': ' + esc(m.name) : '') + '</h3><dl>' + row(t('change'), m.change === null ? t('noData') : signed(m.change)) + row(t('pdu'), m.pdu === null ? t('noData') : percent(m.pdu))
      + (map.meta.bears ? row(t('bears'), num(district.bears ?? 0)) : '') + '</dl>'
      + '<section id="ballot">' + ballot(m) + '</section>'
      + '<h3>' + t('past') + '</h3><dl id="past">' + pastRows(x) + '</dl>'
      + (seats.length > 1 ? '<h3>' + t('seats') + '</h3><ul class="seats">' + seats.map((s) => '<li>' + esc(s.name) + ' <b>' + num(s.pop) + '</b></li>').join('') + '</ul>' : '')
      + '<footer>' + wiki(m.q) + '<a class="report" target="_blank" rel="noopener" href="' + esc(reportUrl(map, x, m)) + '">' + t('report') + '</a></footer>';
    panel.scrollTop = 0;
    panel.querySelector('#ballot').onclick = pickYear;
    if (!historyReady()) loadHistory(map).then(renderBallot, () => {}); // the year buttons show the message if this fails
    if (!timeReady()) loadTime(map).then(() => { if (current) $('#past').innerHTML = pastRows(current); }, () => { if ($('#past')) $('#past').textContent = t('timeFailed'); });
    panel.querySelector('.make').onclick = (e) => { const b = e.currentTarget; b.disabled = true; openCard(map, x, m, actions.capture).finally(() => (b.disabled = false)); };
    panel.querySelector('.x').onclick = () => actions.select(null);
  }

  function renderAbout() {
    const sk = getLang() !== 'en', cz = COUNTRY === 'cz', link = (u, n) => '<a target="_blank" rel="noopener" href="' + u + '">' + n + '</a>';
    const osm = link('https://www.openstreetmap.org/copyright', 'OpenStreetMap'), wd = link('https://www.wikidata.org', 'Wikidata'), wc = link('https://esa-worldcover.org', 'ESA WorldCover 2021'), dem = link('https://registry.opendata.aws/terrain-tiles/', 'AWS Terrain Tiles');
    $('#about-box').innerHTML = '<div class="ornament"></div><button type="button" class="x" aria-label="' + t('close') + '">' + UI.close + '</button><h1>' + (cz ? 'Hexčesko' : 'Hexlovensko') + '</h1>' + (sk && cz ? ABOUT_CS : sk
      ? '<p>Slovensko nakreslené ako mapa z ťahovej strategickej hry. Terén, lesy, polia, rieky, cesty, sídla aj hranice vychádzajú z otvorených dát. Jedno pole má na šírku 4 km a plochu asi 13,9 km².</p>'
        + '<h2>Ovládanie</h2><p>Ťahaním posúvate mapu, kolieskom alebo dvoma prstami približujete, pravým tlačidlom otáčate. Klávesy: šípky alebo WASD posun, + a − priblíženie, G mriežka, Esc zavrieť.</p>'
        + '<h2>Ako vznikli čísla</h2><ul><li><b>Obyvatelia:</b> stav k 31. 12. 2025. Počet za obec pochádza z Wikidat. Počet na poli je odhad: obyvateľov obce rozdelíme podľa zastavanej plochy.</li><li><b>Číslo pri meste</b> je veľkosť mesta v štýle klasických stratégií: mesto veľkosti n má približne 1 000 × n<sup>2,8</sup> obyvateľov.</li><li><b>Výnosy</b> sú herná skratka, nie oficiálna štatistika. Potrava vychádza z polí, lúk a vody, výroba z lesov, kopcov a priemyselných plôch, zlato z obyvateľov, diaľnic a železníc, veda z vysokých škôl a výskumu, kultúra z pamiatok, múzeí a divadiel, viera z kostolov.</li><li><b>Suroviny</b> označujú známe ložiská, pramene a výrobky. Niektoré bane sú už zatvorené. Víno je tam, kde je zmapovaných najviac viníc.</li><li><b>Domy, stromy a modely</b> sú ilustračné, ich hustota sleduje dáta.</li></ul><h2>Zdroje</h2>'
      : '<p>' + (cz ? 'Czechia' : 'Slovakia') + ' drawn as the map of a turn-based strategy game. Terrain, forests, fields, rivers, roads, settlements and borders come from open data. One tile is 4 km wide and covers about 13.9 km².</p>'
        + '<h2>Controls</h2><p>Drag to move, scroll or pinch to zoom, right-drag to rotate. Keys: arrows or WASD to move, + and − to zoom, G for the grid, Esc to close.</p>'
        + '<h2>Where the numbers come from</h2><ul><li><b>Population:</b> as of ' + (cz ? '1 January 2025' : '31 December 2025') + '. The figure for a municipality comes from Wikidata. The figure for a tile is an estimate that spreads residents over built-up land.</li><li><b>The number next to a town</b> is its size in the style of classic strategy games: a size n city stands for about 1,000 × n<sup>2.8</sup> people.</li><li><b>Yields</b> are a game shorthand, not official statistics. Food comes from cropland, grassland and water, production from forests, hills and industrial land, gold from people, motorways and railways, science from universities and research, culture from sights, museums and theatres, faith from places of worship.</li><li><b>Resources</b> mark known deposits, springs and products. Some of the mines have closed. Wine appears where the most vineyards are mapped.</li><li><b>Houses, trees and models</b> are illustrative, but their density follows the data.</li></ul><h2>Sources</h2>')
      + '<ul><li>© ' + osm + ' contributors (ODbL): ' + pick(['hranice, rieky, cesty, železnice, vrchy, pamiatky', 'boundaries, rivers, roads, railways, peaks, sights']) + '. ' + pick(['Odvodené dáta mapy', 'The derived map data']) + ' (<a href="' + document.documentElement.dataset.map + '">' + document.documentElement.dataset.map.split('/').pop() + '</a>) ' + pick(['sú tiež pod licenciou ODbL.', 'are also under the ODbL.']) + '</li><li>' + wd + ' (CC0), Wikipedia: ' + pick(['obyvatelia a súradnice', 'population and coordinates']) + '</li>' + (cz
        ? '<li>' + link('https://www.volby.cz/opendata/opendata.htm', sk ? 'Český statistický úřad' : 'Czech Statistical Office') + ': ' + (sk ? 'volby do Poslanecké sněmovny 2006 až 2025 a nezaměstnanost podle obcí (prosinec 2024, z dat Úřadu práce ČR)' : 'parliamentary elections 2006 to 2025 and unemployment by municipality (December 2024, from Labour Office data)') + '</li>'
        : '<li>' + link('https://volby.statistics.sk/', pick(['Štatistický úrad SR', 'Statistical Office of the Slovak Republic'])) + ': ' + pick(['voľby do NR SR 2006 až 2023', 'parliamentary elections 2006 to 2023']) + '</li><li>' + link('https://www.upsvr.gov.sk/statistiky/mesacne-statistiky-miest-a-obci.html', pick(['Ústredie práce, sociálnych vecí a rodiny', 'Central Office of Labour, Social Affairs and Family'])) + ': ' + pick(['nezamestnanosť podľa obcí', 'unemployment by municipality']) + '</li><li>' + link('https://www.pozormedved.sk/aktualna-mapa-hlaseni/', pick(['Štátna ochrana prírody SR', 'State Nature Conservancy of the Slovak Republic'])) + ': ' + pick(['hlásenia medveďa', 'bear reports']) + '</li>') + '<li>' + wc + ' (CC BY 4.0): © ESA WorldCover project / ' + pick(['obsahuje upravené dáta Copernicus Sentinel (2021)', 'contains modified Copernicus Sentinel data (2021)']) + '</li><li>' + dem + ' (Mapzen; SRTM, EU-DEM): ' + pick(['nadmorská výška', 'elevation']) + '</li><li>' + link('https://www.openhistoricalmap.org/', 'OpenHistoricalMap') + ' (CC0): ' + pick(['historické hranice', 'historical borders']) + '</li></ul>'
      + '<p class="fine">' + pick(['Nezávislý projekt. Nie je spojený so žiadnou hernou značkou ani jej vydavateľom. Dáta zostavené ', 'An independent project, not affiliated with any game brand or publisher. Data built ']) + map.meta.built + '.</p>';
    $('#about-box .x').onclick = () => $('#about-box').close();
  }

  // --- Search ---
  const index = [
    ...map.landmarks.map((l) => ({ names: [l[LANGS[0]], l.en], keys: [map.plain(l[LANGS[0]]), map.plain(l.en)], tile: l.tile, weight: 5e4, note: () => pick(LANDMARK_NAMES[l.type]) })),
    ...map.munis.map((m) => ({ names: [m.name, m.name], keys: [m.find], tile: m.tile, weight: m.pop, note: () => map.districts[m.tile.district].sk + ' · ' + num(m.pop) })),
    ...map.tiles.filter((x) => x.home && x.peak).map((x) => ({ names: [x.peak[0], x.peak[0]], keys: [map.plain(x.peak[0])], tile: x, weight: x.peak[1], note: () => num(x.peak[1]) + ' m' })),
  ];
  const input = $('#q'), list = $('#results');
  let found = [], active = 0;
  const draw = () => {
    list.hidden = !input.value.trim();
    input.setAttribute('aria-expanded', String(!list.hidden));
    list.innerHTML = found.length ? found.map((f, i) => '<li role="option" id="r' + i + '" data-i="' + i + '" aria-selected="' + (i === active) + '">' + esc(f.names[getLang() !== 'en' ? 0 : 1]) + '<small>' + esc(f.note()) + '</small></li>').join('') : '<li class="none">' + t('nothing') + '</li>';
    if (found.length) input.setAttribute('aria-activedescendant', 'r' + active); else input.removeAttribute('aria-activedescendant');
  };
  const go = (f) => { if (!f) return; input.value = ''; found = []; draw(); input.blur(); actions.goTo(f.tile); };
  input.oninput = () => {
    const q = map.plain(input.value.trim());
    active = 0;
    found = !q ? [] : index.map((e) => { const k = Math.min(...e.keys.map((s) => (s === q ? 0 : s.startsWith(q) ? 1 : s.includes(' ' + q) ? 2 : s.includes(q) ? 3 : 9))); return [k, e]; })
      .filter(([k]) => k < 9).sort((a, b) => a[0] - b[0] || b[1].weight - a[1].weight).slice(0, 8).map(([, e]) => e);
    draw();
  };
  input.onkeydown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); active = (active + (e.key === 'ArrowDown' ? 1 : found.length - 1)) % (found.length || 1); draw(); }
    if (e.key === 'Enter') go(found[active]);
    if (e.key === 'Escape') { input.value = ''; draw(); input.blur(); }
    e.stopPropagation();
  };
  list.onpointerdown = (e) => { e.preventDefault(); go(found[e.target.closest('li')?.dataset.i]); };
  input.onblur = () => (list.hidden = true);
  input.onfocus = () => input.value.trim() && draw();

  $('#lenses').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const next = LENSES.find((l) => l.id === b.dataset.lens);
    lens = next === lens ? LENSES[0] : next;
    for (const o of $('#lenses').children) o.setAttribute('aria-pressed', String(o.dataset.lens === lens.id));
    $('#legend').replaceChildren();
    if (lens.id === 'history') return pickMoment(momentIndex());
    renderLegend();
    actions.lens(lens);
  };
  $('#legend').onclick = (e) => { const b = e.target.closest('[data-moment]'); if (b) pickMoment(+b.dataset.moment); else pickYear(e); };
  $('#lang').onclick = () => { setLang(getLang() === 'en' ? LANGS[0] : 'en'); renderStatic(); if (current) renderTile(current); actions.language(); };
  $('#about').onclick = () => $('#about-box').showModal();
  $('#about-box').onclick = (e) => e.target === e.currentTarget && e.currentTarget.close();
  $('#zoom-in').onclick = () => actions.zoom(0.7);
  $('#zoom-out').onclick = () => actions.zoom(1.4);
  $('#whole').onclick = () => actions.whole();
  $('#grid').onclick = () => $('#grid').setAttribute('aria-pressed', String(actions.grid()));
  renderStatic();

  const tip = $('#tip');
  return {
    show: renderTile,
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

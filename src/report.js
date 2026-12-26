import { LANDMARK_NAMES, RESOURCE_NAMES, getLang, num, pick } from './i18n.js';

const REPO = 'https://github.com/lukasvavrek/hexlovensko';

export const tileUrl = (x) => location.origin + location.pathname + '#' + x.q + ',' + x.r;

/** Link to a new GitHub issue that already says which tile is wrong and what the site shows there. */
export function reportUrl(map, x, m) {
  const sk = getLang() === 'sk';
  const shown = [
    (sk ? 'Obec: ' : 'Municipality: ') + m.name + ' (' + num(m.pop) + ')',
    ...x.landmarks.map((l) => pick(LANDMARK_NAMES[l.type]) + ': ' + l[getLang()] + '. ' + l[getLang() + 'Text']),
    ...x.resources.map((r) => pick(RESOURCE_NAMES[r.type]) + ': ' + r.place),
  ];
  const body = [
    sk ? '**Čo je zle?**' : '**What is wrong?**', '', '',
    sk ? '**Ako to má byť? Ak viete, pridajte zdroj.**' : '**What should it say? Add a source if you have one.**', '', '',
    '---', (sk ? 'Pole: ' : 'Tile: ') + tileUrl(x), (sk ? 'Dáta z: ' : 'Data built: ') + map.meta.built, '',
    sk ? 'Na poli sa zobrazuje:' : 'The tile shows:', ...shown.map((s) => '- ' + s),
  ].join('\n');
  return REPO + '/issues/new?' + new URLSearchParams({ title: (sk ? 'Chyba na poli: ' : 'Mistake on tile: ') + m.name + ' (' + x.q + ', ' + x.r + ')', body });
}

import { LANDMARK_NAMES, RESOURCE_NAMES, getLang, num, pick } from './i18n.js';

const REPO = 'https://github.com/lukasvavrek/hexlovensko';

/** Link to a tile. Names the municipality when it is not the largest one there. */
export const tileUrl = (x, m, map) => location.origin + location.pathname + '#' + (x.seats.some((i) => map.munis[i].pop > m.pop) ? 'tile=' + x.q + ',' + x.r + '&muni=' + m.q : x.q + ',' + x.r);

/** Link to a new GitHub issue that already says which tile is wrong and what the site shows there. */
export function reportUrl(map, x, m) {
  const shown = [
    pick(['Obec: ', 'Municipality: ']) + m.name + ' (' + num(m.pop) + ')',
    ...x.landmarks.map((l) => pick(LANDMARK_NAMES[l.type]) + ': ' + l[getLang()] + '. ' + l[getLang() + 'Text']),
    ...x.resources.map((r) => pick(RESOURCE_NAMES[r.type]) + ': ' + r.place),
  ];
  const body = [
    pick(['**Čo je zle?**', '**What is wrong?**']), '', '',
    pick(['**Ako to má byť? Ak viete, pridajte zdroj.**', '**What should it say? Add a source if you have one.**']), '', '',
    '---', pick(['Pole: ', 'Tile: ']) + tileUrl(x, m, map), pick(['Dáta z: ', 'Data built: ']) + map.meta.built, '',
    pick(['Na poli sa zobrazuje:', 'The tile shows:']), ...shown.map((s) => '- ' + s),
  ].join('\n');
  return REPO + '/issues/new?' + new URLSearchParams({ title: pick(['Chyba na poli: ', 'Mistake on tile: ']) + m.name + ' (' + x.q + ', ' + x.r + ')', body });
}

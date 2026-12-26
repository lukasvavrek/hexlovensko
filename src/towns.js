// What a town is known for, read from the map itself. The first rule that fits wins.
import { LANDMARK_ICONS, RESOURCE_ICONS } from './icons.js';

const MINED = ['gold', 'silver', 'copper', 'iron', 'salt', 'opal', 'magnesite', 'talc', 'coal', 'uranium', 'antimony', 'garnet', 'lithium'];
const has = (...types) => (x) => x.resources.some((r) => types.includes(r.type));
const sight = (type) => (x) => x.landmarks.some((l) => l.type === type);
const RULES = [
  { id: 'heritage', name: ['Mesto svetového dedičstva', 'World Heritage town'], icon: LANDMARK_ICONS.unesco, test: sight('unesco') },
  { id: 'thermal', name: ['Termálne mesto', 'Thermal spring town'], icon: RESOURCE_ICONS.thermal, test: has('thermal') },
  { id: 'wine', name: ['Vinárske mesto', 'Wine town'], icon: RESOURCE_ICONS.wine, test: (x) => has('wine')(x) || x.counts[4] >= 100 },
  { id: 'mining', name: ['Banícke mesto', 'Mining town'], icon: RESOURCE_ICONS.coal, test: has(...MINED) },
  { id: 'beer', name: ['Pivovarnícke mesto', 'Brewing town'], icon: RESOURCE_ICONS.beer, test: has('beer', 'hops') },
  { id: 'glass', name: ['Sklárske mesto', 'Glassmaking town'], icon: RESOURCE_ICONS.glass, test: has('glass') },
  { id: 'castle', name: ['Hradné mesto', 'Castle town'], icon: LANDMARK_ICONS.castle, test: sight('castle') },
  { id: 'industry', name: ['Priemyselné mesto', 'Industrial town'], icon: LANDMARK_ICONS.factory, test: (x) => x.counts[3] >= 120 },
];
/** Gives each town a `kind` from the tile it stands on. Where two towns share a tile, a sight or resource counts only for the town it is named after. */
export function nameTowns(map) {
  const stem = (s) => map.plain(s).slice(0, 4);
  for (const m of map.munis) if (m.town && m.name !== map.meta.capital) {
    const x = m.tile, shared = x.seats.filter((i) => map.munis[i].town).length > 1;
    const own = !shared ? x : { counts: x.counts, resources: x.resources.filter((r) => r.place === m.name), landmarks: x.landmarks.filter((l) => map.plain(l.sk ?? l.cs).split(' ').some((w) => w.startsWith(stem(m.name)))) };
    const kind = RULES.find((r) => r.test(own)), mined = kind?.id === 'mining' && own.resources.find((r) => MINED.includes(r.type));
    m.kind = mined ? { ...kind, icon: RESOURCE_ICONS[mined.type] } : kind;
  }
}

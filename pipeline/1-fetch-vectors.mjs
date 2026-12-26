// Vector sources: OpenStreetMap (Overpass) and Wikidata.
import { cached, get, overpass, sparql } from './lib.mjs';
import { LANDMARKS } from './curated.mjs';
import { fetchStatistics } from './statistics.mjs';

const SK = 'area["ISO3166-1"="SK"][admin_level=2]->.a;';
const jobs = {
  'country.json': 'rel["ISO3166-1"="SK"][admin_level=2];out geom;',
  'regions.json': SK + 'rel(area.a)[boundary=administrative][admin_level=4];out geom;',
  'districts.json': SK + 'rel(area.a)[boundary=administrative][admin_level=6];out geom;',
  'municipalities.json': SK + 'rel(area.a)[boundary=administrative][admin_level=8];out geom;',
  'places.json': SK + 'node(area.a)[place~"^(city|town)$"];out;',
  'rivers.json': SK + 'way(area.a)[waterway=river];out tags geom;',
  'danube.json': 'way[waterway=river][name~"Duna|Dunaj|Donau|Morava|March|Tisa|Tisza|Dunajec|Poprad|Ipeľ|Ipoly"](47.7,16.8,49.65,22.6);out tags geom;',
  'lakes.json': SK + '(way(area.a)[natural=water][name](if:length()>2500);rel(area.a)[natural=water][name];);out tags center geom;',
  'parks.json': SK + 'rel(area.a)[boundary~"^(national_park|protected_area)$"][name~"[Nn]árodný park"];out geom;',
  'parks2.json': SK + 'rel(area.a)[name~"Malá Fatra"][boundary];out geom;',
  'motorways.json': SK + 'way(area.a)[highway~"^(motorway|trunk)$"];out tags geom;',
  'primary.json': SK + 'way(area.a)[highway=primary];out tags geom;',
  'rail.json': SK + 'way(area.a)[railway=rail][usage=main];out tags geom;',
  'peaks.json': SK + 'node(area.a)[natural=peak][name][ele](if:number(t["ele"])>1000);out;',
  // Point data behind the tile yields
  'worship.json': SK + 'nwr(area.a)[amenity=place_of_worship][building!=wayside_shrine];out tags center;',
  'culture.json': SK + 'nwr(area.a)[~"^(tourism|amenity)$"~"^(museum|gallery|theatre|arts_centre)$"];out tags center;',
  'science.json': SK + 'nwr(area.a)[~"^(amenity|office)$"~"^(university|college|research_institute|research)$"];out tags center;',
  'power.json': SK + 'nwr(area.a)[power=plant][name];out tags center;',
  'industry.json': SK + 'way(area.a)[landuse=industrial];out geom;',
  'castles.json': SK + 'nwr(area.a)[historic=castle][name];out tags center;',
  'springs.json': SK + 'nwr(area.a)[~"^(natural|leisure|amenity)$"~"^(hot_spring|water_park|public_bath)$"];out tags center;',
  'vineyards.json': SK + 'way(area.a)[landuse=vineyard];out geom;',
};
for (const [name, q] of Object.entries(jobs)) await cached(name, () => overpass(q));

await cached('wd-municipalities.json', () => sparql(`
SELECT ?m ?code ?skLabel ?enLabel ?coord ?pop ?date ?inception ?sk ?en WHERE {
  { ?m wdt:P31/wdt:P279* wd:Q6784672 } UNION { VALUES ?m { wd:Q788753 wd:Q531445 } } # Bojnice, Dudince: typed only as towns
  ?m wdt:P625 ?coord .
  OPTIONAL { ?m wdt:P782 ?code }
  OPTIONAL { ?m p:P1082 ?ps . ?ps ps:P1082 ?pop ; a wikibase:BestRank . OPTIONAL { ?ps pq:P585 ?date } }
  OPTIONAL { ?m rdfs:label ?skLabel FILTER(lang(?skLabel)="sk") }
  OPTIONAL { ?m rdfs:label ?enLabel FILTER(lang(?enLabel)="en") }
}`));
await cached('wd-castles.json', () => sparql(`
SELECT ?m ?skLabel ?enLabel ?coord ?links WHERE {
  VALUES ?t { wd:Q23413 wd:Q17715832 wd:Q751876 wd:Q57821 wd:Q57831 }
  ?m wdt:P31 ?t ; wdt:P17 wd:Q214 ; wdt:P625 ?coord ; wikibase:sitelinks ?links .
  FILTER(?links > 2)
  OPTIONAL { ?m rdfs:label ?skLabel FILTER(lang(?skLabel)="sk") }
  OPTIONAL { ?m rdfs:label ?enLabel FILTER(lang(?enLabel)="en") }
}`));
// Coordinates and Wikidata ids of curated landmarks, from Slovak Wikipedia.
await cached('wiki-geo.json', async () => {
  const titles = LANDMARKS.filter((l) => l[1].startsWith('w:')).map((l) => l[1].slice(2));
  const out = {};
  for (let i = 0; i < titles.length; i += 40) {
    const q = new URLSearchParams({
      action: 'query', format: 'json', redirects: 1, prop: 'coordinates|pageprops',
      ppprop: 'wikibase_item', colimit: 'max', titles: titles.slice(i, i + 40).join('|'),
    });
    const { query } = JSON.parse(await get('https://sk.wikipedia.org/w/api.php?' + q));
    const from = Object.fromEntries((query.redirects ?? []).map((r) => [r.to, r.from]));
    for (const p of Object.values(query.pages)) {
      const c = p.coordinates?.[0];
      out[from[p.title] ?? p.title] = { q: p.pageprops?.wikibase_item, lat: c?.lat, lon: c?.lon };
    }
  }
  return JSON.stringify(out);
});
await fetchStatistics();
console.log('vectors done');

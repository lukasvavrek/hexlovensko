# Hexlovensko

Slovakia drawn as the hex map of a turn-based strategy game, built from open data. A static website: no server, no keys, no tracking. Slovak by default, with an English switch. Czechia is a second page at `/cz/`, in Czech and English, from the same code.

## Commands

- `npm install`, then `npm run dev`: local site.
- `npm run build`: static site in `dist/`. Paths are relative, so it runs at a domain root or in a subfolder.
- `npm run data`: download the sources again and rebuild `public/map.json`. Downloads are cached in `data/raw/` (about 500 MB, not in git). Delete a file there to refresh it. To rebuild from the cache only, run `node pipeline/3-build.mjs`.
- `npm run data:cz`: the same for Czechia, into `data/raw/cz/` and `public/map-cz.json`. Every pipeline script takes `cz` as its argument.

## Layout

- `pipeline/`: 1 fetches vectors (OSM Overpass, Wikidata, Slovak Wikipedia), 2 fetches rasters (elevation, land cover), 3 turns them into tiles.
- `pipeline/countries.mjs`: what differs per country, such as the map centre, the grid and the population date.
- `pipeline/curated.mjs`, `curated-cz.mjs`: the hand-written part. Landmarks, resources, and the list of rivers to draw. Coordinates are looked up, not typed, unless a row gives them.
- `pipeline/statistics.mjs`: election, unemployment and population change per municipality, joined by the six-digit municipality code. To move to a newer month, change `UNEMPLOYMENT_MONTH`. Bear reports come from a picture, so they are typed into `curated.mjs` with a checksum.
- `pipeline/statistics-cz.mjs`: the Czech counterpart. Unemployment stays at December 2024, the last month published per municipality. There is no Czech bear view.
- `pipeline/elections.mjs`: parliamentary elections before the latest one, since 2006, written to `public/elections.json` and `public/elections-cz.json`. The site loads them only when a visitor opens a tile or picks an earlier year.
- `pipeline/totals.mjs`: exact sums per district and for the country (residents, job seekers, votes, turnout), written to `public/totals.json` and `public/totals-cz.json`. It also gives each municipality its official district, because a tile at a border can lie in another one. The site loads it with the map.
- `pipeline/census.mjs`: the 2021 census per municipality (age, education, homes, houses), as counts, written to `public/census.json` and `public/census-cz.json`. The site loads it with the map. The Czech site answers 404 at random, so let the downloads retry.
- `pipeline/income.mjs`: income per district, stored in the same files. Slovakia shows the average gross wage in 2025 by place of work. Czechia shows the average old-age pension, because it has no wages per district.
- `pipeline/history.mjs`: strongholds of the 9th century, fortresses (Slovakia) or lands (Czechia) in 1582, counties or lands in 1910, 1918 and 1942, written to `public/history.json` and `public/history-cz.json`. Borders come from OpenHistoricalMap (CC0). The site loads them when a visitor opens a tile or the history view.
- `public/map.json`, `public/map-cz.json`: the generated maps. Never edit them by hand.
- `index.html`, `cz/index.html`: one page per country. `data-country`, `data-map` and the other `data-` attributes on `<html>` tell the code which one it is.
- `src/cs.js`: Czech texts, keyed by the Slovak original in the code, and the English texts that differ for Czechia.
- `src/data.js`: decodes the map and holds the hex maths. `terrain.js`: ground mesh and lens shader. `props.js`: rivers, roads, borders, houses, trees, models. `labels.js`: HTML labels. `lenses.js`, `ui.js`, `i18n.js`: interface. `elections.js`: election years and party colours. `history.js`: the periods of the history view, their texts and colours. `card.js`: the image to share. `report.js`: the prefilled GitHub issue. `areas.js`: country, regions, districts, and what the rankings can sort by. `explore.js`: the area and ranking panels. `towns.js`: what a town is known for. `link.js`: the view in the address bar.

## Rules

- Hexes are pointy-top, 4 km across, axial `q, r`, with `r` growing south. One hex is one world unit.
- River paths are lists of hex corners `[0 north | 1 south, q, r]`. The build script and `terrain.js` must name corners the same way.
- The build prints tile population next to the official total. They must be equal.
- Every text a visitor sees exists in Slovak, Czech and English. A missing Czech text is reported in the browser console. When you change a Slovak text, change its key in `src/cs.js` too.
- A change to the shared pipeline must leave `public/map.json` the same, unless that is the goal. Rebuild both countries and compare.
- The build prints municipalities that lost their votes or unemployment figure in the join. Only votes from abroad (`Cudzina`, `999997`) may be missing. The four Czech military areas have no residents, so they have no votes.
- `LATEST` in `src/elections.js` follows the party order the build prints for the latest election. Every party in `public/elections*.json` needs a short name in `pipeline/elections.mjs` and a colour in `src/elections.js`.
- The build stops if Slovak municipalities do not add up to their district total in the 2006, 2010 and 2012 elections. Those three years have no turnout per municipality. A municipality founded after an election has no data for it. Borovce has none for 2016, because the official table leaves it blank.
- The borders of Great Moravia are not known, and the Ottoman frontier was never a firm line. Show places only, never a border. OpenHistoricalMap has an Ottoman shape, but it is tagged as very rough.
- Kopčany and Rajhrad are left out of the 9th century on purpose: the first was a settlement with a church, the second has no proven fortification.
- The 1942 border of Slovakia was compared with a list of 684 municipalities that went to Hungary. 667 agree, the rest lie at the border.
- The 1942 notes name the dictatorship, the occupation and the murdered. Keep that, and check any figure against two sources before changing it.
- OpenHistoricalMap has no Ung (Užská) county after 1876. Its 1860 to 1876 outline fills the tiles no other county covers, and the note on the map says so.
- In 1918 Slovakia keeps the 1910 counties. Only Moson county, south of the Danube, counts as outside Czechoslovakia.
- Never average percentages of municipalities. Take district, region and country figures from `totals.json`. The build prints the national turnout and first party per election: compare them with the official results after a change.
- Two national figures are typed into `pipeline/countries.mjs`, because the tables per municipality are incomplete: listed voters in 2023 (Slovakia, voters abroad) and unemployment (Czechia, about 8,500 job seekers without a municipality). Change the second one together with `UNEMPLOYMENT_MONTH`. Czech districts can be about 0.1 points low for the same reason.
- Wages and pensions are different things. Never put the two countries on one income scale.
- Slovak wages come from statistiky.sk, a copy of table np3110rr, because the office's own database refuses some networks. The national wage is typed into `pipeline/income.mjs`: change it together with the file. Slovak regions have no figure. Bratislava and Košice are plain averages of their districts, and the note on the map says so.
- New houses are counted among all houses in Slovakia and among occupied houses in Czechia, because the sources differ. The notes on the maps say which.
- The build prints national census figures. Compare them with the official ones after a change: 5,449,270 residents in Slovakia, 10,524,167 in Czechia.
- Rankings by share leave out municipalities under 1,000 residents (`MIN_PEOPLE` in `src/areas.js`).
- A tile can hold several municipalities. A view opened by name carries `muni`, and the panel, the card and the link must show that one, not the largest. Its district is `m.district`, not the district of the tile.
- Links in the old form `#q,r` are on shared cards and in GitHub issues. Keep them working.
- A lens that shows a number needs a `scale` with `pos` and its inverse `back`, or the range filter shows wrong limits.
- Yields are a game shorthand. The About box explains the formulas, so change both together.
- No game brand names, art or icons.
- Keep the attribution on the map and in the About box. `map.json` derives from OpenStreetMap, so it is under the ODbL.

## Deploy

`.github/workflows/deploy.yml` builds and publishes to GitHub Pages on every push to `main`. The repo needs Pages turned on with GitHub Actions as the source. If the address changes, update `og:image` in both pages.

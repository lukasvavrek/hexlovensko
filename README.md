# Hexlovensko

Slovakia drawn as the hex map of a turn-based strategy game, built from open data.

**[Open the map](https://lukasvavrek.github.io/hexlovensko/)** · [Czech version](https://lukasvavrek.github.io/hexlovensko/cz/)

[![The High Tatras and Poprad on the hex map](public/og.jpg)](https://lukasvavrek.github.io/hexlovensko/)

The map has 3,530 tiles, each 4 km wide. The mountains, forests, rivers, roads, towns and castles on them come from real data. Click a tile to see what is there.

## What you can explore

- **Terrain and landmarks:** peaks, castles, resources, and what each town is known for.
- **People:** population, age, education, housing, unemployment and income.
- **Elections:** parliamentary results per municipality since 2006.
- **History:** 9th-century strongholds, the year 1582, and the borders of 1910, 1918 and 1942.
- **Rankings and search:** compare municipalities, districts and regions.

The address bar always links to the exact view on screen. The site is in Slovak, Czech and English.

## How it works

A Node.js pipeline downloads the sources, joins them by municipality and writes static JSON files. The browser draws the map from those files with [three.js](https://threejs.org/). There is no server, no API key and no tracking.

The pipeline checks its own output. For example, it prints the population of all tiles next to the official total, and the two must be equal.

## Run it locally

CI builds with Node.js 24.

```sh
npm install
npm run dev
```

The generated data is in the repo, so you don't need to run the pipeline. To rebuild it from the sources (about 500 MB of downloads):

```sh
npm run data      # Slovakia
npm run data:cz   # Czechia
```

## Project notes

[AGENTS.md](AGENTS.md) describes the code layout, the data rules and the known gaps in the sources. It guides both people and coding agents.

## Data and attribution

- © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL). The derived files `public/map.json` and `public/map-cz.json` are also under the ODbL.
- [ESA WorldCover 2021](https://esa-worldcover.org) (CC BY 4.0): © ESA WorldCover project, contains modified Copernicus Sentinel data (2021).
- [Wikidata](https://www.wikidata.org) and [OpenHistoricalMap](https://www.openhistoricalmap.org/) (CC0), Wikipedia, and [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/).
- Official Slovak and Czech statistics. The About box on the site lists every source.

Tile populations are estimates, and yields such as food and gold are a game formula, not official statistics.

This is an independent project, not affiliated with any game brand or publisher.

## License

The code is under the [MIT License](LICENSE). The data files in `public/` are not: they keep the terms of their sources, listed above.

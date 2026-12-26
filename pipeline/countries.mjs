// What differs between the maps. Pick one with the first argument of each script: `node pipeline/3-build.mjs cz`.
export const COUNTRIES = {
  sk: {
    iso: 'SK', raw: '', out: 'public/map.json', elections: 'public/elections.json', totals: 'public/totals.json', census2021: 'public/census.json', history: 'public/history.json', wiki: 'sk', center: [48.7, 19.7],
    bbox: [16.0, 47.1, 23.4, 50.2], // elevation download: west, south, east, north
    grid: { x0: -245, y0: -145, w: 2450, h: 1350 }, // 200 m analysis cells, kilometres from the centre
    cover: { lat: [45, 48], lon: [15, 18, 21] },
    municipality: 'wd:Q6784672', extra: 'wd:Q788753 wd:Q531445', // Bojnice, Dudince: typed only as towns
    peaks: 1000, top: 2655, population: '2025-12-31', census: '2021-01-01', capital: 'Bratislava',
    // The table per municipality has no number of listed voters abroad. This is the official total.
    listed: { 2023: 4388872 }, cities: ['Bratislava', 'Košice'],
  },
  cz: {
    iso: 'CZ', raw: 'cz', out: 'public/map-cz.json', elections: 'public/elections-cz.json', totals: 'public/totals-cz.json', census2021: 'public/census-cz.json', history: 'public/history-cz.json', wiki: 'cs', center: [49.8, 15.5],
    bbox: [11.5, 48.1, 19.5, 51.5],
    grid: { x0: -280, y0: -175, w: 2800, h: 1750 },
    cover: { lat: [48, 51], lon: [9, 12, 15, 18] },
    municipality: 'wd:Q5153359', extra: 'wd:Q1085', // Prague
    // The OSM point of Sněžka lies just across the border, so the country query misses it.
    summits: [{ lon: 15.7396, lat: 50.736, tags: { name: 'Sněžka', ele: '1603' } }],
    spots: { Q1263301: [14.5403, 50.5404] }, // Dubá has no coordinates in Wikidata
    peaks: 700, top: 1604, population: '2025-01-01', census: '2021-03-26', capital: 'Praha',
    // The table per municipality leaves out about 8,500 job seekers, so its sum gives 3.98 %. This is the official figure.
    unemploymentRate: 4.1, cities: ['Praha'],
  },
};
export const COUNTRY_ID = process.argv[2] ?? 'sk';
export const COUNTRY = COUNTRIES[COUNTRY_ID];
if (!COUNTRY) throw new Error('unknown country ' + COUNTRY_ID);

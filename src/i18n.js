import { CS, EN } from './cs.js';

/** The page says which country it shows: <html data-country="cz">. */
export const COUNTRY = document.documentElement.dataset.country;
export const NATIVE = COUNTRY === 'cz' ? 'cs' : 'sk';
export const LANGS = [NATIVE, 'en'];
const saved = localStorage.getItem('lang');
let lang = (saved ? saved === 'en' : !/^(sk|cs)/.test(navigator.language)) ? 'en' : NATIVE;
export const getLang = () => lang;
export function setLang(next) { lang = next; localStorage.setItem('lang', next); document.documentElement.lang = next; }

const T = {
  title: ['Hexlovensko: Slovensko ako mapa strategickej hry', 'Hexlovensko: Slovakia as a strategy game map'],
  loading: ['Odkrývam mapu…', 'Revealing the map…'],
  failed: ['Mapu sa nepodarilo načítať.', 'The map could not be loaded.'],
  noWebgl: ['Mapa potrebuje WebGL 2. Skúste iný prehliadač alebo zapnite hardvérovú akceleráciu.', 'The map needs WebGL 2. Try another browser or turn on hardware acceleration.'],
  people: ['obyvateľov', 'people'], tilesCount: ['polí', 'tiles'], towns: ['miest', 'towns'], villages: ['obcí', 'municipalities'],
  search: ['Hľadať obec, hrad, vrch…', 'Find a town, castle, peak…'], nothing: ['Nič sa nenašlo', 'Nothing found'],
  help: ['O mape', 'About'], close: ['Zavrieť', 'Close'], grid: ['Mriežka', 'Grid'], home: ['Celé Slovensko', 'Whole of Slovakia'],
  zoomIn: ['Priblížiť', 'Zoom in'], zoomOut: ['Oddialiť', 'Zoom out'], lenses: ['Šošovky', 'Lenses'], minimap: ['Minimapa', 'Minimap'], language: ['Switch to English', 'Prepnúť do slovenčiny'],
  capital: ['Hlavné mesto', 'Capital'], town: ['Mesto', 'Town'], village: ['Obec', 'Village'], wild: ['Územie obce', 'Land of'],
  district: ['Okres', 'District'], rank: ['. miesto na Slovensku', ' in Slovakia'],
  inTile: ['Ľudí na poli (odhad)', 'People on this tile (estimate)'], seats: ['Obce na poli', 'Municipalities here'],
  elevation: ['Nadmorská výška', 'Elevation'], average: ['priemer', 'average'], top: ['najvyššie', 'highest'], peak: ['Vrch', 'Peak'], rivers: ['Rieky', 'Rivers'], park: ['Chránené územie', 'Protected area'],
  cover: ['Pokryv krajiny', 'Land cover'], forest: ['les', 'forest'], crop: ['polia', 'cropland'], grass: ['lúky', 'grassland'], built: ['zástavba', 'built-up'], water: ['voda', 'water'],
  found: ['Zistené na poli', 'Counted on this tile'], churches: ['kostoly a modlitebne', 'places of worship'], culture: ['pamiatky, múzeá, divadlá', 'sights, museums, theatres'], science: ['vysoké školy a výskum', 'universities and research'], industry: ['priemysel', 'industry'], vines: ['vinice', 'vineyards'],
  yields: ['Výnosy', 'Yields'], wiki: ['Wikipédia', 'Wikipedia'], fly: ['Zobraziť na mape', 'Show on the map'],
  resource: ['Surovina', 'Resource'], landmark: ['Pamiatka', 'Landmark'], legendLow: ['menej', 'less'], legendHigh: ['viac', 'more'], noPark: ['mimo národného parku', 'outside national parks'],
  inNumbers: ['Obec v číslach', 'The municipality in numbers'], change: ['Zmena počtu obyvateľov od 2021', 'Population change since 2021'], pdu: ['Nezamestnanosť', 'Unemployment'], turnout: ['Účasť', 'Turnout'],
  years: ['roka', 'years'], incomeHere: ['Priemerná mzda v okrese', 'Average wage in the district'], census: ['Ľudia a bývanie, sčítanie 2021', 'People and housing, 2021 census'],
  bears: ['Hlásenia medveďa v okrese', 'Bear reports in the district'], election: ['Parlamentné voľby', 'Parliamentary election'], electionYear: ['Rok volieb', 'Election year'], historyFailed: ['Staršie voľby sa nepodarilo načítať. Skúste to znova.', 'Earlier elections could not be loaded. Try again.'], noData: ['bez údajov', 'no data'], tie: ['rovnosť hlasov', 'tie'], otherParty: ['iná strana', 'another party'],
  time: ['Obdobie', 'Period'], timeFailed: ['Historické hranice sa nepodarilo načítať. Skúste to znova.', 'Historical borders could not be loaded. Try again.'], past: ['Kam patrilo toto pole', 'Where this tile belonged'],
  other: ['Česko', 'Czechia'], country: ['Slovensko', 'Slovakia'], region: ['Kraj', 'Region'], regions: ['Kraje', 'Regions'], districts: ['Okresy', 'Districts'], munis: ['Obce', 'Municipalities'], villageOne: ['obec', 'municipality'], villagesFew: ['obce', 'municipalities'],
  overview: ['Prehľad krajiny', 'Country overview'], ranks: ['Rebríčky', 'Rankings'], more: ['Viac', 'More'], onMap: ['Na mape', 'On the map'], 'layer-road': ['Cesty', 'Roads'], 'layer-rail': ['Železnice', 'Railways'], 'layer-landmark': ['Pamiatky', 'Landmarks'], 'layer-resource': ['Suroviny', 'Resources'],
  inFigures: ['V číslach', 'In figures'], compared: ['V porovnaní', 'Compared'], yieldsHere: ['Výnosy spolu', 'Total yields'], perTile: ['na pole', 'per tile'], placeNote: ['Poradie výnosov je podľa priemeru na pole. Kliknutím otvoríte rebríček.', 'Yields are ranked by the average per tile. Click to open the ranking.'],
  biggest: ['Najväčšie obce', 'Largest municipalities'], sights: ['Pamiatky a zaujímavosti', 'Sights'], fromHigh: ['Od najvyššieho', 'Highest first'], fromLow: ['Od najnižšieho', 'Lowest first'],
  yieldNote: ['Priemer na jedno pole. Výnosy sú herná skratka, nie štatistika.', 'Average per tile. Yields are a game shorthand, not statistics.'], smallNote: ['Len obce s počtom obyvateľov od ', 'Only municipalities with a population of at least '],
  greyNote: ['Sivé číslo je výsledok za celú krajinu.', 'The grey figure is the result for the whole country.'], showMore: ['Zobraziť ďalšie', 'Show more'], allParties: ['Všetky strany', 'All parties'],
  dragBar: ['Potiahnite okraje stupnice a zobrazte len časť.', 'Drag the ends of the scale to show only a part.'], showFrom: ['Zobraziť od', 'Show from'], showTo: ['Zobraziť do', 'Show up to'], from: ['od', 'from'], to: ['do', 'to'], shownTiles: ['polia', 'tiles'], reset: ['Zrušiť', 'Reset'],
  growing: ['počet obyvateľov rastie', 'growing population'], shrinking: ['počet obyvateľov klesá', 'shrinking population'], copyView: ['Kopírovať odkaz na tento pohľad', 'Copy a link to this view'],
  report: ['Nahlásiť chybu', 'Report a mistake'], share: ['Vytvoriť kartu', 'Make a card'], shareTitle: ['Karta na zdieľanie', 'Card to share'],
  download: ['Stiahnuť obrázok', 'Download image'], send: ['Zdieľať', 'Share'], copy: ['Kopírovať odkaz', 'Copy link'], copied: ['Odkaz skopírovaný', 'Link copied'], copyFailed: ['Kopírovanie zlyhalo', 'Copying failed'],
  cardCredit: ['Dáta: © prispievatelia OpenStreetMap, Wikidata, ESA WorldCover. Výnosy sú herný vzorec.', 'Data: © OpenStreetMap contributors, Wikidata, ESA WorldCover. Yields are a game formula.'],
  pick: ['Kliknite na ľubovoľné pole. Každé má 4 km na šírku a skutočné údaje.', 'Click any tile. Each one is 4 km wide and holds real data.'],
};
/** Text for the current language from a [Slovak, English] pair. The Czech map swaps in its own wording. */
export const pick = ([sk, en]) => {
  if (COUNTRY !== 'cz') return lang === 'en' ? en : sk;
  if (lang === 'en') return EN[en] ?? en;
  if (!(sk in CS)) console.error('missing Czech text: ' + sk);
  return CS[sk] ?? sk;
};
export const t = (k) => { const v = T[k]; if (!v) throw new Error('missing text ' + k); return pick(v); };
export const num = (n, digits = 0, least = 0) => n.toLocaleString(pick(['sk-SK', 'en-GB']), { maximumFractionDigits: digits, minimumFractionDigits: least });

export const YIELDS = [
  { id: 'food', name: ['Potrava', 'Food'], color: '#8fbf4d' },
  { id: 'production', name: ['Výroba', 'Production'], color: '#d98b3f' },
  { id: 'gold', name: ['Zlato', 'Gold'], color: '#e8c33f' },
  { id: 'science', name: ['Veda', 'Science'], color: '#5fb1dd' },
  { id: 'culture', name: ['Kultúra', 'Culture'], color: '#c77fd0' },
  { id: 'faith', name: ['Viera', 'Faith'], color: '#e9e4d6' },
];
export const RESOURCE_NAMES = {
  gold: ['Zlato', 'Gold'], silver: ['Striebro', 'Silver'], copper: ['Meď', 'Copper'], iron: ['Železo', 'Iron'], salt: ['Soľ', 'Salt'], opal: ['Drahý opál', 'Precious opal'],
  magnesite: ['Magnezit', 'Magnesite'], talc: ['Mastenec', 'Talc'], coal: ['Uhlie', 'Coal'], oil: ['Ropa', 'Oil'], gas: ['Zemný plyn', 'Natural gas'], uranium: ['Urán', 'Uranium'],
  antimony: ['Antimón', 'Antimony'], zeolite: ['Zeolit', 'Zeolite'], thermal: ['Termálna voda', 'Thermal water'], horses: ['Kone', 'Horses'], sheep: ['Ovce a syr', 'Sheep and cheese'],
  mineral: ['Minerálna voda', 'Mineral water'], sugar: ['Cukor', 'Sugar'], wine: ['Víno', 'Wine'],
  hops: ['Chmeľ', 'Hops'], beer: ['Pivo', 'Beer'], glass: ['Sklo', 'Glass'], carp: ['Kapre', 'Carp'], garnet: ['Granát', 'Garnet'], lithium: ['Lítium', 'Lithium'],
};
export const LANDMARK_NAMES = {
  unesco: ['Svetové dedičstvo UNESCO', 'UNESCO World Heritage'], church: ['Kostol', 'Church'], castle: ['Hrad alebo zámok', 'Castle'], nature: ['Prírodný div', 'Natural wonder'],
  culture: ['Kultúra a história', 'Culture and history'], power: ['Elektráreň', 'Power plant'], factory: ['Priemysel', 'Industry'], airport: ['Letisko', 'Airport'],
};
const REGION_EN = { SK010: 'Bratislava Region', SK021: 'Trnava Region', SK022: 'Trenčín Region', SK023: 'Nitra Region', SK031: 'Žilina Region', SK032: 'Banská Bystrica Region', SK041: 'Prešov Region', SK042: 'Košice Region',
  CZ010: 'Prague', CZ020: 'Central Bohemian Region', CZ031: 'South Bohemian Region', CZ032: 'Plzeň Region', CZ041: 'Karlovy Vary Region', CZ042: 'Ústí nad Labem Region', CZ051: 'Liberec Region', CZ052: 'Hradec Králové Region', CZ053: 'Pardubice Region', CZ063: 'Vysočina Region', CZ064: 'South Moravian Region', CZ071: 'Olomouc Region', CZ072: 'Zlín Region', CZ080: 'Moravian-Silesian Region' };
export const regionName = (r) => (lang !== 'en' ? r.sk : REGION_EN[r.code]);
const PARK_EN = { 'Nízke Tatry': 'Low Tatras', 'Slovenský kras': 'Slovak Karst', Poloniny: 'Poloniny', 'Slovenský raj': 'Slovak Paradise', 'Veľká Fatra': 'Veľká Fatra', 'Muránska planina': 'Muránska planina', 'Malá Fatra': 'Malá Fatra', 'České Švýcarsko': 'Bohemian Switzerland', Šumava: 'Šumava', Podyjí: 'Podyjí' };
export const parkName = (sk) => {
  if (lang !== 'en') return sk;
  if (sk.startsWith('Krkonoš')) return 'Krkonoše National Park';
  if (sk.startsWith('Pienin')) return 'Pieniny National Park';
  if (sk.startsWith('Tatran')) return 'Tatra National Park';
  return PARK_EN[sk.replace(/Národn[ýí] park /, '')] + ' National Park';
};
export function terrainName(tile) {
  if (tile.base === 4) return pick(['Jazero alebo nádrž', 'Lake or reservoir']);
  const land = tile.shape === 2 ? ['Pohorie', 'Mountains'] : tile.base === 3 ? ['Skaly a sneh', 'Rock and snow'] : tile.base === 2 ? ['Hole', 'Alpine meadows']
    : tile.base === 1 ? (tile.shape ? ['Zvlnené polia', 'Rolling farmland'] : ['Úrodná rovina', 'Fertile plains']) : tile.shape ? ['Kopce', 'Hills'] : ['Trávnatá rovina', 'Grassland'];
  const wood = tile.cover === 2 ? ['hustý les', 'dense forest'] : tile.cover === 1 ? ['riedky les', 'light woods'] : null;
  return pick(land) + (wood ? ', ' + pick(wood) : '');
}

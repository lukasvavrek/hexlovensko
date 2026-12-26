// Small icon set, drawn on a 24 x 24 grid.
const svg = (body) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + body + '</svg>';
const s = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const ingot = (a, b) => '<path fill="' + a + '" d="M3 18l3-7h12l3 7z"/><path fill="' + b + '" d="M6 11l2-4h8l2 4z"/>';
const crystal = (a, b) => '<path fill="' + a + '" d="M12 2l6 7-6 13L6 9z"/><path fill="' + b + '" d="M12 2l6 7h-6zM6 9h6v13z"/>';
const rock = (a, b) => '<path fill="' + a + '" d="M3 18l3-9 7-4 7 6 1 7-5 2H7z"/><path fill="' + b + '" d="M6 9l7-4 1 7-6 2z"/>';
const drop = (a) => '<path fill="' + a + '" d="M12 2c4 6 7 9 7 13a7 7 0 01-14 0c0-4 3-7 7-13z"/><path fill="#fff" opacity=".45" d="M8 14c0 3 1.500 5 4 5-3-1-3-3-4-5z"/>';

export const RESOURCE_ICONS = {
  gold: svg(ingot('#e0ac2b', '#f7da78')), silver: svg(ingot('#a9b3ba', '#e4eaee')), copper: svg(ingot('#b8683a', '#e3a077')), iron: svg(ingot('#5f676d', '#949da3')),
  salt: svg('<path fill="#fff" d="M4 9l8-4 8 4v7l-8 4-8-4z"/><path fill="#cfd8dc" d="M12 13l8-4v7l-8 4z"/>'),
  opal: svg('<ellipse cx="12" cy="12" rx="9" ry="7" fill="#7fd0c7"/><path fill="#e78fb3" d="M6 9c4-3 8-2 9 1-3 2-7 2-9-1z"/><path fill="#f4d469" d="M10 15c3-2 6-2 8 0-2 2-6 3-8 0z"/>'),
  magnesite: svg(rock('#c9bfae', '#eee7da')), talc: svg(rock('#9fc3ae', '#d3e8da')), coal: svg(rock('#26282b', '#4e5358')), antimony: svg(crystal('#77858f', '#b3c0c9')), zeolite: svg(rock('#8bb08c', '#bcd6b8')),
  oil: svg(drop('#23201e')), gas: svg('<path fill="#4c9be0" d="M12 2c1 5 6 7 6 13a6 6 0 01-12 0c0-3 2-4 3-7 1 1 2 2 2 4 1-3 1-6 1-10z"/><path fill="#cfe8fb" d="M12 12c1 2 2 3 2 5a2 2 0 01-4 0c0-2 1-3 2-5z"/>'),
  uranium: svg('<circle cx="12" cy="12" r="10" fill="#f0d53c"/><path fill="#222" d="M12 10.500L8.500 4.500a9 9 0 017 0zM13.300 12.700h7a9 9 0 01-3.500 6zM10.700 12.700l-3.500 6a9 9 0 01-3.500-6z"/><circle cx="12" cy="12" r="1.600" fill="#222"/>'),
  thermal: svg('<path fill="#4aa8cf" d="M3 14h18a9 6 0 01-18 0z"/><path ' + s + ' stroke="#4aa8cf" d="M8 11c-2-3 2-4 0-7M12 11c-2-3 2-4 0-7M16 11c-2-3 2-4 0-7"/>'),
  mineral: svg('<path fill="#3f9fc4" d="M10 2h4v5l3 4v9a2 2 0 01-2 2H9a2 2 0 01-2-2v-9l3-4z"/><path fill="#fff" d="M7 13h10v5H7z"/>'),
  horses: svg('<path fill="none" stroke="#8a5a34" stroke-width="4" stroke-linecap="round" d="M7 20C2 12 5 4 12 4s10 8 5 16"/><path fill="#f3e6cf" d="M6 11h1.500v2H6zM16.500 11H18v2h-1.500zM11.200 3.500h1.500v2h-1.500z"/>'),
  sheep: svg('<path fill="#fbf8ef" stroke="#b9ae97" d="M6 16a3.500 3.500 0 01-1-6.500A4 4 0 0111 6a4 4 0 017 2.500A3.800 3.800 0 0118 16z"/><path fill="#3b322b" d="M8 16h2v4H8zM14 16h2v4h-2zM18 9c3-1 4 1 4 3s-3 3-5 1z"/>'),
  sugar: svg('<path fill="#f4eee2" stroke="#b9ae97" d="M12 9c5 0 7 3 6 6s-4 5-6 8c-2-3-5-5-6-8s1-6 6-6z"/><path fill="#5d9141" d="M12 9C7 8 6 4 7 1c4 1 5 4 5 8zM12 9c0-4 2-7 5-7 1 3-1 6-5 7z"/>'),
  hops: svg('<path fill="#5d9141" d="M12 1c2 1 3 3 2 5h-4c-1-2 0-4 2-5z"/><path fill="#8fb84a" d="M12 5c5 1 7 5 6 9-1 4-4 6-6 9-2-3-5-5-6-9-1-4 1-8 6-9z"/><path fill="none" stroke="#5d8a2c" stroke-width="1.300" d="M7 10c2 2 4 2 5 0 1 2 3 2 5 0M7 14c2 2 4 2 5 0 1 2 3 2 5 0M9 18c1 1 2 1 3 0 1 1 2 1 3 0"/>'),
  beer: svg('<path fill="none" stroke="#c9b48a" stroke-width="2.500" d="M16 10h3a2 2 0 012 2v4a2 2 0 01-2 2h-3"/><path fill="#e3a52c" d="M5 8h11v14H5z"/><path fill="#fffaf0" stroke="#c9b48a" d="M4 9a3 3 0 012-5 4 4 0 017-1 3 3 0 014 6z"/>'),
  glass: svg('<path fill="#79c1cf" d="M6 2h12c0 6-1 10-5 11v6h4v3H7v-3h4v-6C7 12 6 8 6 2z"/><path fill="#c8edf2" d="M8 4h3c0 4 0 6 1 7-3-1-4-4-4-7z"/>'),
  carp: svg('<path fill="#8a7a3c" d="M2 12c3-5 10-7 15-2l5-4v12l-5-4c-5 5-12 3-15-2z"/><path fill="#c9b661" d="M4 13c4 3 9 3 12 0-3 1-8 1-12 0z"/><circle cx="6.500" cy="11" r="1.200" fill="#2b1f17"/>'),
  garnet: svg('<path fill="#8e1b34" d="M7 4h10l5 6-10 11L2 10z"/><path fill="#d0506a" d="M7 4h10l-2 6H9z"/><path fill="#b0304c" d="M9 10h6l-3 11z"/>'),
  lithium: svg(crystal('#a78bb8', '#dccbe6')),
  wine: svg('<path fill="#5d9141" d="M12 6c1-3 4-4 7-3-1 3-4 4-7 3z"/><g fill="#7b2b5e"><circle cx="8" cy="9" r="2.700"/><circle cx="13" cy="9" r="2.700"/><circle cx="17.500" cy="10" r="2.500"/><circle cx="10.500" cy="13.500" r="2.700"/><circle cx="15.500" cy="14" r="2.600"/><circle cx="13" cy="18.500" r="2.700"/></g>'),
};
export const LANDMARK_ICONS = {
  unesco: svg('<path fill="currentColor" d="M12 2l3 6.500 7 .8-5.200 4.800L18.200 21 12 17.500 5.800 21l1.400-6.900L2 9.300l7-.8z"/>'),
  church: svg('<path fill="currentColor" d="M11 1h2v2h2v2h-2v3l5 4v10h-4v-5h-4v5H6V12l5-4V5H9V3h2z"/>'),
  castle: svg('<path fill="currentColor" d="M3 4h3v2h2V4h3v2h2V4h3v2h2V4h3v6l-2 2v10h-5v-5a2 2 0 00-4 0v5H5V12l-2-2z"/>'),
  nature: svg('<path fill="currentColor" d="M1 20L9 5l4 7 2.500-4L23 20z"/>'),
  culture: svg('<path fill="currentColor" d="M12 2l10 6v2H2V8zM4 12h3v6H4zM10.500 12h3v6h-3zM17 12h3v6h-3zM2 19h20v3H2z"/>'),
  power: svg('<path fill="currentColor" d="M14 1L4 14h6l-1 9 11-14h-7z"/>'),
  factory: svg('<path fill="currentColor" d="M2 22V11l6 4v-4l6 4V3h4l1 12h3v7z"/>'),
  airport: svg('<path fill="currentColor" d="M11 2c1.500 0 2 1 2 3v4l8 5v2l-8-2.500V18l2.500 2v1.500L11 20l-4.500 1.500V20L9 18v-4.500L1 16v-2l8-5V5c0-2 .5-3 2-3z"/>'),
};
export const YIELD_ICONS = {
  food: svg('<path fill="currentColor" d="M11 22V9c-4 0-6-3-6-6 3 0 5 1 7 4 2-3 4-4 7-4 0 3-2 6-6 6v3c1-2 3-3 5-3 0 4-2 5-5 6v7z"/>'),
  production: svg('<path fill="currentColor" d="M14 2l3 1-1 4 4-1 1 3-4 4-3-1L6 21l-3-3 9-8-1-3z"/>'),
  gold: svg('<circle cx="12" cy="12" r="9" fill="currentColor"/><circle cx="12" cy="12" r="5.500" fill="none" stroke="#5a430c" stroke-width="1.500"/>'),
  science: svg('<path fill="currentColor" d="M9 2h6v2h-1v5l6 10a2 2 0 01-2 3H6a2 2 0 01-2-3l6-10V4H9z"/>'),
  culture: svg('<path fill="currentColor" d="M8 3l12-2v14a3.500 3 0 11-2-2.700V6l-8 1.500V18a3.500 3 0 11-2-2.700z"/>'),
  faith: svg('<path fill="currentColor" d="M10.500 1h3v5H19v3h-5.500v14h-3V9H5V6h5.500z"/>'),
};
const line = (d) => svg('<path ' + s + ' d="' + d + '"/>');
export const UI = {
  search: line('M10.500 17a6.500 6.500 0 100-13 6.500 6.500 0 000 13zM15.500 15.500L21 21'), close: line('M5 5l14 14M19 5L5 19'), plus: line('M12 5v14M5 12h14'), minus: line('M5 12h14'),
  grid: line('M12 2l8.500 5v10L12 22l-8.500-5V7zM12 12v10M12 12l8.500-5M12 12L3.500 7'), home: line('M3 11l9-8 9 8M6 9v11h12V9'), help: line('M9 9a3 3 0 115 2c-1.500 1-2 1.500-2 3M12 18v.1'),
  terrain: LANDMARK_ICONS.nature, regions: line('M12 21V3h8l-2 4 2 4h-8'), districts: line('M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15'),
  population: svg('<path fill="currentColor" d="M8 11a3.500 3.500 0 100-7 3.500 3.500 0 000 7zM16.500 11a3 3 0 100-6 3 3 0 000 6zM1 20c0-5 3-7 7-7s7 2 7 7zM16.500 20c0-3-.8-5-2-6.500 4-1.500 8.500.5 8.500 6.500z"/>'),
  elevation: line('M3 20L10 6l4 7 2-3 5 10zM7.500 11h5'), forest: svg('<path fill="currentColor" d="M12 1l6 8h-3l5 7h-6.500v6h-3v-6H4l5-7H6z"/>'),
  bears: svg('<path fill="currentColor" d="M12 11c4 0 7 3.500 7 6.500 0 2.500-2 3.500-3.500 3.500-1.500 0-2-1-3.500-1s-2 1-3.500 1C7 21 5 20 5 17.500 5 14.500 8 11 12 11z"/><ellipse cx="4" cy="11" rx="2" ry="2.700" fill="currentColor"/><ellipse cx="9" cy="6" rx="2.200" ry="3" fill="currentColor"/><ellipse cx="15" cy="6" rx="2.200" ry="3" fill="currentColor"/><ellipse cx="20" cy="11" rx="2" ry="2.700" fill="currentColor"/>'),
  change: line('M3 17l6-6 4 4 8-9M15 6h6v6'), jobs: line('M3 8h18v12H3zM8 8V4h8v4M3 13h18'), vote: line('M4 12v9h16v-9M2 12h20M8 12V3h8v9M10.500 7l1.500 1.500 2-2.500'),
  ranks: line('M4 21v-8h5v8M9 21V4h6v17M15 21v-6h5v6M2 21h20'), link: line('M10 14a4 4 0 006 0l4-4a4 4 0 00-6-6l-1 1M14 10a4 4 0 00-6 0l-4 4a4 4 0 006 6l1-1'), more: line('M12 3l9 5-9 5-9-5zM3 12.500l9 5 9-5M3 17l9 5 9-5'), back: line('M15 5l-7 7 7 7'),
  income: line('M12 4.500c4.500 0 8 1.500 8 3.500s-3.500 3.500-8 3.500S4 10 4 8s3.500-3.500 8-3.500M4 8v8c0 2 3.500 3.500 8 3.500s8-1.500 8-3.500V8M4 12c0 2 3.500 3.500 8 3.500s8-1.500 8-3.500'),
  age: line('M12 21V10M12 10c0-4 3-6 8-6 0 5-3 7-8 7M12 14c0-3-3-5-8-5 0 4 3 6 8 6'), degrees: line('M2 9l10-5 10 5-10 5zM6 11v6c3 3 9 3 12 0v-6M22 9v7'),
  empty: line('M3 11l9-8 9 8M6 9v11h12V9M10 13l4 4M14 13l-4 4'), fresh: line('M3 13l7-6 7 6M5 11.500V21h10v-9.500M19 3v6M16 6h6'),
  history: line('M12 3a9 9 0 110 18 9 9 0 010-18zM12 7v5l3.500 2'),
  crop: YIELD_ICONS.food, parks: line('M12 21c-6-3-8-7-8-14l8-4 8 4c0 7-2 11-8 14zM12 21V9M12 14l3-3M12 12L9.500 9.500'),
};

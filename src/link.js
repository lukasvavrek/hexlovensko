// The address bar holds the whole view. Links from before this format look like #12,-3 and still work.

/** { tile: 'q,r', muni, area, rank, of (party of the ranking), lens, period (history), year (election), party (on the map), only: 'lo-hi', at: [x, z, distance, turn, tilt] } to a hash. */
export function writeLink(s) {
  const at = s.at?.map((v, i) => +v.toFixed(i < 3 ? 1 : 2));
  if (at && !at[3] && !at[4]) at.length = 3;
  return ['tile', 'muni', 'area', 'rank', 'of', 'lens', 'period', 'year', 'party', 'only'].filter((k) => s[k] !== undefined && s[k] !== null).map((k) => k + '=' + encodeURIComponent(s[k]).replaceAll('%2C', ',')).concat(at ? 'at=' + at.join(',') : []).join('&');
}
export function readLink(hash) {
  const text = hash.replace(/^#/, '');
  if (/^-?\d+,-?\d+$/.test(text)) return { tile: text };
  let s;
  try { s = Object.fromEntries(new URLSearchParams(text)); } catch { return {}; }
  const at = s.at?.split(',').map(Number);
  if (at?.length >= 3 && at.every(Number.isFinite)) s.at = [...at, 0, 0].slice(0, 5); else delete s.at;
  return s;
}

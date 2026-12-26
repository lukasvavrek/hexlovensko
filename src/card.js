import { REGION_COLORS } from './props.js';
import { UI, YIELD_ICONS } from './icons.js';
import { YIELDS, getLang, num, pick, regionName, t, terrainName } from './i18n.js';
import { tileUrl } from './report.js';

const W = 1080, H = 1080, VIEW = 640;
const WOOD = '#2b1f17', WOOD_2 = '#3a2a1f', CHALK = '#f6efe0', DIM = '#c9b79c', GOLD = '#d9b45b';

const icon = (svg, color) => new Promise((resolve, reject) => {
  const el = new DOMParser().parseFromString(svg, 'text/html').querySelector('svg');
  el.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  el.setAttribute('width', 64);
  el.setAttribute('height', 64);
  el.style.color = color;
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error('icon did not load'));
  img.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(el));
});

/** Largest font size that keeps the text inside the width. */
function fit(c, text, size, width, font) {
  do c.font = '700 ' + size + 'px ' + font; while (c.measureText(text).width > width && --size > 20);
}

async function drawCard(map, x, m, view) {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
  canvas.width = W;
  canvas.height = H;
  const icons = await Promise.all(YIELDS.map((y) => icon(YIELD_ICONS[y.id], y.color)));
  c.fillStyle = WOOD;
  c.fillRect(0, 0, W, H);
  c.drawImage(view, 0, 0, W, VIEW);
  c.fillStyle = GOLD;
  c.fillRect(0, VIEW, W, 6);
  c.fillStyle = REGION_COLORS[map.districts[m.district].region];
  c.fillRect(56, VIEW + 44, 10, 142);

  const seat = x.seats.length > 0, sk = getLang() !== 'en', district = map.districts[m.district].sk;
  const name = seat ? m.name : t('wild') + ' ' + m.name;
  c.fillStyle = CHALK;
  fit(c, name, 76, W - 146, 'Alegreya');
  c.fillText(name, 90, VIEW + 98);
  c.font = '700 34px "Alegreya Sans"';
  const line = seat ? num(m.pop) + ' ' + t('people') + ' · ' + (sk ? '' : 'no. ') + num(m.rank) + t('rank') : terrainName(x);
  c.fillText(line, 90, VIEW + 146);
  c.fillStyle = DIM;
  c.font = '400 30px "Alegreya Sans"';
  c.fillText((sk ? 'okres ' + district : district + ' district') + ', ' + regionName(map.regions[map.districts[m.district].region]), 90, VIEW + 184);

  const gap = 12, bw = (W - 112 - gap * 5) / 6, top = VIEW + 218;
  c.textAlign = 'center';
  YIELDS.forEach((y, i) => {
    const left = 56 + i * (bw + gap), mid = left + bw / 2;
    c.globalAlpha = 1;
    c.fillStyle = WOOD_2;
    c.beginPath();
    c.roundRect(left, top, bw, 122, 8);
    c.fill();
    c.globalAlpha = x.yields[i] ? 1 : 0.45;
    c.drawImage(icons[i], mid - 48, top + 18, 44, 44);
    c.fillStyle = CHALK;
    c.font = '700 44px "Alegreya Sans"';
    c.fillText(x.yields[i], mid + 24, top + 55);
    c.fillStyle = DIM;
    c.font = '400 26px "Alegreya Sans"';
    c.fillText(pick(y.name), mid, top + 100);
  });
  c.globalAlpha = 1;
  c.textAlign = 'left';
  c.fillStyle = GOLD;
  c.font = '700 28px "Alegreya Sans"';
  c.fillText((location.host + location.pathname).replace(/\/$/, ''), 56, H - 52);
  c.fillStyle = DIM;
  c.font = '400 20px "Alegreya Sans"';
  c.fillText(t('cardCredit'), 56, H - 22);
  return canvas;
}

/** Opens the share dialog. `capture` renders the tile and returns a canvas. */
export async function openCard(map, x, m, capture) {
  const box = document.querySelector('#card-box');
  const canvas = await drawCard(map, x, m, capture(x, W, VIEW));
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
  const file = new File([blob], 'hexlovensko-' + map.plain(m.name).replace(/[^a-z0-9]+/g, '-') + '.png', { type: 'image/png' });
  const url = URL.createObjectURL(blob), link = tileUrl(x, m, map);
  const canSend = !!navigator.canShare?.({ files: [file] });
  box.innerHTML = '<button type="button" class="x" aria-label="' + t('close') + '">' + UI.close + '</button><h1>' + t('shareTitle') + '</h1><img alt="" src="' + url + '" width="' + W + '" height="' + H + '"><div class="acts">'
    + (canSend ? '<button type="button" class="send">' + t('send') + '</button>' : '') + '<button type="button" class="save">' + t('download') + '</button><button type="button" class="copy">' + t('copy') + '</button></div>';
  box.querySelector('img').alt = m.name;
  const save = box.querySelector('.save'), copy = box.querySelector('.copy');
  // A link inside the open dialog did not start the download in Chrome, one in the body does.
  save.onclick = () => {
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.append(a);
    a.click();
    a.remove();
  };
  copy.onclick = () => navigator.clipboard.writeText(link).then(() => (copy.textContent = t('copied')), () => (copy.textContent = t('copyFailed')));
  if (canSend) box.querySelector('.send').onclick = () => navigator.share({ files: [file], title: m.name, text: link }).catch((e) => { if (e.name !== 'AbortError') console.error(e); });
  box.querySelector('.x').onclick = () => box.close();
  box.onclick = (e) => e.target === box && box.close();
  box.onclose = () => { URL.revokeObjectURL(url); box.textContent = ''; };
  box.showModal();
}

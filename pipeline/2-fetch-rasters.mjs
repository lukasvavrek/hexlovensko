// Raster sources: AWS Terrain Tiles (elevation) and ESA WorldCover 2021 (land cover).
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { fromUrl } from 'geotiff';
import { COUNTRY } from './countries.mjs';
import { cached, get, rawPath } from './lib.mjs';

const BBOX = COUNTRY.bbox;

// Elevation: one Int16 mosaic in web mercator at zoom 10, about 100 m per pixel.
const Z = 10;
const n = 2 ** Z;
const tx = (lon) => Math.floor(((lon + 180) / 360) * n);
const ty = (lat) => {
  const r = (lat * Math.PI) / 180;
  return Math.floor(((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * n);
};
await cached('dem.bin', async () => {
  const x0 = tx(BBOX[0]), x1 = tx(BBOX[2]), y0 = ty(BBOX[3]), y1 = ty(BBOX[1]);
  const w = (x1 - x0 + 1) * 256, h = (y1 - y0 + 1) * 256;
  const out = new Int16Array(w * h);
  const todo = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) todo.push([x, y]);
  await Promise.all(Array.from({ length: 12 }, async () => {
    for (let t; (t = todo.pop()); ) {
      const [x, y] = t;
      const png = PNG.sync.read(await get(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`));
      for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
        const p = (j * 256 + i) * 4;
        out[((y - y0) * 256 + j) * w + (x - x0) * 256 + i] =
          Math.round(png.data[p] * 256 + png.data[p + 1] + png.data[p + 2] / 256 - 32768);
      }
    }
  }));
  fs.writeFileSync(rawPath('dem.json'), JSON.stringify({ z: Z, x0, y0, w, h }));
  return Buffer.from(out.buffer);
});

// Land cover: read a COG overview of each 3 x 3 degree tile, about 80 m per pixel.
for (const lat of COUNTRY.cover.lat) for (const lon of COUNTRY.cover.lon) {
  const id = `N${lat}E${String(lon).padStart(3, '0')}`;
  await cached(`wc-${id}.bin`, async () => {
    const tiff = await fromUrl(`https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_${id}_Map.tif`);
    const count = await tiff.getImageCount();
    let pick = null;
    for (let i = 0; i < count; i++) {
      const im = await tiff.getImage(i);
      if (im.getWidth() >= 4000) pick = im;
    }
    const w = pick.getWidth(), h = pick.getHeight();
    const [band] = await pick.readRasters();
    fs.writeFileSync(rawPath(`wc-${id}.json`), JSON.stringify({ lon, lat, span: 3, w, h }));
    console.log(id, w, h);
    return Buffer.from(band.buffer, band.byteOffset, band.byteLength);
  });
}
console.log('rasters done');

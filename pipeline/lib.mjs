import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COUNTRY } from './countries.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const RAW = path.join(ROOT, 'data/raw', COUNTRY.raw);
export const UA = 'hexmap-data-build/1.0';
fs.mkdirSync(RAW, { recursive: true });

export const rawPath = (name) => path.join(RAW, name);
export const readRaw = (name) => JSON.parse(fs.readFileSync(rawPath(name), 'utf8'));

/** Download once, then reuse the cached file. Retries because public APIs are flaky. */
export async function cached(name, load, { tries = 5 } = {}) {
  const file = rawPath(name);
  if (fs.existsSync(file)) return fs.readFileSync(file);
  for (let i = 1; ; i++) {
    try {
      const data = await load();
      fs.writeFileSync(file, data);
      console.log('fetched', name, data.length);
      return fs.readFileSync(file);
    } catch (e) {
      if (i >= tries) throw new Error(name + ': ' + e.message);
      console.log('retry', name, e.message);
      await new Promise((r) => setTimeout(r, 8000 * i));
    }
  }
}

export async function get(url, init = {}) {
  const res = await fetch(url, {
    ...init,
    headers: { 'User-Agent': UA, ...init.headers },
    signal: AbortSignal.timeout(300000),
  });
  if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + url.slice(0, 120));
  return Buffer.from(await res.arrayBuffer());
}

const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
let turn = 0;
export async function overpass(query) {
  const buf = await get(OVERPASS[turn++ % OVERPASS.length], {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: 'data=' + encodeURIComponent('[out:json][timeout:280];' + query),
  });
  const json = JSON.parse(buf);
  if (json.remark?.includes('error')) throw new Error(json.remark);
  return buf;
}

export const sparql = (query) =>
  get('https://query.wikidata.org/sparql?query=' + encodeURIComponent(query), {
    headers: { Accept: 'application/sparql-results+json' },
  });

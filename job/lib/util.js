// Shared helpers for the data job: HTTP with cache and SEC rate limit, disk cache, XML, small utilities.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { DOMParser } from '@xmldom/xmldom';

export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const FOREVER = -1;

export async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length) { const k = i++; try { await fn(items[k], k); } catch (e) { console.warn('  !', e.message); } }
  }));
}

export const toIso = mdy => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(mdy || ''); return m ? `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}` : ''; };
export const titleCase = s => s.toLowerCase().replace(/\b([a-z])/g, c => c.toUpperCase());

// ---------- XML (same calls as the browser's DOMParser, via xmldom) ----------
// browsers ignore a byte-order mark or blank lines before "<?xml"; xmldom refuses them
export const parseXml = s => new DOMParser({ onError: () => {} }).parseFromString(s.replace(/^[﻿\s]+/, ''), 'text/xml');
export const list = nl => Array.from({ length: nl.length }, (_, i) => nl.item(i));
export const byTag = (el, t) => list(el.getElementsByTagName(t));
export const byTagNS = (el, t) => list(el.getElementsByTagNameNS('*', t));
export const text = el => el ? (el.textContent || '').trim() : '';
// v(el, 'a>b>c'): text of the first c inside the first b inside the first a
export const v = (el, p) => { let e = el; for (const t of p.split('>')) e = e && e.getElementsByTagName(t).item(0); return text(e); };

// ---------- disk cache ----------
export function createCache(dir) {
  const file = key => path.join(dir, key.replace(/[^A-Za-z0-9._/-]/g, '_'));
  return {
    dir,
    async get(key, ttl = FOREVER) {
      try {
        const f = file(key);
        if (ttl >= 0 && (Date.now() - (await fs.stat(f)).mtimeMs) / 1000 > ttl) return null;
        return await fs.readFile(f);
      } catch { return null; }
    },
    async getStale(key) { try { return await fs.readFile(file(key)); } catch { return null; } },
    async set(key, buf) { const f = file(key); await fs.mkdir(path.dirname(f), { recursive: true }); await fs.writeFile(f, buf); },
    async getJSON(key) { const b = await this.get(key); return b ? JSON.parse(b.toString('utf8')) : null; },
    async setJSON(key, obj) { await this.set(key, JSON.stringify(obj)); },
  };
}

// ---------- HTTP ----------
// SEC asks for at most 10 requests per second and a User-Agent with a contact email.
const SEC_HOSTS = new Set(['www.sec.gov', 'data.sec.gov']);
const SEC_GAP_MS = 125;   // ~8 per second, below the limit
let secNext = 0;
async function secGate() {
  const now = Date.now(), at = Math.max(now, secNext);
  secNext = at + SEC_GAP_MS;
  if (at > now) await sleep(at - now);
}

export function createNet({ ua, cache, stats }) {
  // ttl in seconds: 0 = always download, >0 = reuse a cached copy that young, FOREVER = never re-download.
  // If the download fails and an older copy exists, that copy is returned (marked in stats.stale).
  async function getBuf(url, ttl = 0) {
    const key = 'http/' + crypto.createHash('sha1').update(url).digest('hex');
    if (ttl !== 0) { const hit = await cache.get(key, ttl); if (hit) return hit; }
    let lastErr;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt) await sleep(attempt * 3000);
      try {
        if (SEC_HOSTS.has(new URL(url).host)) await secGate();
        stats.requests++;
        const r = await fetch(url, { headers: { 'User-Agent': ua, 'Accept-Encoding': 'gzip, deflate' }, signal: AbortSignal.timeout(60000) });
        if (!r.ok) {
          lastErr = new Error(`${r.status} ${url}`);
          if (r.status === 429 || r.status >= 500) continue;   // worth retrying
          break;
        }
        const buf = Buffer.from(await r.arrayBuffer());
        if (ttl !== 0) await cache.set(key, buf);
        return buf;
      } catch (e) { lastErr = e; }
    }
    if (ttl !== 0) { const old = await cache.getStale(key); if (old) { stats.stale.push(url); return old; } }
    throw lastErr;
  }
  return {
    getBuf,
    getText: (u, t) => getBuf(u, t).then(b => b.toString('utf8')),
    getJSON: (u, t) => getBuf(u, t).then(b => JSON.parse(b.toString('utf8'))),
  };
}

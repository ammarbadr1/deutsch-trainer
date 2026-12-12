/* Vendored from ammarbadr1/DE-DE-AR-woerterbuch (js/de-de-ar.js, MIT License). Data: Wiktionary contributors, CC BY-SA 4.0. */
/**
 * Deutsch–Deutsch–Arabisch Wörterbuch – lookup helper for browsers, extensions and Node.
 *
 * Loads only the small JSON shard a word lives in (data/web/shards/<prefix>.json),
 * so a lookup costs one or two requests of a few hundred KB at most, and shards are cached.
 *
 *   import { createDictionary } from './de-de-ar.js';
 *   const dict = createDictionary({ baseUrl: '/vendor/de-de-ar/data/web/' });
 *   const entries = await dict.lookup('Häuser');   // → [entry for "Haus"]
 *   const arabic  = await dict.translate('ging');  // → Arabic translations of "gehen"
 *
 * In Node use js/node.js (reads the files from disk) or pass your own `loadJson`.
 */

// Keep identical to tools/build.py and src/de_de_ar
const FOLD = { 'ä': 'a', 'ö': 'o', 'ü': 'u', 'Ä': 'a', 'Ö': 'o', 'Ü': 'u', 'ß': 's', 'ẞ': 's' };

/** First `length` letters of a word, folded to [a-z0-9_] – the shard file name. */
export function shardKey(word, length = 2) {
  const out = [];
  for (const ch of word) {               // iterates code points, like Python
    if (out.length === length) break;
    let c = FOLD[ch] ?? ch;
    if (c >= 'A' && c <= 'Z') c = c.toLowerCase();
    out.push((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') ? c : '_');
  }
  while (out.length < length) out.push('_');
  return out.join('');
}

/**
 * @param {object} [options]
 * @param {string} [options.baseUrl]  URL of the data/web/ folder (must end with "/").
 * @param {(relPath: string) => Promise<any>} [options.loadJson]  custom loader, e.g. for Node.
 */
export function createDictionary({ baseUrl, loadJson } = {}) {
  if (!loadJson) {
    if (!baseUrl) throw new Error('createDictionary: pass baseUrl or loadJson');
    const base = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
    loadJson = async (rel) => {
      const res = await fetch(base + rel);
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}: ${base + rel}`);
      return res.json();
    };
  }

  let indexPromise = null;
  const shardCache = new Map();
  const EMPTY = { entries: {}, index: {} };

  function meta() {
    indexPromise ??= loadJson('index.json').then((idx) => ({
      ...idx,
      splitSet: new Set(idx.split),
      shardSet: new Set(idx.shards),
    }));
    return indexPromise;
  }

  async function keyFor(word) {
    const idx = await meta();
    let key = shardKey(word, idx.shardKeyLength);
    while (idx.splitSet.has(key)) key = shardKey(word, key.length + 1);
    return key;
  }

  async function shard(key) {
    const idx = await meta();
    if (!idx.shardSet.has(key)) return EMPTY;
    if (!shardCache.has(key)) {
      const p = loadJson(`shards/${key}.json`);
      shardCache.set(key, p);
      p.catch(() => shardCache.delete(key)); // allow retry after a network error
    }
    return shardCache.get(key);
  }

  /** Entry for an exact headword, or null. */
  async function get(headword) {
    const s = await shard(await keyFor(headword));
    return s.entries[headword] ?? null;
  }

  /**
   * All entries for a word as it appears in a text: headword or inflected form,
   * case-insensitive ("Häuser" → Haus, "ging" → Gehen). Exact headword first.
   */
  async function lookup(word) {
    word = word.trim();
    if (!word) return [];
    const s = await shard(await keyFor(word));
    const heads = s.index[word.toLowerCase()] ?? [];
    const sorted = [...heads].sort((a, b) => (b === word) - (a === word));
    const entries = await Promise.all(sorted.map(get));
    return entries.filter(Boolean);
  }

  /** Arabic translations of a German word (all senses, de-duplicated, in order). */
  async function translate(word) {
    const out = [];
    for (const e of await lookup(word))
      for (const part of e.parts ?? [])
        for (const sense of part.senses ?? [])
          if (sense.ar && !out.includes(sense.ar)) out.push(sense.ar);
    return out;
  }

  return { lookup, get, translate, info: meta, shardKey };
}

export default createDictionary;

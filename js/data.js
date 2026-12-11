// Loads Quran data bundled in /data. Each surah file: { id, v: [[arabic, transliteration, english], ...] }
let META = null;
const cache = new Map();

export async function loadMeta() {
  if (META) return META;
  const res = await fetch('data/meta.json');
  const rows = await res.json();
  let start = 0;
  META = rows.map(([id, ar, name, meaning, type, count]) => {
    const m = { id, ar, name, meaning, type, count, start };
    start += count;
    return m;
  });
  return META;
}
export function meta(id) { return META[id - 1]; }
export function allMeta() { return META; }

export async function loadSurah(id) {
  if (cache.has(id)) return cache.get(id);
  const p = fetch(`data/s/${id}.json`).then(r => {
    if (!r.ok) throw new Error('Could not load surah ' + id);
    return r.json();
  }).then(d => d.v.map(([ar, tr, en], i) => ({ s: id, v: i + 1, ar, tr, en })));
  cache.set(id, p);
  p.catch(() => cache.delete(id));
  return p;
}

export async function verse(s, v) { return (await loadSurah(s))[v - 1]; }

export function parseRef(ref) { const [s, v] = ref.split(':').map(Number); return { s, v }; }

// Global ayah number (1..6236), used by some audio CDNs
export function globalAyah(s, v) { return meta(s).start + v; }

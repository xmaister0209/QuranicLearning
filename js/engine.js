// Builds lessons (lists of exercises) from the course content and the Quran data.
import { FACTS, INSIGHTS, COURSE } from './content.js';
import { loadSurah, verse, parseRef, meta } from './data.js';
import { state } from './store.js';

export const rnd = n => Math.floor(Math.random() * n);
export function shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const pick = (a, n) => shuffle(a).slice(0, n);
const uniqBy = (a, f) => { const s = new Set(); return a.filter(x => { const k = f(x); if (s.has(k)) return false; s.add(k); return true; }); };

const LETTER = /[ء-يٱ-ۓۺ-ۼ]/;
const PAUSE = /[ۖ-ۜ]/;

// Split Arabic into word tiles. Marks without letters stick to the previous word.
export function tokens(ar) {
  const out = [];
  for (const t of ar.replace(/[‎‏]/g, '').split(/\s+/).filter(Boolean)) {
    if (!LETTER.test(t) && out.length) out[out.length - 1] += ' ' + t; else out.push(t);
  }
  return out;
}
// Strip harakat and marks, for comparing words loosely
export const bare = w => w.replace(/[ؐ-ًؚ-ٰٟۖ-ۭ࣓-ࣿ\s]/g, '');

// Split a long verse into phrases at its pause marks
function phrases(ar) {
  const parts = []; let cur = [];
  for (const t of tokens(ar)) { cur.push(t); if (PAUSE.test(t)) { parts.push(cur.join(' ')); cur = []; } }
  if (cur.length) parts.push(cur.join(' '));
  return parts;
}

export function unitById(id) {
  for (const sec of COURSE) for (const u of sec.units) if (u.id === id) return { unit: u, section: sec };
  return null;
}
export function lessonCount(unit) { return unit.kind === 'facts' ? 3 : 4; }

// Verses that belong to a surah unit
export async function unitVerses(unit) {
  const all = await loadSurah(unit.surah);
  if (unit.verses) return unit.verses.map(n => all[n - 1]);
  if (unit.range) return all.slice(unit.range[0] - 1, unit.range[1]);
  return all;
}

// Pool of other short verses used for wrong options
const POOL_SURAHS = [1, 97, 103, 105, 106, 108, 110, 111, 112, 113, 114];
async function pool(excludeSurah) {
  const ids = pick(POOL_SURAHS.filter(s => s !== excludeSurah), 4);
  const lists = await Promise.all(ids.map(loadSurah));
  return lists.flat();
}

const short = v => v.en.length <= 90 && tokens(v.ar).length <= 7;

function options(answer, sameUnit, others, n = 4, key = 'en') {
  const cands = uniqBy([...shuffle(sameUnit), ...shuffle(others)].filter(v => v[key] !== answer[key] && v.ar !== answer.ar), v => v[key]);
  // prefer similar length options so the answer doesn't stand out
  return shuffle([answer, ...cands.slice(0, n - 1)]);
}

const vkey = v => `v:${v.s}:${v.v}`;

// ---------- Exercise makers ----------
const mk = {
  teach: (v, i, total) => ({ type: 'teach', verse: v, i, total }),
  ar2en: (v, U, P) => ({ type: 'ar2en', verse: v, options: options(v, U, P), key: vkey(v) }),
  en2ar: (v, U, P) => ({ type: 'en2ar', verse: v, options: options(v, U, P, 3, 'ar'), key: vkey(v) }),
  tr2ar: (v, U, P) => ({ type: 'tr2ar', verse: v, options: options(v, U, P, 3, 'ar'), key: vkey(v) }),
  listen: (v, U, P) => ({ type: 'listen', verse: v, options: options(v, U, P, 3, 'ar'), key: vkey(v) }),
  next(v, U, P) {
    const i = U.findIndex(x => x.s === v.s && x.v === v.v);
    const nx = U[i + 1];
    if (!nx || nx.v !== v.v + 1) return null;
    if (U.filter(x => x.ar === v.ar).length > 1) return null; // repeated verse, ambiguous
    return { type: 'next', verse: v, answer: nx, options: options(nx, U.filter(x => x !== v), P, 3, 'ar'), key: vkey(nx) };
  },
  complete(v, U, P) {
    const tk = tokens(v.ar);
    const idxs = tk.map((t, i) => i).filter(i => bare(tk[i]).length >= 3);
    if (!idxs.length) return null;
    const bi = idxs[rnd(idxs.length)];
    const word = tk[bi];
    const used = new Set(tk.map(bare));
    const others = uniqBy([...U, ...P].flatMap(x => tokens(x.ar)).filter(w => bare(w).length >= 2 && !used.has(bare(w))), bare);
    if (others.length < 3) return null;
    return { type: 'complete', verse: v, tokens: tk, blank: bi, word, options: shuffle([word, ...pick(others, 3)]), key: vkey(v) };
  },
  build(v, U, P) {
    const tk = tokens(v.ar);
    if (tk.length < 2 || tk.length > 10) return null;
    const used = new Set(tk.map(bare));
    const extra = uniqBy([...U, ...P].flatMap(x => tokens(x.ar)).filter(w => !used.has(bare(w))), bare);
    const bank = shuffle([...tk.map((t, i) => ({ id: 'w' + i, t })), ...pick(extra, tk.length > 6 ? 2 : 3).map((t, i) => ({ id: 'x' + i, t }))]);
    return { type: 'build', verse: v, answer: tk, bank, key: vkey(v) };
  },
  orderVerses(U) {
    const usable = U.filter(v => tokens(v.ar).length <= 9);
    if (U.length < 3) return null;
    const len = Math.min(4, U.length);
    const start = rnd(U.length - len + 1);
    const win = U.slice(start, start + len);
    if (win.some(v => !usable.includes(v))) return null;
    const items = win.map((v, i) => ({ id: 'o' + i, t: v.ar, sub: v.en }));
    return { type: 'order', mode: 'verses', title: 'Put the verses in order', items: shuffle(items), answer: win.map(v => v.ar), ref: win[0], refEnd: win[win.length - 1], key: vkey(win[0]) };
  },
  orderPhrases(v) {
    const ph = phrases(v.ar);
    if (ph.length < 3) return null;
    const len = Math.min(4, ph.length);
    const start = rnd(ph.length - len + 1);
    const win = ph.slice(start, start + len);
    if (new Set(win).size !== win.length) return null;
    return { type: 'order', mode: 'phrases', title: start === 0 ? 'Put the beginning of the verse in order' : 'Put these phrases in order', items: shuffle(win.map((t, i) => ({ id: 'p' + i, t }))), answer: win, ref: v, key: vkey(v) };
  },
  match(U) {
    const sh = uniqBy(U.filter(short), v => v.ar);
    if (sh.length < 3) return null;
    const ps = pick(sh, 4);
    return { type: 'match', pairs: ps.map((v, i) => ({ id: 'm' + i, ar: v.ar, en: v.en })), left: shuffle(ps.map((v, i) => 'm' + i)), right: shuffle(ps.map((v, i) => 'm' + i)) };
  },
};

export function mcqFrom(item, key) {
  const correct = item.o[0];
  const opts = shuffle(item.o);
  return { type: 'mcq', q: item.q, options: opts, answer: opts.indexOf(correct), ref: item.ref, note: item.note, key };
}

function factsBank(bankId) { return FACTS[bankId].map((it, i) => mcqFrom(it, `q:${bankId}:${i}`)); }

// ---------- Lessons ----------
export async function buildLesson(unitId, lessonIndex) {
  const { unit } = unitById(unitId);
  if (unit.kind === 'facts') {
    const [b1, b2] = unit.banks;
    if (lessonIndex === 0) return shuffle(factsBank(b1));
    if (lessonIndex === 1) return shuffle(factsBank(b2));
    return pick([...factsBank(b1), ...factsBank(b2)], 10);
  }
  const U = await unitVerses(unit);
  const P = await pool(unit.surah);
  const insights = (INSIGHTS[unit.surah] || []).map((it, i) => mcqFrom(it, `i:${unit.surah}:${i}`));
  const m = meta(unit.surah);
  const clean = a => a.filter(Boolean);
  const onePer = (fns) => U.map(v => { const fn = fns[rnd(fns.length)]; return fn(v, U, P); });

  if (lessonIndex === 0) {
    const out = [{ type: 'intro', unit, meta: m, count: U.length }];
    U.forEach((v, i) => {
      out.push(mk.teach(v, i, U.length));
      if (i >= 1) out.push((i % 2 ? mk.ar2en : mk.tr2ar)(U[i - 1], U, P));
    });
    out.push(mk.ar2en(U[U.length - 1], U, P));
    const match = mk.match(U);
    if (match) out.push(match);
    return clean(out);
  }
  if (lessonIndex === 1) {
    let out = clean([
      ...onePer([mk.ar2en, mk.en2ar, mk.listen, mk.tr2ar]),
      ...pick(U, 2).map(v => mk.next(v, U, P)),
      mk.match(U),
      U.length < 4 ? mk.ar2en(U[rnd(U.length)], U, P) : null,
      U.length < 4 ? mk.listen(U[rnd(U.length)], U, P) : null,
    ]);
    return shuffle(out).slice(0, 10);
  }
  if (lessonIndex === 2) {
    let out = clean([
      ...U.map(v => mk.build(v, U, P) || mk.complete(v, U, P)),
      ...pick(U, 2).map(v => mk.complete(v, U, P)),
      mk.orderVerses(U),
      ...U.map(v => tokens(v.ar).length > 10 ? mk.orderPhrases(v) : null),
      ...pick(U, 2).map(v => mk.next(v, U, P)),
    ]);
    if (out.length < 6) out.push(...clean(pick(U, 6 - out.length).map(v => mk.en2ar(v, U, P))));
    return shuffle(out).slice(0, 10);
  }
  // Master
  let out = clean([
    ...insights,
    ...pick(U, 3).map(v => mk.build(v, U, P) || mk.orderPhrases(v) || mk.complete(v, U, P)),
    ...pick(U, 2).map(v => mk.next(v, U, P)),
    ...pick(U, 2).map(v => mk.listen(v, U, P)),
    mk.orderVerses(U),
    mk.en2ar(U[rnd(U.length)], U, P),
  ]);
  return shuffle(out).slice(0, 12);
}

// ---------- Review ----------
export function learnedUnits() {
  const out = [];
  for (const sec of COURSE) for (const u of sec.units) if ((state.progress[u.id] || 0) > 0) out.push(u);
  return out;
}

export async function buildReview(mode = 'mix') {
  const ex = [];
  const P = await pool(0);
  const mistakeKeys = shuffle(Object.keys(state.mistakes)).slice(0, 10);
  for (const k of mistakeKeys) {
    const [t, a, b] = k.split(':');
    if (t === 'q' && FACTS[a] && FACTS[a][b]) ex.push(mcqFrom(FACTS[a][b], k));
    else if (t === 'i' && INSIGHTS[a] && INSIGHTS[a][b]) ex.push(mcqFrom(INSIGHTS[a][b], k));
    else if (t === 'v') {
      const v = await verse(+a, +b);
      const U = await loadSurah(+a);
      const fns = [mk.en2ar, mk.ar2en, mk.listen, mk.build, mk.complete];
      ex.push(fns[rnd(fns.length)](v, U.slice(Math.max(0, v.v - 4), v.v + 3), P) || mk.ar2en(v, U.slice(0, 8), P));
    }
  }
  if (mode === 'mistakes') return ex.filter(Boolean);
  const units = learnedUnits();
  let guard = 0;
  while (ex.length < 10 && units.length && guard++ < 40) {
    const u = units[rnd(units.length)];
    if (u.kind === 'facts') {
      const bank = u.banks[rnd(u.banks.length)];
      const i = rnd(FACTS[bank].length);
      ex.push(mcqFrom(FACTS[bank][i], `q:${bank}:${i}`));
    } else {
      const U = await unitVerses(u);
      const v = U[rnd(U.length)];
      const fns = [mk.en2ar, mk.ar2en, mk.listen, mk.next, mk.build, mk.complete];
      const e = fns[rnd(fns.length)](v, U, P);
      if (e) ex.push(e);
    }
  }
  return uniqBy(ex.filter(Boolean), e => e.type + (e.key || e.q || ''));
}

export async function refVerse(ref) { if (!ref) return null; const { s, v } = typeof ref === 'string' ? parseRef(ref) : ref; return verse(s, v); }

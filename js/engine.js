// Builds lessons (lists of exercises) from the course content and the Quran data.
import { FACTS, INSIGHTS, COURSE } from './content.js';
import { ABOUT, PLAIN, plainOf, CARDS } from './learn.js';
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
// facts units: one lesson per question bank plus a final quiz. Surah units: Understand, Practice, Master.
export function lessonCount(unit) { return unit.kind === 'facts' ? unit.banks.length + 1 : 3; }

// Verses that belong to a surah unit
export async function unitVerses(unit) {
  const all = (await loadSurah(unit.surah)).map(v => ({ ...v, plain: plainOf(v.s, v.v) }));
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
  // English-only understanding exercises
  meaning(v, U) {
    if (!v.plain) return null;
    const others = uniqBy([...U.filter(x => x.v !== v.v && x.plain).map(x => x.plain), ...shuffle(PLAIN_POOL.filter(p => p.s !== v.s)).map(p => p.t)], x => x).filter(x => x !== v.plain);
    if (others.length < 2) return null;
    const mode = rnd(2) ? 'num' : 'tr';
    return { type: 'meaning', mode, verse: v, answer: v.plain, options: shuffle([v.plain, ...others.slice(0, 3)]), key: vkey(v) };
  },
  orderIdeas(U) {
    const usable = U.filter(v => v.plain);
    if (usable.length < 3) return null;
    if (new Set(usable.map(v => v.plain)).size !== usable.length) return null;
    const len = Math.min(usable.length > 6 ? 4 : 5, usable.length);
    const start = rnd(usable.length - len + 1);
    const win = usable.slice(start, start + len);
    return { type: 'order', mode: 'ideas', plain: true, title: start === 0 ? 'Put what the surah says in order' : 'Put these verses in order', items: shuffle(win.map((v, i) => ({ id: 'o' + i, t: v.plain }))), answer: win.map(v => v.plain), ref: win[0], key: vkey(win[0]) };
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

// All plain-English verses, used for wrong options in meaning questions
const PLAIN_POOL = Object.entries(PLAIN).flatMap(([s, p]) => (Array.isArray(p) ? p.map((t, i) => ({ s: +s, v: i + 1, t })) : Object.entries(p).map(([v, t]) => ({ s: +s, v: +v, t }))));

async function cardsOf(bankId) {
  const out = [];
  const list = CARDS[bankId] || [];
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    let v = null; try { v = c.ref ? await refVerse(c.ref) : null; } catch (e) {}
    out.push({ type: 'card', title: c.t, text: c.x, verse: v, i, total: list.length });
  }
  return out;
}

// ---------- Lessons ----------
export async function buildLesson(unitId, lessonIndex) {
  const { unit } = unitById(unitId);
  if (unit.kind === 'facts') {
    const banks = unit.banks;
    if (lessonIndex < banks.length) {
      // explain first, then ask
      return [...await cardsOf(banks[lessonIndex]), ...shuffle(factsBank(banks[lessonIndex]))];
    }
    return pick(banks.flatMap(factsBank), 10);
  }
  const U = await unitVerses(unit);
  const insights = (INSIGHTS[unit.surah] || []).map((it, i) => mcqFrom(it, `i:${unit.surah}:${i}`));
  const m = meta(unit.surah);
  const clean = a => a.filter(Boolean);

  if (lessonIndex === 0) {
    // Understand: what the surah is about, then each verse explained, with a question after every two verses
    const out = [{ type: 'intro', unit, meta: m, count: U.length, about: ABOUT[unit.surah] }];
    U.forEach((v, i) => {
      out.push(mk.teach(v, i, U.length));
      if (i % 2 === 1) out.push(mk.meaning(U[i - 1], U));
    });
    out.push(mk.meaning(U[U.length - 1], U));
    out.push(mk.orderIdeas(U));
    return clean(out);
  }
  if (lessonIndex === 1) {
    // Practice: what each verse says, plus the questions about the surah
    const out = clean([...U.map(v => mk.meaning(v, U)), ...insights.slice(0, 3), mk.orderIdeas(U)]);
    return shuffle(out).slice(0, 10);
  }
  // Master: everything about the surah
  const out = clean([...insights, ...pick(U, Math.min(U.length, 5)).map(v => mk.meaning(v, U)), mk.orderIdeas(U)]);
  return shuffle(out).slice(0, 10);
}

// ---------- Review ----------
export function learnedUnits() {
  const out = [];
  for (const sec of COURSE) for (const u of sec.units) if ((state.progress[u.id] || 0) > 0) out.push(u);
  return out;
}

export async function buildReview(mode = 'mix') {
  const ex = [];
  const mistakeKeys = shuffle(Object.keys(state.mistakes)).slice(0, 10);
  for (const k of mistakeKeys) {
    const [t, a, b] = k.split(':');
    if (t === 'q' && FACTS[a] && FACTS[a][b]) ex.push(mcqFrom(FACTS[a][b], k));
    else if (t === 'i' && INSIGHTS[a] && INSIGHTS[a][b]) ex.push(mcqFrom(INSIGHTS[a][b], k));
    else if (t === 'v') {
      // old verse mistakes come back as "what does it say" questions (no Arabic)
      const U = (await loadSurah(+a)).map(x => ({ ...x, plain: plainOf(x.s, x.v) }));
      const v = U[+b - 1];
      const e = v && mk.meaning(v, U);
      if (e) ex.push(e); else delete state.mistakes[k];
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
      const ins = INSIGHTS[u.surah] || [];
      if (ins.length && rnd(3) === 0) { const i = rnd(ins.length); ex.push(mcqFrom(ins[i], `i:${u.surah}:${i}`)); }
      else { const e = mk.meaning(U[rnd(U.length)], U); if (e) ex.push(e); }
    }
  }
  return uniqBy(ex.filter(Boolean), e => e.type + (e.key || e.q || ''));
}

export async function refVerse(ref) { if (!ref) return null; const { s, v } = typeof ref === 'string' ? parseRef(ref) : ref; return verse(s, v); }

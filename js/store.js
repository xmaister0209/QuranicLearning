// Progress is saved only on this device (localStorage). Nothing is sent anywhere.
// New fields are merged into old saves, so updates never wipe existing progress.
const KEY = 'quranic-learning.v1';

const DEFAULTS = {
  name: '',
  onboarded: false,
  goal: 20,
  xp: 0,
  streak: 0,
  bestStreak: 0,
  lastDay: null,          // 'YYYY-MM-DD' of the last day a lesson was finished
  days: {},               // { 'YYYY-MM-DD': xp }
  progress: {},           // { unitId: number of lessons finished }
  mistakes: {},           // { key: count }  key = 'v:2:255' or 'q:basics1:3'
  lessonsDone: 0,
  perfectLessons: 0,
  correct: 0,
  answered: 0,
  lastRead: null,         // { s, v }
  bookmarks: [],          // ['2:255', ...]
  settings: { translit: true, translation: true, sound: true, autoplay: false, arabicScale: 1, showArabic: false },
};

function merge(base, saved) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return saved === undefined ? base : saved;
  const out = Array.isArray(base) ? [...base] : { ...base };
  for (const k of Object.keys(saved)) {
    const b = base ? base[k] : undefined;
    out[k] = b && typeof b === 'object' && !Array.isArray(b) ? merge(b, saved[k]) : saved[k];
  }
  return out;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return merge(structuredClone(DEFAULTS), raw ? JSON.parse(raw) : {});
  } catch (e) {
    return structuredClone(DEFAULTS);
  }
}

export const state = load();

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ }
}

export function dayKey(d = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function yesterdayKey() { const d = new Date(); d.setDate(d.getDate() - 1); return dayKey(d); }

export function currentStreak() {
  return state.lastDay === dayKey() || state.lastDay === yesterdayKey() ? state.streak : 0;
}
export function todayXp() { return state.days[dayKey()] || 0; }
export function streakDoneToday() { return state.lastDay === dayKey(); }

// Called when a lesson is finished. Returns info for the celebration screen.
export function finishLesson({ unitId, lessonIndex, xp, perfect, correct, answered, isReview }) {
  const today = dayKey();
  const before = currentStreak();
  const extended = state.lastDay !== today;
  if (extended) {
    state.streak = state.lastDay === yesterdayKey() ? state.streak + 1 : 1;
    state.lastDay = today;
  }
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  const goalBefore = todayXp() >= state.goal;
  state.xp += xp;
  state.days[today] = (state.days[today] || 0) + xp;
  // keep ~120 days of history
  const keys = Object.keys(state.days).sort();
  while (keys.length > 120) delete state.days[keys.shift()];
  state.lessonsDone += 1;
  if (perfect) state.perfectLessons += 1;
  state.correct += correct; state.answered += answered;
  if (!isReview && unitId != null) {
    const done = state.progress[unitId] || 0;
    if (lessonIndex >= done) state.progress[unitId] = lessonIndex + 1;
  }
  save();
  return { streak: state.streak, streakExtended: extended, streakBefore: before, goalReached: !goalBefore && todayXp() >= state.goal };
}

export function addMistake(key) { state.mistakes[key] = (state.mistakes[key] || 0) + 1; save(); }
export function clearMistake(key) {
  if (!state.mistakes[key]) return;
  state.mistakes[key] -= 1;
  if (state.mistakes[key] <= 0) delete state.mistakes[key];
  save();
}

export function resetAll() {
  try { localStorage.removeItem(KEY); } catch (e) {}
  location.reload();
}

export function exportProgress() { return JSON.stringify(state); }
export function importProgress(text) {
  const data = JSON.parse(text);
  if (!data || typeof data !== 'object' || !('xp' in data)) throw new Error('Not a progress file');
  localStorage.setItem(KEY, JSON.stringify(merge(structuredClone(DEFAULTS), data)));
  location.reload();
}

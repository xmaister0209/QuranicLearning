import { COURSE, LESSON_NAMES } from './content.js';
import { state, save, currentStreak, todayXp, streakDoneToday, finishLesson, addMistake, clearMistake, resetAll, exportProgress, importProgress, dayKey } from './store.js';
import { loadMeta, meta, allMeta, loadSurah, verse } from './data.js';
import { playVerse, stopRecitation, onAudioChange, isPlaying, sfx } from './audio.js';
import { buildLesson, buildReview, unitById, lessonCount, unitVerses, refVerse, learnedUnits, shuffle, tokens } from './engine.js';
import { icon } from './icons.js';

const $app = document.getElementById('app');
const $tabbar = document.getElementById('tabbar');
const $modal = document.getElementById('modal-root');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const refLabel = v => `${meta(v.s).name} ${v.s}:${v.v}`;
const BISMILLAH = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';

function applySettings() {
  document.documentElement.style.setProperty('--arabic-scale', state.settings.arabicScale);
}

// ---------- Small UI helpers ----------
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2400);
}

function modal({ title, text = '', html = '', buttons = [] }) {
  $modal.innerHTML = `<div class="modal-bg"><div class="modal" role="dialog" aria-modal="true">
    ${title ? `<h3>${esc(title)}</h3>` : ''}${text ? `<p>${esc(text)}</p>` : ''}${html}
    ${buttons.map((b, i) => `<button class="btn ${b.cls || ''}" data-mb="${i}">${esc(b.label)}</button>`).join('')}
  </div></div>`;
  const bg = $modal.firstElementChild;
  const close = () => { $modal.innerHTML = ''; };
  bg.addEventListener('click', e => {
    if (e.target === bg) return close();
    const b = e.target.closest('[data-mb]');
    if (b) { close(); buttons[+b.dataset.mb].onClick?.(); }
  });
  return close;
}

function goalRing(size = 30) {
  const p = Math.min(1, todayXp() / state.goal);
  const r = 12, c = 2 * Math.PI * r;
  return `<svg class="goalring" viewBox="0 0 30 30" width="${size}" height="${size}" aria-label="Daily goal ${Math.round(p * 100)}%">
    <circle cx="15" cy="15" r="${r}" fill="none" stroke="var(--line)" stroke-width="5"/>
    <circle cx="15" cy="15" r="${r}" fill="none" stroke="var(--gold)" stroke-width="5" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" transform="rotate(-90 15 15)"/>
    ${p >= 1 ? '<path d="M10 15.5l3.2 3 6-6.5" fill="none" stroke="var(--gold-d)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' : ''}
  </svg>`;
}

function topbar() {
  const st = currentStreak();
  return `<header class="topbar">
    <div class="brand"><img src="icons/icon-192.png" alt="">Quranic</div>
    <div class="stats">
      <button class="stat flame ${streakDoneToday() ? '' : 'off'}" data-act="streak-info" aria-label="Streak">${icon('flame')}${st}</button>
      <button class="stat xp" data-act="xp-info" aria-label="XP">${icon('bolt')}${state.xp}</button>
      <button class="stat" data-act="xp-info" aria-label="Daily goal">${goalRing()}</button>
    </div>
  </header>`;
}

function renderTabbar(active) {
  const tabs = [['learn', 'home', 'Learn'], ['read', 'open', 'Read'], ['review', 'refresh', 'Practice'], ['profile', 'user', 'Profile']];
  $tabbar.innerHTML = `<div class="inner">${tabs.map(([id, ic, label]) =>
    `<a class="tab ${active === id ? 'on' : ''}" href="#/${id}">${icon(ic)}<span>${label}</span></a>`).join('')}</div>`;
  $tabbar.hidden = false;
}

// ---------- Router ----------
let lesson = null;       // active lesson state
let cleanup = [];        // functions to run when leaving a screen

function route() {
  cleanup.forEach(f => f()); cleanup = [];
  stopRecitation();
  $modal.innerHTML = '';
  if (!state.onboarded) return renderOnboarding(0);
  const [, page = 'learn', a, b] = (location.hash || '#/learn').split('/');
  if (page !== 'lesson' && lesson) lesson = null;
  if (page === 'lesson') { if (!lesson) { location.hash = '#/learn'; return; } return; }
  window.scrollTo(0, 0);
  if (page === 'read' && a) return renderReader(+a, b ? +b : null);
  if (page === 'read') return renderReadList();
  if (page === 'review') return renderReview();
  if (page === 'profile') return renderProfile();
  return renderLearn();
}

// ---------- Onboarding ----------
function renderOnboarding(step) {
  $tabbar.hidden = true;
  let draftGoal = state.goal;
  if (step === 0) {
    $app.innerHTML = `<div class="onb">
      <div class="hero">
        <img src="icons/icon-512.png" alt="">
        <div class="ar">ٱقۡرَأۡ</div>
        <h1>Discover Islam,<br>one small step a day</h1>
        <p>Short lessons that explain Islam and the Quran in plain English, then quiz you. No Arabic needed. Free forever, no ads, no account.</p>
      </div>
      <button class="btn" data-go="1">Get started</button>
    </div>`;
  } else if (step === 1) {
    $app.innerHTML = `<div class="onb">
      <div class="hero" style="justify-content:flex-start;gap:16px">
        <h1>What should we call you?</h1>
        <p>Optional. It stays on this phone.</p>
        <input class="name-input" id="nm" maxlength="30" placeholder="Your name" value="${esc(state.name)}" autocomplete="given-name">
      </div>
      <button class="btn" data-go="2">Continue</button>
    </div>`;
    setTimeout(() => document.getElementById('nm')?.focus(), 50);
  } else {
    const goals = [[10, 'Casual', '1 lesson'], [20, 'Regular', '2 lessons'], [30, 'Serious', '3 lessons'], [50, 'Intense', '5 lessons']];
    $app.innerHTML = `<div class="onb">
      <div class="hero" style="justify-content:flex-start;gap:12px">
        <h1>Pick a daily goal</h1>
        <p>You can change it any time.</p>
        <div class="choices" style="width:100%;margin-top:8px">
          ${goals.map(([x, n, d]) => `<button class="goal-opt ${x === draftGoal ? 'sel' : ''}" data-goal="${x}">${n} <span>${d} a day</span></button>`).join('')}
        </div>
      </div>
      <button class="btn" data-go="done">Start learning</button>
    </div>`;
  }
  $app.onclick = e => {
    const g = e.target.closest('[data-goal]');
    if (g) { draftGoal = +g.dataset.goal; $app.querySelectorAll('.goal-opt').forEach(x => x.classList.toggle('sel', x === g)); sfx.tap(); return; }
    const go = e.target.closest('[data-go]');
    if (!go) return;
    if (step === 1) state.name = (document.getElementById('nm')?.value || '').trim();
    if (go.dataset.go === 'done') {
      state.goal = draftGoal; state.onboarded = true; save();
      $app.onclick = null; location.hash = '#/learn'; route();
    } else renderOnboarding(+go.dataset.go);
  };
}

// ---------- Learn (path) ----------
function courseNodes() {
  const nodes = [];
  for (const sec of COURSE) for (const u of sec.units) for (let li = 0; li < lessonCount(u); li++)
    nodes.push({ sec, u, li, done: (state.progress[u.id] || 0) > li });
  const cur = nodes.findIndex(n => !n.done);
  nodes.forEach((n, i) => { n.current = i === cur; n.locked = cur >= 0 && i > cur && !n.done; n.idx = i; });
  return nodes;
}
const OFFS = [0, -48, -72, -48, 0, 48, 72, 48];
const NODE_ICONS = ['open', 'dumbbell', 'crown'];

function renderLearn() {
  renderTabbar('learn');
  const nodes = courseNodes();
  let html = topbar();
  const hi = state.name ? `Assalamu alaikum, ${esc(state.name)}` : 'Assalamu alaikum';
  html += `<p class="muted" style="font-weight:700;margin:0 2px">${hi}</p>`;
  for (const sec of COURSE) {
    const total = sec.units.reduce((a, u) => a + lessonCount(u), 0);
    const done = sec.units.reduce((a, u) => a + Math.min(lessonCount(u), state.progress[u.id] || 0), 0);
    html += `<div class="section-banner ${sec.color}-bg">
      <div><small>Section ${COURSE.indexOf(sec) + 1} · ${done}/${total} lessons</small><h2>${esc(sec.title)}</h2><p>${esc(sec.subtitle)}</p></div>
    </div>`;
    for (const u of sec.units) {
      const m = u.kind === 'surah' ? meta(u.surah) : null;
      html += `<div class="unit"><div class="unit-head">
        <div><h3>${esc(u.title)}</h3><p>${esc(u.desc)}</p></div>
        ${m ? `<div class="ar">${esc(m.ar)}</div>` : ''}
        ${m ? `<a class="mini readbtn" href="#/read/${u.surah}${u.verses ? '/' + u.verses[0] : u.range ? '/' + u.range[0] : ''}" aria-label="Read ${esc(u.title)}">${icon('open')}</a>` : ''}
      </div><div class="path">`;
      for (const n of nodes.filter(n => n.u === u)) {
        const cls = n.done ? 'done' : n.locked ? 'locked' : sec.color === 'green' ? '' : sec.color;
        const ic = n.done ? 'check' : n.locked ? 'lock' : (u.kind === 'facts' ? (n.li === lessonCount(u) - 1 ? 'crown' : 'open') : NODE_ICONS[n.li]);
        html += `<div class="node-wrap" style="transform:translateX(${OFFS[n.idx % OFFS.length]}px)" data-node="${n.idx}">
          ${n.current ? '<div class="start-bubble">START</div>' : ''}
          <button class="node ${cls} ${n.current ? 'current' : ''}" data-act="node" data-i="${n.idx}" aria-label="${esc(u.title)} ${n.li + 1}">${icon(ic)}</button>
        </div>`;
      }
      html += `</div></div>`;
    }
  }
  html += `<div class="card center" style="margin-top:28px"><b>More units are coming, in sha Allah.</b><p class="muted" style="margin:4px 0 0">Meanwhile, read the whole Quran in the Read tab.</p></div>`;
  $app.innerHTML = `<div class="screen">${html}</div>`;

  const cur = $app.querySelector('.node.current');
  if (cur) requestAnimationFrame(() => cur.scrollIntoView({ block: 'center' }));

  $app.onclick = e => {
    const a = e.target.closest('[data-act]');
    if (!a) { if (!e.target.closest('.popover')) closePopover(); return; }
    if (a.dataset.act === 'node') openNode(nodes[+a.dataset.i], a);
    else if (a.dataset.act === 'start') startLesson(a.dataset.u, +a.dataset.l);
    else if (a.dataset.act === 'streak-info') streakInfo();
    else if (a.dataset.act === 'xp-info') xpInfo();
  };
}

function closePopover() { $app.querySelectorAll('.popover').forEach(p => p.remove()); }
function openNode(n, btn) {
  const wrap = btn.parentElement;
  const existing = wrap.querySelector('.popover');
  closePopover();
  if (existing) return;
  sfx.tap();
  const names = n.u.kind === 'facts' ? (n.u.banks.length > 1 ? ['Learn, part 1', 'Learn, part 2', 'Final quiz'] : ['Learn', 'Final quiz']) : LESSON_NAMES;
  const color = n.done ? 'var(--gold-d)' : n.sec.color === 'green' ? 'var(--green)' : `var(--${n.sec.color})`;
  const pop = document.createElement('div');
  pop.className = 'popover' + (n.locked ? ' locked' : '');
  pop.style.setProperty('--c', color);
  pop.innerHTML = n.locked
    ? `<h4>${esc(n.u.title)}: ${names[n.li]}</h4><p>Finish the lessons before this one to unlock it, or jump ahead if you already know it.</p>
       <button class="btn ghost" data-act="start" data-u="${n.u.id}" data-l="${n.li}">Jump ahead</button>`
    : `<h4>${esc(n.u.title)}: ${names[n.li]}</h4><p>Lesson ${n.li + 1} of ${lessonCount(n.u)}${n.done ? ' · completed' : ''}</p>
       <button class="btn" data-act="start" data-u="${n.u.id}" data-l="${n.li}">${n.done ? 'Practice again +5 XP' : 'Start +10 XP'}</button>`;
  wrap.appendChild(pop);
  // keep the popover inside the screen
  const r = pop.getBoundingClientRect();
  const shift = r.left < 8 ? 8 - r.left : r.right > innerWidth - 8 ? innerWidth - 8 - r.right : 0;
  if (shift) pop.style.marginLeft = shift + 'px';
}

function streakInfo() {
  const st = currentStreak();
  modal({
    title: st ? `${st} day streak` : 'Start a streak',
    html: `<div class="center" style="color:var(--flame)">${icon('flame').replace('class="icon ', 'style="width:72px;height:72px" class="icon ')}</div>
      <p>${streakDoneToday() ? 'You practiced today. See you tomorrow, in sha Allah!' : 'Finish one lesson today to ' + (st ? 'keep your streak.' : 'start your streak.')}</p>
      <p>Best streak: <b>${state.bestStreak}</b> days</p>`,
    buttons: [{ label: 'Got it' }],
  });
}
function xpInfo() {
  modal({
    title: 'Daily goal',
    html: `<div class="center">${goalRing(90)}</div><p><b>${todayXp()}</b> of <b>${state.goal}</b> XP today · ${state.xp} XP in total</p>`,
    buttons: [{ label: 'Keep going' }],
  });
}

// ---------- Lesson player ----------
async function startLesson(unitId, li, reviewMode) {
  closePopover();
  let queue;
  try {
    queue = reviewMode ? await buildReview(reviewMode) : await buildLesson(unitId, li);
  } catch (e) {
    console.error(e);
    toast('Could not load the lesson. Check your connection and try again.');
    return;
  }
  if (!queue.length) { toast(reviewMode === 'mistakes' ? 'No mistakes to practice. Great!' : 'Finish a lesson first.'); return; }
  const isReplay = !reviewMode && (state.progress[unitId] || 0) > li;
  lesson = {
    unitId, li, reviewMode, isReplay,
    queue, idx: 0, total: queue.length, doneCount: 0,
    firstTry: 0, graded: 0, wrongKeys: new Set(), combo: 0, start: Date.now(),
    from: location.hash && location.hash !== '#/lesson' ? location.hash : '#/learn',
  };
  location.hash = '#/lesson';
  $tabbar.hidden = true;
  renderExercise();
}

function quitLesson() {
  modal({
    title: 'Leave the lesson?', text: 'You will lose the progress of this lesson.',
    buttons: [{ label: 'Keep learning' }, { label: 'End lesson', cls: 'ghost', onClick: () => { const to = lesson ? lesson.from : '#/learn'; lesson = null; stopRecitation(); exitLesson(to); } }],
  });
}

function exHeader() {
  const p = Math.max(0.03, lesson.doneCount / lesson.total);
  return `<div class="lesson-top">
    <button class="iconbtn" data-act="quit" aria-label="Close">${icon('x')}</button>
    <div class="progress"><div style="width:${p * 100}%"></div></div>
    <div class="combo">${lesson.combo >= 3 ? `${lesson.combo} ${icon('flame').replace('class="icon', 'style="width:16px;height:16px" class="icon')}` : ''}</div>
  </div>`;
}

const kind = (ic, t) => `<div class="ex-kind">${icon(ic).replace('class="icon', 'style="width:18px;height:18px" class="icon')}${t}</div>`;
const speaker = (v, big) => `<button class="speaker ${big ? 'big' : ''}" data-act="play" data-s="${v.s}" data-v="${v.v}" aria-label="Play recitation">${icon('speaker')}</button>`;
const tr = v => state.settings.translit && v.tr ? `<div class="tr">${esc(v.tr)}</div>` : '';
// Arabic is optional: hidden behind a button unless "Show Arabic in lessons" is on
const arBlock = v => state.settings.showArabic
  ? `<div class="ar-box"><div class="ar">${esc(v.ar)}</div>${tr(v)}</div>`
  : `<button class="link arbtn" data-act="showar">Show Arabic</button><div class="ar-box" hidden><div class="ar">${esc(v.ar)}</div>${tr(v)}</div>`;

function choicesHtml(items, ar) {
  return `<div class="choices">${items.map((t, i) =>
    `<button class="choice" data-act="choose" data-i="${i}"><span class="key">${i + 1}</span>${ar ? `<span class="ar">${esc(t)}</span>` : `<span>${esc(t)}</span>`}</button>`).join('')}</div>`;
}

function renderExercise() {
  const ex = lesson.queue[lesson.idx];
  lesson.sel = null; lesson.answer = []; lesson.checked = false; lesson.matchSel = null; lesson.matched = new Set(); lesson.matchMiss = false;
  let body = '';
  let footer = `<button class="btn" data-act="check" disabled>Check</button>`;
  const v = ex.verse;
  switch (ex.type) {
    case 'intro': {
      const m = ex.meta;
      body = `${kind('sparkle', 'New unit')}<div class="intro card">
        <h2>${esc(ex.unit.title)}</h2>
        <p class="muted" style="font-weight:700;margin:4px 0 0">"${esc(m.meaning)}" · Surah ${m.id} of 114</p>
        <div class="chips"><span class="chip">${ex.count} verse${ex.count > 1 ? 's' : ''}${ex.unit.verses || ex.unit.range ? ' in this unit' : ''}</span><span class="chip">Revealed in ${m.type === 'Meccan' ? 'Makkah' : 'Madinah'}</span></div>
      </div>
      ${ex.about ? `<div class="card explain"><h3>What it is about</h3><p>${esc(ex.about.about)}</p><h3>Background</h3><p>${esc(ex.about.context)}</p></div>` : ''}
      <p style="font-weight:700;margin:0">First you read what each verse says in plain English, then you answer a few questions. No Arabic needed.</p>`;
      footer = `<button class="btn" data-act="continue">Let's go</button>`;
      break;
    }
    case 'teach':
      body = `${kind('open', 'What it says')}<div class="card teach">
        <div class="num">${v.v}</div>
        <div class="plain">${esc(v.plain || v.en)}</div>
        ${v.plain ? `<div class="classic"><small>Classic translation</small>${esc(v.en)}</div>` : ''}
        <div class="row">${speaker(v)}${arBlock(v)}</div>
      </div>
      <p class="muted center" style="font-weight:700;margin:0">${refLabel(v)} · verse ${ex.i + 1} of ${ex.total}</p>`;
      footer = `<button class="btn" data-act="continue">Continue</button>`;
      break;
    case 'mcq':
      body = `${kind('chat', 'Quiz')}<h2>${esc(ex.q)}</h2>${choicesHtml(ex.options)}`;
      break;
    case 'card':
      body = `${kind('sparkle', `Learn · ${ex.i + 1} of ${ex.total}`)}<div class="card explain">
        <h2 style="margin-top:0">${esc(ex.title)}</h2><p>${esc(ex.text)}</p>
        ${ex.verse ? `<div class="proof"><div class="ref">${esc(refLabel(ex.verse))}</div><div>${esc(ex.verse.en)}</div></div>` : ''}
      </div>`;
      footer = `<button class="btn" data-act="continue">Continue</button>`;
      break;
    case 'meaning': {
      const sname = meta(v.s).name;
      body = ex.mode === 'tr'
        ? `${kind('open', 'Understand')}<h2>What does this verse mean?</h2>
          <div class="prompt"><div class="bubble"><div class="en" style="font-style:italic">${esc(v.en)}</div><small class="muted" style="font-weight:700">${esc(sname)}, verse ${v.v}</small></div></div>
          ${choicesHtml(ex.options)}`
        : `${kind('open', 'Remember')}<h2>What does verse ${v.v} of ${esc(sname)} say?</h2>${choicesHtml(ex.options)}`;
      break;
    }
    case 'ar2en':
      body = `${kind('open', 'Meaning')}<h2>What does this verse mean?</h2>
        <div class="prompt">${speaker(v)}<div class="bubble"><div class="ar">${esc(v.ar)}</div>${tr(v)}</div></div>
        ${choicesHtml(ex.options.map(o => o.en))}`;
      break;
    case 'en2ar':
      body = `${kind('open', 'Recognize')}<h2>Which verse means this?</h2>
        <div class="prompt"><div class="bubble"><div class="en">${esc(v.en)}</div></div></div>
        ${choicesHtml(ex.options.map(o => o.ar), true)}`;
      break;
    case 'tr2ar':
      body = `${kind('open', 'Read')}<h2>Find the Arabic for this</h2>
        <div class="prompt"><div class="bubble"><div class="en" style="font-style:italic">${esc(v.tr)}</div></div></div>
        ${choicesHtml(ex.options.map(o => o.ar), true)}`;
      break;
    case 'listen':
      body = `${kind('ear', 'Listen')}<h2>Which verse do you hear?</h2>
        ${speaker(v, true)}
        ${choicesHtml(ex.options.map(o => o.ar), true)}
        <button class="link" data-act="cantlisten">Can't listen now</button>`;
      break;
    case 'next':
      body = `${kind('shuffle', 'Memorize')}<h2>What comes next?</h2>
        <div class="prompt">${speaker(v)}<div class="bubble"><div class="ar">${esc(v.ar)}</div><div class="tr">${esc(v.en)}</div></div></div>
        ${choicesHtml(ex.options.map(o => o.ar), true)}`;
      break;
    case 'complete': {
      const line = ex.tokens.map((t, i) => i === ex.blank ? '<span class="blank" id="blank">&nbsp;</span>' : esc(t)).join(' ');
      body = `${kind('puzzle', 'Complete')}<h2>Fill in the missing word</h2>
        <div class="prompt">${speaker(v)}<div class="bubble"><div class="ar">${line}</div><div class="tr">${esc(v.en)}</div></div></div>
        <div class="bank rtl">${ex.options.map((w, i) => `<button class="tile ar" data-act="pickword" data-i="${i}">${esc(w)}</button>`).join('')}</div>`;
      break;
    }
    case 'build':
      body = `${kind('puzzle', 'Build')}<h2>Build this verse in Arabic</h2>
        <div class="prompt">${speaker(v)}<div class="bubble"><div class="en">${esc(v.en)}</div></div></div>
        <div class="answer-line rtl" id="ansline"></div>
        <div class="bank rtl">${ex.bank.map(w => `<button class="tile ar" data-act="tile" data-id="${w.id}">${esc(w.t)}</button>`).join('')}</div>`;
      break;
    case 'order':
      body = `${kind('shuffle', 'Order')}<h2>${esc(ex.title)}</h2>
        <p class="muted" style="margin:-8px 0 0;font-weight:700">Tap them from first to last.</p>
        <div class="answer-line list" id="ansline"></div>
        <div class="bank list">${ex.items.map(w => `<button class="tile ${ex.plain ? 'plain' : 'ar'} wide" data-act="tile" data-id="${w.id}">${esc(w.t)}</button>`).join('')}</div>`;
      break;
    case 'match': {
      const P = Object.fromEntries(ex.pairs.map(p => [p.id, p]));
      body = `${kind('shuffle', 'Match')}<h2>Match each verse to its meaning</h2>
        <div class="match">
          <div class="col">${ex.left.map(id => `<button class="tile ar" data-act="m" data-side="l" data-id="${id}">${esc(P[id].ar)}</button>`).join('')}</div>
          <div class="col">${ex.right.map(id => `<button class="tile" data-act="m" data-side="r" data-id="${id}">${esc(P[id].en)}</button>`).join('')}</div>
        </div>`;
      footer = `<button class="btn" disabled>Match all pairs</button>`;
      break;
    }
  }
  $app.innerHTML = `<div class="lesson">${exHeader()}<div class="ex">${body}</div><div class="footer" id="footer">${footer}</div></div>`;
  $app.onclick = onLessonClick;
  if ((ex.type === 'listen' || (ex.type === 'teach' && state.settings.autoplay)) && v) setTimeout(() => playFromBtn($app.querySelector('[data-act="play"]')), 300);
}

function playFromBtn(btn) {
  if (!btn) return;
  const s = +btn.dataset.s, v = +btn.dataset.v;
  if (isPlaying(s, v)) { stopRecitation(); return; }
  btn.classList.add('playing');
  playVerse(s, v).then(ok => {
    btn.classList.remove('playing');
    if (!ok && !isPlaying(s, v) && btn.isConnected && btn.dataset.tried !== '1') { btn.dataset.tried = '1'; }
  });
}

function setCheckEnabled(on) { const b = $app.querySelector('[data-act="check"]'); if (b) b.disabled = !on; }

function onLessonClick(e) {
  const a = e.target.closest('[data-act]');
  if (!a || !lesson) return;
  const ex = lesson.queue[lesson.idx];
  const act = a.dataset.act;
  if (act === 'quit') return quitLesson();
  if (act === 'play') return playFromBtn(a);
  if (act === 'continue') return nextExercise();
  if (act === 'showar') { const b = a.nextElementSibling; if (b) b.hidden = false; a.remove(); return; }
  if (lesson.checked) return;
  if (act === 'choose') {
    sfx.tap();
    lesson.sel = +a.dataset.i;
    $app.querySelectorAll('.choice').forEach(c => c.classList.toggle('sel', c === a));
    setCheckEnabled(true);
  } else if (act === 'pickword') {
    sfx.tap();
    lesson.sel = +a.dataset.i;
    $app.querySelectorAll('[data-act="pickword"]').forEach(c => c.classList.toggle('sel', c === a));
    $app.querySelectorAll('[data-act="pickword"]').forEach(c => c.style.borderColor = c === a ? 'var(--blue)' : '');
    document.getElementById('blank').textContent = ex.options[lesson.sel];
    setCheckEnabled(true);
  } else if (act === 'tile') {
    sfx.tap();
    const id = a.dataset.id;
    const line = document.getElementById('ansline');
    if (a.parentElement === line) {
      lesson.answer = lesson.answer.filter(x => x !== id);
      a.remove();
      $app.querySelector(`.bank [data-id="${id}"]`).classList.remove('used');
    } else {
      if (a.classList.contains('used')) return;
      lesson.answer.push(id);
      a.classList.add('used');
      const c = a.cloneNode(true); c.classList.remove('used');
      line.appendChild(c);
    }
    setCheckEnabled(lesson.answer.length > 0);
  } else if (act === 'm') {
    matchTap(a, ex);
  } else if (act === 'cantlisten') {
    stopRecitation();
    lesson.doneCount++;
    showFeedback(true, ex, 'No problem. We skipped this one.');
  } else if (act === 'check') {
    check(ex);
  }
}

function matchTap(a, ex) {
  const side = a.dataset.side;
  if (!lesson.matchSel || lesson.matchSel.dataset.side === side) {
    $app.querySelectorAll('.match .tile').forEach(t => t.classList.remove('sel'));
    a.classList.add('sel'); lesson.matchSel = a; sfx.tap();
    return;
  }
  const other = lesson.matchSel;
  lesson.matchSel = null;
  $app.querySelectorAll('.match .tile').forEach(t => t.classList.remove('sel'));
  if (other.dataset.id === a.dataset.id) {
    sfx.correct();
    [a, other].forEach(t => t.classList.add('matched'));
    lesson.matched.add(a.dataset.id);
    if (lesson.matched.size === ex.pairs.length) {
      lesson.doneCount++;
      const clean = !lesson.matchMiss;
      if (clean) { lesson.firstTry++; lesson.combo++; } else lesson.combo = 0;
      lesson.graded++;
      showFeedback(true, ex, clean ? 'All pairs matched!' : 'All pairs matched.');
    }
  } else {
    sfx.wrong(); lesson.matchMiss = true;
    [a, other].forEach(t => { t.classList.add('wrongt'); setTimeout(() => t.classList.remove('wrongt'), 400); });
  }
}

function correctText(ex) {
  switch (ex.type) {
    case 'mcq': return ex.options[ex.answer];
    case 'ar2en': return ex.verse.en;
    case 'meaning': return ex.answer;
    case 'next': return ex.answer.ar;
    case 'complete': return ex.word;
    case 'build': return ex.answer.join(' ');
    case 'order': return ex.answer.join('  ·  ');
    default: return ex.verse.ar;
  }
}

function check(ex) {
  let ok = false;
  switch (ex.type) {
    case 'mcq': ok = lesson.sel === ex.answer; break;
    case 'ar2en': case 'en2ar': case 'tr2ar': case 'listen': ok = ex.options[lesson.sel] === ex.verse; break;
    case 'next': case 'meaning': ok = ex.options[lesson.sel] === ex.answer; break;
    case 'complete': ok = ex.options[lesson.sel] === ex.word; break;
    case 'build': {
      const map = Object.fromEntries(ex.bank.map(w => [w.id, w.t]));
      ok = lesson.answer.map(id => map[id]).join(' ') === ex.answer.join(' ');
      break;
    }
    case 'order': {
      const map = Object.fromEntries(ex.items.map(w => [w.id, w.t]));
      ok = lesson.answer.length === ex.answer.length && lesson.answer.map(id => map[id]).join('|') === ex.answer.join('|');
      break;
    }
  }
  const first = !ex._retry;
  lesson.graded += first ? 1 : 0;
  // mark choices
  if (lesson.sel != null) {
    const btns = $app.querySelectorAll('.choice, [data-act="pickword"]');
    btns.forEach((b, i) => {
      const right = ex.type === 'mcq' ? i === ex.answer : (ex.type === 'next' || ex.type === 'meaning') ? ex.options[i] === ex.answer : ex.type === 'complete' ? ex.options[i] === ex.word : ex.options[i] === ex.verse;
      b.classList.remove('sel');
      if (right && ok) b.classList.add('right');
      if (i === lesson.sel && !ok) b.classList.add('wrong');
      b.disabled = true;
    });
  }
  $app.querySelectorAll('#ansline .tile').forEach(t => t.classList.add(ok ? 'right' : 'wrongt'));
  if (ok) {
    lesson.doneCount++;
    lesson.combo++;
    if (first) lesson.firstTry++;
    if (ex.key && (lesson.reviewMode || ex._retry)) clearMistake(ex.key);
  } else {
    lesson.combo = 0;
    if (ex.key) { if (!lesson.wrongKeys.has(ex.key)) addMistake(ex.key); lesson.wrongKeys.add(ex.key); }
    lesson.queue.push({ ...ex, _retry: true });
  }
  showFeedback(ok, ex);
}

const PRAISE = ['Excellent!', 'Great job!', 'Masha Allah!', 'Nicely done!', 'Correct!', 'Well done!'];

async function showFeedback(ok, ex, msg) {
  lesson.checked = true;
  ok ? sfx.correct() : sfx.wrong();
  const f = document.getElementById('footer');
  let proofV = null;
  if (ex.type === 'mcq') proofV = await refVerse(ex.ref);
  else if (ex.type === 'next') proofV = ex.answer;
  else if (ex.type === 'order' && ex.mode === 'phrases') proofV = ex.ref;
  else if (ex.verse) proofV = ex.verse;
  if (!lesson) return;
  const isAr = !['mcq', 'ar2en', 'match', 'meaning'].includes(ex.type) && !ex.plain && !msg;
  // Quiz answers are backed by the verse. For verse exercises, show the verse when wrong (unless it is very long or already the answer).
  const showProof = ex.type === 'mcq' ? !!ex.ref : ex.type === 'meaning' ? true : !ok && !['order', 'build', 'complete', 'next', 'en2ar', 'tr2ar', 'listen'].includes(ex.type);
  const meaning = !ok && ['order', 'build', 'complete', 'next', 'en2ar', 'tr2ar', 'listen'].includes(ex.type) && proofV && ex.mode !== 'verses' ? `<div style="margin-top:4px;font-weight:600">${esc(proofV.en.length > 160 ? proofV.en.slice(0, 160) + '...' : proofV.en)}</div>` : '';
  const proof = showProof && proofV && ex.type !== 'match' ? `<div class="proof"><div class="ref">${esc(refLabel(proofV))}</div>
      ${state.settings.showArabic ? `<div class="ar">${esc(proofV.ar)}</div>` : ''}<div>${esc(proofV.en)}</div></div>` : '';
  const note = ex.note ? `<div style="margin-top:6px">${esc(ex.note)}</div>` : '';
  f.className = `footer feedback ${ok ? 'ok' : 'bad'}`;
  f.innerHTML = `<div class="fb-head"><span class="fb-badge">${icon(ok ? 'check' : 'x')}</span>${ok ? (msg ? esc(msg) : PRAISE[Math.floor(Math.random() * PRAISE.length)]) : 'Not quite'}</div>
    <div class="fb-body">${ok ? '' : `Correct answer:${ex.type === 'order' ? (ex.plain ? `<ol style="margin:4px 0 0;padding-left:22px">${ex.answer.map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : `<ol style="margin:4px 0 0;padding-right:22px" dir="rtl">${ex.answer.map(t => `<li class="ar" style="font-size:21px;line-height:1.9">${esc(t)}</li>`).join('')}</ol>`) : `<div class="${isAr ? 'ar' : ''}" style="${isAr ? 'font-size:22px;line-height:2' : ''}">${esc(correctText(ex))}</div>`}${meaning}`}${note}${proof}</div>
    <button class="btn" data-act="continue">${ok ? 'Continue' : 'Got it'}</button>`;
  $app.querySelector('.progress > div').style.width = Math.max(3, (lesson.doneCount / lesson.total) * 100) + '%';
  const cb = $app.querySelector('.combo');
  if (cb) cb.innerHTML = lesson.combo >= 3 ? `${lesson.combo} ${icon('flame').replace('class="icon', 'style="width:16px;height:16px" class="icon')}` : '';
  f.querySelector('.btn').focus({ preventScroll: true });
}

function nextExercise() {
  stopRecitation();
  const ex = lesson.queue[lesson.idx];
  if (ex && (ex.type === 'teach' || ex.type === 'intro' || ex.type === 'card')) lesson.doneCount++;
  lesson.idx++;
  if (lesson.idx >= lesson.queue.length) return finish();
  renderExercise();
}

async function finish() {
  const L = lesson;
  const perfect = L.wrongKeys.size === 0 && !L.queue.some(e => e._retry);
  const xp = L.reviewMode ? 10 : L.isReplay ? 5 : 10 + (perfect ? 5 : 0);
  const res = finishLesson({ unitId: L.unitId, lessonIndex: L.li, xp, perfect, correct: L.firstTry, answered: L.graded, isReview: !!L.reviewMode });
  const secs = Math.round((Date.now() - L.start) / 1000);
  const acc = L.graded ? Math.round((L.firstTry / L.graded) * 100) : 100;
  sfx.done();
  const unitDone = !L.reviewMode && unitById(L.unitId) && (state.progress[L.unitId] || 0) >= lessonCount(unitById(L.unitId).unit) && !L.isReplay && L.li === lessonCount(unitById(L.unitId).unit) - 1;
  $app.innerHTML = `<div class="done-screen">
    ${trophyArt(perfect)}
    <h1>${unitDone ? 'Unit complete!' : perfect ? 'Perfect lesson!' : 'Lesson complete!'}</h1>
    ${unitDone ? `<p class="muted" style="font-weight:700;margin:-6px 0 0">You finished ${esc(unitById(L.unitId).unit.title)}. Masha Allah!</p>` : ''}
    <div class="boxes">
      <div class="box" style="--c:var(--gold)"><small>Total XP</small><div>${icon('bolt')}${xp}</div></div>
      <div class="box" style="--c:var(--green);animation-delay:.1s"><small>${acc >= 90 ? 'Amazing' : 'Accuracy'}</small><div>${icon('target')}${acc}%</div></div>
      <div class="box" style="--c:var(--blue);animation-delay:.2s"><small>Time</small><div>${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</div></div>
    </div>
    <button class="btn" id="done-next" style="margin-top:12px">Continue</button>
  </div>`;
  confetti();
  lesson = null;
  const back = () => exitLesson(L.reviewMode ? L.from : '#/learn');
  document.getElementById('done-next').onclick = () => {
    if (res.streakExtended) return streakScreen(res, back);
    back();
  };
}

function exitLesson(to = '#/learn') { if (location.hash === to) route(); else location.hash = to; }

function streakScreen(res, back) {
  const st = res.streak;
  const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const today = new Date();
  let week = '';
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today); d.setDate(today.getDate() - i);
    const hit = (state.days[dayKey(d)] || 0) > 0;
    week += `<div class="day ${hit ? 'hit' : ''} ${i === 0 ? 'today' : ''}"><i>${hit ? icon('check').replace('class="icon', 'style="width:18px;height:18px" class="icon') : ''}</i>${days[d.getDay()]}</div>`;
  }
  $app.innerHTML = `<div class="done-screen">
    <div style="color:var(--flame)" class="done-art">${icon('flame').replace('class="icon', 'style="width:150px;height:150px" class="icon')}</div>
    <h1 style="color:var(--flame);font-size:64px;line-height:1">${st}</h1>
    <h2 style="margin:0;color:var(--flame)">day streak!</h2>
    <p class="muted" style="font-weight:700;margin:0">${st === 1 ? 'Every journey starts with one step. Come back tomorrow!' : 'Consistency is beloved to Allah, even if it is small.'}</p>
    <div class="card" style="width:100%;max-width:400px"><div class="week">${week}</div></div>
    ${res.goalReached ? `<p style="font-weight:800;color:var(--gold-d);margin:0">Daily goal reached!</p>` : ''}
    <button class="btn" id="done-next">Continue</button>
  </div>`;
  document.getElementById('done-next').onclick = back;
}

function trophyArt(perfect) {
  return `<svg class="done-art" viewBox="0 0 160 160" aria-hidden="true">
    <circle cx="80" cy="80" r="74" fill="var(--gold-bg)"/>
    <g transform="translate(80 80)">
      ${[0, 45, 90, 135].map(a => `<rect x="-40" y="-40" width="80" height="80" rx="6" transform="rotate(${a})" fill="${perfect ? 'var(--gold)' : 'var(--green)'}" opacity=".18"/>`).join('')}
      <rect x="-30" y="-30" width="60" height="60" rx="8" fill="${perfect ? 'var(--gold)' : 'var(--green)'}"/>
      <rect x="-30" y="-30" width="60" height="60" rx="8" transform="rotate(45)" fill="${perfect ? 'var(--gold)' : 'var(--green)'}"/>
      <path d="M-15 0l10 10 20-22" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
    </g></svg>`;
}

function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas'); c.id = 'confetti';
  document.body.appendChild(c);
  const x = c.getContext('2d'); const dpr = devicePixelRatio || 1;
  c.width = innerWidth * dpr; c.height = innerHeight * dpr; x.scale(dpr, dpr);
  const cols = ['#12A37A', '#F2B33D', '#2F86DE', '#8B5CD6', '#E5484D'];
  const ps = Array.from({ length: 110 }, () => ({ x: innerWidth / 2, y: innerHeight / 3, vx: (Math.random() - .5) * 12, vy: Math.random() * -12 - 3, r: Math.random() * 6 + 4, c: cols[Math.floor(Math.random() * cols.length)], a: Math.random() * 6, va: (Math.random() - .5) * .3 }));
  let t = 0;
  (function f() {
    x.clearRect(0, 0, innerWidth, innerHeight);
    ps.forEach(p => { p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va;
      x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); });
    if (++t < 140) requestAnimationFrame(f); else c.remove();
  })();
}

if (location.search.includes('debug')) window.__ql = () => lesson;

// keyboard support for lessons (desktop)
document.addEventListener('keydown', e => {
  if (!lesson || $modal.innerHTML) return;
  if (e.key === 'Enter') {
    const b = $app.querySelector('[data-act="continue"]') || $app.querySelector('[data-act="check"]:not(:disabled)');
    if (b) { e.preventDefault(); b.click(); }
  } else if (/^[1-9]$/.test(e.key)) {
    const b = $app.querySelectorAll('[data-act="choose"], [data-act="pickword"]')[+e.key - 1];
    if (b && !b.disabled) b.click();
  }
});

// ---------- Read ----------
function renderReadList() {
  renderTabbar('read');
  const lr = state.lastRead;
  $app.innerHTML = `<div class="screen">
    <div class="h1">Read the Quran</div>
    ${lr ? `<a class="continue-card" href="#/read/${lr.s}/${lr.v}">${icon('bookmarkf')}<div><small>Continue reading</small><b>${esc(meta(lr.s).name)} · verse ${lr.v}</b></div></a>` : ''}
    <label class="search">${icon('search')}<input id="q" type="search" placeholder="Search surah name or number" autocomplete="off"></label>
    <div class="list" id="list"></div>
  </div>`;
  const list = document.getElementById('list');
  const draw = q => {
    q = q.trim().toLowerCase().replace(/[-' ]/g, '');
    list.innerHTML = allMeta().filter(m => !q || String(m.id) === q || (m.name + m.meaning).toLowerCase().replace(/[-' ]/g, '').includes(q)).map(m =>
      `<a class="row-item" href="#/read/${m.id}"><div class="n"><span>${m.id}</span></div>
        <div class="t"><b>${esc(m.name)}</b><small>${esc(m.meaning)} · ${m.count} verses</small></div>
        <div class="ar">${esc(m.ar)}</div></a>`).join('') || '<p class="muted center">No surah found.</p>';
  };
  draw('');
  document.getElementById('q').addEventListener('input', e => draw(e.target.value));
  $app.onclick = null;
}

async function renderReader(id, startVerse) {
  renderTabbar('read');
  if (!(id >= 1 && id <= 114)) { location.hash = '#/read'; return; }
  const m = meta(id);
  $app.innerHTML = `<div class="screen"><p class="muted center">Loading...</p></div>`;
  let verses;
  try { verses = await loadSurah(id); } catch (e) { $app.innerHTML = `<div class="screen"><p class="center">Could not load this surah. Check your connection.</p><a class="btn ghost" href="#/read">Back</a></div>`; return; }
  const S = state.settings;
  const draw = () => {
    $app.innerHTML = `<div class="screen">
      <header class="topbar"><a class="iconbtn" href="#/read" aria-label="Back">${icon('back')}</a>
        <b>${esc(m.name)}</b>
        <div style="display:flex">${id > 1 ? `<a class="iconbtn" href="#/read/${id - 1}" aria-label="Previous surah">${icon('back')}</a>` : ''}${id < 114 ? `<a class="iconbtn" href="#/read/${id + 1}" aria-label="Next surah">${icon('next')}</a>` : ''}</div>
      </header>
      <div class="reader-head"><div class="ar">${esc(m.ar)}</div><h2>${esc(m.name)}</h2>
        <div class="chips"><span class="chip">${esc(m.meaning)}</span><span class="chip">${m.count} verses</span><span class="chip">${m.type}</span></div></div>
      <div class="reader-tools">
        <button class="toggle" data-act="playall">${icon('play').replace('class="icon', 'style="width:14px;height:14px" class="icon')} Play all</button>
        <button class="toggle ${S.translit ? 'on' : ''}" data-act="t-tr">Transliteration</button>
        <button class="toggle ${S.translation ? 'on' : ''}" data-act="t-en">Translation</button>
        <button class="toggle" data-act="size" aria-label="Text size">Aa</button>
      </div>
      ${id !== 1 && id !== 9 ? `<div class="bismillah ar">${BISMILLAH}</div>` : ''}
      <div id="verses">${verses.map(v => `<div class="verse" id="v${v.v}" data-v="${v.v}">
        <div class="vbar"><span class="vnum">${id}:${v.v}</span><span class="sp"></span>
          <button class="mini" data-act="vplay" data-v="${v.v}" aria-label="Play verse ${v.v}">${icon(isPlaying(id, v.v) ? 'pause' : 'play')}</button>
          <button class="mini ${state.bookmarks.includes(id + ':' + v.v) ? 'on' : ''}" data-act="bm" data-v="${v.v}" aria-label="Bookmark">${icon(state.bookmarks.includes(id + ':' + v.v) ? 'bookmarkf' : 'bookmark')}</button></div>
        <div class="ar">${esc(v.ar)}</div>
        ${S.translit ? `<div class="tr">${esc(v.tr)}</div>` : ''}
        ${S.translation ? `<div class="en">${esc(v.en)}</div>` : ''}
      </div>`).join('')}</div>
      <p class="about center" style="margin-top:18px">English: Marmaduke Pickthall (1930)</p>
      ${id < 114 ? `<a class="btn ghost" href="#/read/${id + 1}" style="margin-top:8px">Next: ${esc(meta(id + 1).name)}</a>` : ''}
    </div>`;
    observe();
  };

  let playAll = false;
  const setPlayingUI = (cur) => {
    $app.querySelectorAll('.verse').forEach(el => {
      const on = cur && cur.s === id && +el.dataset.v === cur.v;
      el.classList.toggle('playing', on);
      const b = el.querySelector('[data-act="vplay"]'); if (b) b.innerHTML = icon(on ? 'pause' : 'play');
    });
    const pa = $app.querySelector('[data-act="playall"]');
    if (pa) { pa.classList.toggle('on', playAll); pa.innerHTML = `${icon(playAll ? 'pause' : 'play').replace('class="icon', 'style="width:14px;height:14px" class="icon')} ${playAll ? 'Stop' : 'Play all'}`; }
  };
  cleanup.push(onAudioChange(setPlayingUI));
  cleanup.push(() => { playAll = false; });

  async function playFrom(n) {
    playAll = true;
    for (let k = n; k <= verses.length && playAll; k++) {
      document.getElementById('v' + k)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const ok = await playVerse(id, k);
      if (!ok) { if (playAll && k === n) toast('Audio is not available right now.'); break; }
    }
    playAll = false; setPlayingUI(null);
  }

  let io;
  function observe() {
    io?.disconnect();
    let t;
    io = new IntersectionObserver(entries => {
      const vis = entries.filter(e => e.isIntersecting).map(e => +e.target.dataset.v);
      if (!vis.length) return;
      clearTimeout(t);
      t = setTimeout(() => { state.lastRead = { s: id, v: Math.min(...vis) }; save(); }, 600);
    }, { rootMargin: '-30% 0px -60% 0px' });
    $app.querySelectorAll('.verse').forEach(el => io.observe(el));
  }
  cleanup.push(() => io?.disconnect());

  $app.onclick = e => {
    const a = e.target.closest('[data-act]'); if (!a) return;
    const act = a.dataset.act;
    if (act === 'vplay') {
      const n = +a.dataset.v;
      if (isPlaying(id, n)) { playAll = false; stopRecitation(); }
      else { playAll = false; playVerse(id, n).then(ok => { if (!ok && !isPlaying(id, n)) {} }); state.lastRead = { s: id, v: n }; save(); }
    } else if (act === 'playall') {
      if (playAll) { playAll = false; stopRecitation(); setPlayingUI(null); }
      else playFrom(state.lastRead && state.lastRead.s === id ? state.lastRead.v : 1);
    } else if (act === 'bm') {
      const k = id + ':' + a.dataset.v;
      const i = state.bookmarks.indexOf(k);
      i >= 0 ? state.bookmarks.splice(i, 1) : state.bookmarks.push(k);
      save();
      a.classList.toggle('on', i < 0); a.innerHTML = icon(i < 0 ? 'bookmarkf' : 'bookmark');
      toast(i < 0 ? 'Bookmarked' : 'Bookmark removed');
    } else if (act === 't-tr') { S.translit = !S.translit; save(); keepPos(draw); }
    else if (act === 't-en') { S.translation = !S.translation; save(); keepPos(draw); }
    else if (act === 'size') {
      const sizes = [0.85, 1, 1.2, 1.4];
      S.arabicScale = sizes[(sizes.indexOf(S.arabicScale) + 1) % sizes.length] || 1;
      save(); applySettings(); toast(`Arabic size ${Math.round(S.arabicScale * 100)}%`);
    }
  };
  function keepPos(fn) {
    const top = [...$app.querySelectorAll('.verse')].find(el => el.getBoundingClientRect().bottom > 80);
    fn();
    if (top) document.getElementById(top.id)?.scrollIntoView({ block: 'start' });
  }
  draw();
  if (startVerse) requestAnimationFrame(() => document.getElementById('v' + startVerse)?.scrollIntoView({ block: 'start' }));
  else { state.lastRead = { s: id, v: 1 }; save(); }
}

// ---------- Practice (review) ----------
const VOD = ['2:255', '1:5', '94:5', '94:6', '2:286', '13:28', '65:3', '3:139', '39:53', '2:152', '20:114', '49:13', '17:80', '2:186', '29:69', '93:5', '55:13', '103:2', '112:1', '8:46', '2:45', '16:97', '3:8', '7:23', '25:74', '59:22', '57:4', '50:16', '64:16', '18:10'];

async function renderReview() {
  renderTabbar('review');
  const learned = learnedUnits().length;
  const mcount = Object.keys(state.mistakes).length;
  const ref = VOD[Math.floor(Date.now() / 864e5) % VOD.length];
  $app.innerHTML = `<div class="screen">
    ${topbar()}
    <div class="h1">Practice</div>
    <div class="list">
      <button class="card big-card" data-act="rev" data-mode="mix" ${learned ? '' : 'disabled style="opacity:.6"'}>
        <div class="art" style="background:var(--green-bg);color:var(--green)">${icon('refresh')}</div>
        <div><h3>Quick review</h3><p>${learned ? 'Mixed questions from what you learned · +10 XP' : 'Finish your first lesson to unlock'}</p></div></button>
      <button class="card big-card" data-act="rev" data-mode="mistakes" ${mcount ? '' : 'disabled style="opacity:.6"'}>
        <div class="art" style="background:var(--red-bg);color:var(--red)">${icon('target')}</div>
        <div><h3>Fix your mistakes</h3><p>${mcount ? `${mcount} item${mcount > 1 ? 's' : ''} to practice again` : 'No mistakes saved. Keep it up!'}</p></div></button>
    </div>
    <div class="sect-title">Verse of the day</div>
    <div class="card vod" id="vod"><p class="muted center">Loading...</p></div>
    <div class="sect-title">Bookmarks</div>
    <div class="list">${state.bookmarks.length ? state.bookmarks.slice().reverse().map(k => {
      const [s, v] = k.split(':');
      return `<a class="row-item" href="#/read/${s}/${v}"><div class="n"><span>${icon('bookmarkf').replace('class="icon', 'style="width:16px;height:16px" class="icon')}</span></div><div class="t"><b>${esc(meta(+s).name)}</b><small>Verse ${v}</small></div><div class="ar" style="font-size:18px">${esc(meta(+s).ar)}</div></a>`;
    }).join('') : '<p class="muted" style="font-weight:600">Tap the bookmark icon next to any verse in the Read tab to save it here.</p>'}</div>
  </div>`;
  $app.onclick = e => {
    const a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'rev') startLesson(null, 0, a.dataset.mode);
    else if (a.dataset.act === 'vplay') playFromBtn(a);
    else if (a.dataset.act === 'play') playFromBtn(a);
    else if (a.dataset.act === 'streak-info') streakInfo();
    else if (a.dataset.act === 'xp-info') xpInfo();
  };
  try {
    const v = await refVerse(ref);
    const el = document.getElementById('vod');
    if (el) el.innerHTML = `<div class="ar">${esc(v.ar)}</div><div class="en">${esc(v.en)}</div>
      <small>${esc(refLabel(v))}</small>
      <div class="row" style="display:flex;justify-content:center;gap:10px;margin-top:10px">${speaker(v)}<a class="btn ghost small" href="#/read/${v.s}/${v.v}">Read in context</a></div>`;
  } catch (e) { const el = document.getElementById('vod'); if (el) el.innerHTML = '<p class="muted center">Could not load.</p>'; }
}

// ---------- Profile ----------
function badgesList() {
  const unitDone = id => { const r = unitById(id); return (state.progress[id] || 0) >= lessonCount(r.unit); };
  const secDone = id => { const sec = COURSE.find(x => x.id === id); return !!sec && sec.units.every(u => unitDone(u.id)); };
  return [
    ['First step', 'Finish your first lesson', state.lessonsDone >= 1, 'star'],
    ['On fire', 'Reach a 3 day streak', state.bestStreak >= 3, 'flame'],
    ['Steadfast', 'Reach a 7 day streak', state.bestStreak >= 7, 'flame'],
    ['The basics', 'Complete "Islam in a Nutshell"', secDone('s0'), 'star'],
    ['The Opening', 'Complete Al-Fatihah', unitDone('u1'), 'open'],
    ['Perfectionist', '5 perfect lessons', state.perfectLessons >= 5, 'target'],
    ['Key Surahs', 'Complete "Key Surahs, Explained"', secDone('s1'), 'trophy'],
    ['Short Surahs', 'Complete "Short Surahs, Explained"', secDone('s2'), 'trophy'],
    ['Treasures', 'Complete "Treasures"', secDone('s3'), 'crown'],
    ['Living Islam', 'Complete "Living Islam"', secDone('s4'), 'heart'],
    ['Dedicated', 'Earn 500 XP', state.xp >= 500, 'bolt'],
  ];
}

function renderProfile() {
  renderTabbar('profile');
  const S = state.settings;
  let verses = 0;
  for (const sec of COURSE) for (const u of sec.units) if (u.kind === 'surah' && (state.progress[u.id] || 0) > 0)
    verses += u.verses ? u.verses.length : u.range ? u.range[1] - u.range[0] + 1 : meta(u.surah).count;
  const acc = state.answered ? Math.round(state.correct / state.answered * 100) + '%' : '-';
  const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  let week = '';
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const hit = (state.days[dayKey(d)] || 0) > 0;
    week += `<div class="day ${hit ? 'hit' : ''} ${i === 0 ? 'today' : ''}"><i>${hit ? icon('check').replace('class="icon', 'style="width:18px;height:18px" class="icon') : ''}</i>${days[d.getDay()]}</div>`;
  }
  const stat = (ic, color, val, label) => `<div class="card stat-card"><span style="color:${color}">${icon(ic)}</span><div><b>${val}</b><small>${label}</small></div></div>`;
  const sw = (key, label) => `<div class="setting"><span>${label}</span><button class="switch ${S[key] ? 'on' : ''}" data-act="sw" data-k="${key}" role="switch" aria-checked="${!!S[key]}" aria-label="${label}"></button></div>`;
  $app.innerHTML = `<div class="screen">
    <div style="display:flex;align-items:center;gap:14px;margin:8px 0 4px">
      <div style="width:72px;height:72px;border-radius:50%;background:var(--green);color:#fff;display:grid;place-items:center;font-size:32px;font-weight:900;box-shadow:0 4px 0 var(--green-d)">${esc((state.name || 'Q')[0].toUpperCase())}</div>
      <div style="flex:1"><div class="h1" style="margin:0">${esc(state.name || 'Learner')}</div><button class="link" style="padding:0" data-act="name">Edit name</button></div>
    </div>
    <div class="sect-title">Statistics</div>
    <div class="stat-grid">
      ${stat('flame', 'var(--flame)', currentStreak(), 'Day streak')}
      ${stat('bolt', 'var(--gold)', state.xp, 'Total XP')}
      ${stat('open', 'var(--green)', verses, 'Verses explored')}
      ${stat('target', 'var(--blue)', acc, 'Accuracy')}
      ${stat('check', 'var(--purple)', state.lessonsDone, 'Lessons')}
      ${stat('trophy', 'var(--gold-d)', state.bestStreak, 'Best streak')}
    </div>
    <div class="sect-title">This week</div>
    <div class="card"><div class="week">${week}</div></div>
    <div class="sect-title">Achievements</div>
    <div class="badges">${badgesList().map(([n, d, on, ic]) => `<div class="card badge ${on ? '' : 'off'}"><div class="medal">${icon(ic)}</div><b>${n}</b><small>${d}</small></div>`).join('')}</div>
    <div class="sect-title">Settings</div>
    <div class="card" style="padding:4px 16px">
      <div class="setting"><span>Daily goal</span><div class="seg">${[10, 20, 30, 50].map(g => `<button class="${state.goal === g ? 'on' : ''}" data-act="goal" data-g="${g}">${g}</button>`).join('')}</div></div>
      <div class="setting"><span>Arabic size</span><div class="seg">${[[0.85, 'S'], [1, 'M'], [1.2, 'L'], [1.4, 'XL']].map(([x, l]) => `<button class="${S.arabicScale === x ? 'on' : ''}" data-act="size" data-x="${x}">${l}</button>`).join('')}</div></div>
      ${sw('showArabic', 'Show Arabic in lessons')}
      ${sw('translit', 'Show transliteration')}
      ${sw('autoplay', 'Auto-play recitation in lessons')}
      ${sw('sound', 'Sound effects')}
    </div>
    <div class="sect-title">Your data</div>
    <div class="card" style="display:flex;flex-direction:column;gap:12px">
      <p class="about" style="margin:0">Your progress is saved only on this device. Make a backup to move it to another phone.</p>
      <button class="btn ghost" data-act="export">Download backup</button>
      <label class="btn ghost" style="cursor:pointer">Restore backup<input type="file" accept="application/json,.json" id="imp" hidden></label>
      <button class="link" style="color:var(--red)" data-act="reset">Reset all progress</button>
    </div>
    <div class="sect-title">About</div>
    <div class="card about">
      <p style="margin-top:0"><b style="color:var(--ink)">Quranic Learning is free forever.</b> No ads, no subscriptions, no account. Understanding Islam should be open to everyone.</p>
      <p>Lessons explain the meaning in plain English, following mainstream scholarship. The plain-English lines are simple explanations of the meaning; the classic translation is by Pickthall. Neither replaces the Arabic Quran, and for deeper questions a knowledgeable teacher or imam is the best guide.</p>
      <p style="margin-bottom:0">Sources: Arabic Uthmani text from the Noble Quran Encyclopedia and transliteration from Tanzil.net, via the quran-json project (CC BY 4.0). English translation by Marmaduke Pickthall (1930, public domain). Recitation by Mishary Rashid Alafasy, streamed from EveryAyah.com. Fonts: Amiri Quran and Nunito (SIL Open Font License).</p>
    </div>
  </div>`;
  $app.onclick = e => {
    const a = e.target.closest('[data-act]'); if (!a) return;
    const act = a.dataset.act;
    if (act === 'sw') { S[a.dataset.k] = !S[a.dataset.k]; save(); a.classList.toggle('on'); a.setAttribute('aria-checked', S[a.dataset.k]); }
    else if (act === 'goal') { state.goal = +a.dataset.g; save(); renderProfile(); }
    else if (act === 'size') { S.arabicScale = +a.dataset.x; save(); applySettings(); renderProfile(); }
    else if (act === 'name') {
      modal({ title: 'Your name', html: `<input class="name-input" id="nm2" maxlength="30" value="${esc(state.name)}" placeholder="Your name">`,
        buttons: [{ label: 'Save', onClick: () => {} }] });
      const inp = document.getElementById('nm2'); inp.focus();
      const saveName = () => { state.name = inp.value.trim(); save(); };
      inp.addEventListener('input', saveName);
      $modal.querySelector('[data-mb]').addEventListener('click', () => { saveName(); renderProfile(); });
    }
    else if (act === 'export') {
      const blob = new Blob([exportProgress()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const l = document.createElement('a'); l.href = url; l.download = `quranic-learning-backup-${dayKey()}.json`;
      document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    else if (act === 'reset') {
      modal({ title: 'Reset everything?', text: 'This deletes your XP, streak and progress on this device. This cannot be undone.',
        buttons: [{ label: 'Cancel' }, { label: 'Yes, reset', cls: 'red', onClick: resetAll }] });
    }
  };
  document.getElementById('imp').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try { importProgress(await f.text()); } catch (err) { toast('That file is not a valid backup.'); }
  });
}

// ---------- Boot ----------
async function boot() {
  applySettings();
  try { await loadMeta(); } catch (e) {
    $app.innerHTML = '<div class="screen center"><p>Could not load the app data. Please check your connection and reload.</p></div>';
    return;
  }
  window.addEventListener('hashchange', () => {
    if (lesson && location.hash !== '#/lesson') { lesson = null; }
    if (location.hash === '#/lesson' && lesson) return;
    route();
  });
  route();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}
boot();

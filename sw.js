// Offline support. App code: network first (so updates arrive), cache as fallback.
// Quran data, fonts and icons: cache first (they never change).
// Progress lives in localStorage and is never touched by updates.
const VERSION = 'v2';
const SHELL = `shell-${VERSION}`;
const DATA = 'data-v1';

const SHELL_FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/content.js', 'js/learn.js', 'js/engine.js', 'js/data.js', 'js/audio.js', 'js/store.js', 'js/icons.js',
  'icons/icon-192.png', 'icons/icon-512.png',
  'fonts/amiri-quran.woff2', 'fonts/nunito-400.woff2', 'fonts/nunito-600.woff2', 'fonts/nunito-700.woff2', 'fonts/nunito-800.woff2', 'fonts/nunito-900.woff2',
  'data/meta.json',
];
// Surahs used in the course, so lessons work offline
const COURSE_SURAHS = [1, 2, 96, 97, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const shell = await caches.open(SHELL);
    await shell.addAll(SHELL_FILES);
    const data = await caches.open(DATA);
    await Promise.all(COURSE_SURAHS.map(n => data.add(`data/s/${n}.json`).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('shell-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // audio etc. go straight to the network
  const isData = /\/(data|fonts|icons)\//.test(url.pathname);
  if (isData) {
    e.respondWith((async () => {
      const cached = await caches.match(e.request, { ignoreSearch: true });
      if (cached) return cached;
      const res = await fetch(e.request);
      if (res.ok) (await caches.open(DATA)).put(e.request, res.clone());
      return res;
    })());
  } else {
    e.respondWith((async () => {
      try {
        const res = await fetch(e.request);
        if (res.ok) (await caches.open(SHELL)).put(e.request, res.clone());
        return res;
      } catch (err) {
        return (await caches.match(e.request, { ignoreSearch: true })) || caches.match('index.html');
      }
    })());
  }
});

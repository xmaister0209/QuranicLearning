# Quranic Learning

Learn the Quran step by step with short, playful lessons, like Duolingo. **Free forever. No ads, no account, no subscription.**

Live app: https://xmaister0209.github.io/QuranicLearning/

## What's inside

- **Learning path** with 3 sections and 19 units: Quran Basics, Al-Fatihah, the short surahs of Juz Amma, Al-Qadr, the first revelation (Al-'Alaq 1-5), Ayat al-Kursi with the end of Al-Baqarah, and Prophets in the Quran.
- **Lessons** in each surah unit: Learn, Practice, Build, Master.
- **Exercise types**: meet a new verse with audio, meaning quiz, find the Arabic, listen and choose, what comes next, fill the missing word, build the verse from word tiles, put verses or phrases in order, match pairs, and fact quizzes.
- **Quran-backed answers**: every quiz answer shows the verse it comes from (Arabic and translation).
- Mistakes come back at the end of a lesson and in **Fix your mistakes**.
- **XP, daily goal, streaks, achievements**, confetti.
- **Reader** for all 114 surahs with recitation per verse, play all, bookmarks, continue reading, transliteration and translation toggles, adjustable Arabic size.
- Works offline once opened (PWA). Add it to your home screen: in Safari tap Share > Add to Home Screen.
- Light and dark mode follow the phone setting.

## Your data

Progress is stored only in the browser on your device (`localStorage`). App updates never touch it. Profile > Download backup lets you move it to another device.

## Sources and credits

- Arabic Uthmani text: The Noble Quran Encyclopedia (quranenc.com), transliteration: Tanzil.net, both via [quran-json](https://github.com/risan/quran-json) (CC BY 4.0).
- English translation: Marmaduke Pickthall, *The Meaning of the Glorious Koran* (1930), public domain. The translation is a translation of the meaning, not the Quran itself.
- Recitation: Mishary Rashid Alafasy, streamed from EveryAyah.com (fallback: Islamic Network CDN).
- Fonts: Amiri Quran and Nunito, SIL Open Font License (see `fonts/`).

## Structure

```
index.html            app shell
css/app.css           all styling
js/app.js             screens: onboarding, path, lesson player, reader, practice, profile
js/engine.js          builds lessons and exercises from the Quran data
js/content.js         course layout and hand-written questions (each tied to a verse)
js/store.js           progress, streaks, XP (localStorage)
js/data.js            loads data/meta.json and data/s/<surah>.json
js/audio.js           recitation + sound effects
sw.js                 offline cache
data/                 Quran text: [arabic, transliteration, english] per verse
```

No build step. To run locally: `python3 -m http.server` in this folder and open http://localhost:8000.

To add a unit, add it to `COURSE` in `js/content.js` (and optional questions in `INSIGHTS`). Lessons are generated automatically from the verses.

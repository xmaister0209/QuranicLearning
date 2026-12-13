# Quranic Learning

Discover Islam and the meaning of the Quran with short, playful lessons, like Duolingo. Everything is explained in plain English first, then you answer questions. **No Arabic needed. Free forever. No ads, no account, no subscription.**

Live app: https://xmaister0209.github.io/QuranicLearning/

## What's inside

- **Learning path** with 5 sections and 25 units:
  - **Islam in a Nutshell:** what Islam is and the six beliefs, the Five Pillars, the life of the Prophet ﷺ, Quran basics.
  - **Key Surahs, Explained** and **Short Surahs, Explained:** Al-Fatihah, Al-Ikhlas, Al-Falaq, An-Nas and the short surahs of Juz Amma.
  - **Treasures:** Al-Qadr, the first revelation, Ayat al-Kursi with the end of Al-Baqarah, and Prophets in the Quran.
  - **Living Islam:** how Muslims pray, Ramadan and Eid, character and manners.
- **Understand first, then answer:** topic lessons start with short explanation cards; surah lessons explain what the surah is about and its background, then show every verse in plain modern English next to the classic translation.
- **Exercise types:** "what does this verse say", "what does this translation mean", putting a surah's ideas in order, and fact quizzes. No exercise requires reading or memorising Arabic.
- **Quran-backed answers:** quiz answers show the verse they come from.
- Arabic and recitation stay available as an option (Show Arabic button, or turn on "Show Arabic in lessons" in Profile).
- Mistakes come back at the end of a lesson and in **Fix your mistakes**.
- **XP, daily goal, streaks, achievements**, confetti.
- **Reader** for all 114 surahs with recitation per verse, bookmarks, transliteration and translation toggles.
- Works offline once opened (PWA). Add it to your home screen: in Safari tap Share > Add to Home Screen.
- Light and dark mode follow the phone setting.

## Your data

Progress is stored only in the browser on your device (`localStorage`). App updates never touch it. Profile > Download backup lets you move it to another device.

## Sources and credits

- Arabic Uthmani text: The Noble Quran Encyclopedia (quranenc.com), transliteration: Tanzil.net, both via [quran-json](https://github.com/risan/quran-json) (CC BY 4.0).
- English translation: Marmaduke Pickthall, *The Meaning of the Glorious Koran* (1930), public domain. The translation is a translation of the meaning, not the Quran itself.
- Plain-English verse explanations and topic lessons: written for this app, following mainstream scholarship. Hadith sources are named where used.
- Recitation: Mishary Rashid Alafasy, streamed from EveryAyah.com (fallback: Islamic Network CDN).
- Fonts: Amiri Quran and Nunito, SIL Open Font License (see `fonts/`).

## Structure

```
index.html            app shell
css/app.css           all styling
js/app.js             screens: onboarding, path, lesson player, reader, practice, profile
js/engine.js          builds lessons and exercises from the Quran data
js/content.js         course layout and hand-written questions (each tied to a verse)
js/learn.js           explanations: surah summaries, plain-English verses, explanation cards, topic questions
js/store.js           progress, streaks, XP (localStorage)
js/data.js            loads data/meta.json and data/s/<surah>.json
js/audio.js           recitation + sound effects
sw.js                 offline cache
data/                 Quran text: [arabic, transliteration, english] per verse
```

No build step. To run locally: `python3 -m http.server` in this folder and open http://localhost:8000.

To add a unit, add it to `COURSE` in `js/content.js` (and optional questions in `INSIGHTS`). Lessons are generated automatically from the verses.

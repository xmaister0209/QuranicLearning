import { NEW_FACTS } from './learn.js';
// Course content for Quranic Learning.
// Hand-written questions: the first option is always the correct one (options are shuffled at runtime).
// "ref" points to a verse (surah:verse). The app shows that verse's Arabic and translation as proof after answering.

export const FACTS = {
  basics1: [
    { q: 'How many surahs (chapters) are in the Quran?', o: ['114', '99', '120', '30'], note: 'The Quran has 114 surahs, from Al-Fatihah to An-Nas.' },
    { q: 'Which surah opens the Quran?', o: ['Al-Fatihah', 'Al-Baqarah', 'Al-Ikhlas', "Al-'Alaq"], ref: '1:1', note: 'Al-Fatihah means "The Opening".' },
    { q: 'In which language was the Quran revealed?', o: ['Arabic', 'Aramaic', 'Hebrew', 'Persian'], ref: '12:2' },
    { q: 'Which angel brought the revelation to the Prophet ﷺ?', o: ['Jibril (Gabriel)', 'Mika\'il (Michael)', 'Israfil', 'Malik'], ref: '2:97' },
    { q: 'In which month was the Quran first revealed?', o: ['Ramadan', 'Muharram', 'Rajab', "Dhul-Hijjah"], ref: '2:185' },
    { q: 'What was the first word revealed to the Prophet ﷺ?', o: ['Iqra (Read)', 'Qul (Say)', 'Bismillah', 'Alhamdulillah'], ref: '96:1', note: 'The first verses revealed were the opening of Surah Al-\'Alaq.' },
    { q: 'On which night was the Quran sent down?', o: ['Laylat al-Qadr', 'The night of Eid', 'The night of the Isra', 'The first night of Muharram'], ref: '97:1' },
    { q: 'Where was the Prophet ﷺ when the first revelation came?', o: ['The cave of Hira', 'The cave of Thawr', 'The Kaaba', 'Mount Arafat'], note: 'He used to retreat to the cave of Hira, on a mountain near Makkah.' },
  ],
  basics2: [
    { q: 'What does the word "Quran" mean?', o: ['The recitation', 'The law', 'The light', 'The scroll'], note: 'Quran comes from the Arabic root q-r-a, "to read / recite".' },
    { q: 'Into how many parts (juz) is the Quran divided for reading?', o: ['30', '7', '60', '114'], note: 'Many people read one juz a day to finish the Quran in a month.' },
    { q: 'Which is the longest surah?', o: ['Al-Baqarah', 'Al-Imran', 'An-Nisa', 'Yusuf'], ref: '2:2', note: 'Al-Baqarah has 286 verses.' },
    { q: 'Which surah is the shortest by number of words?', o: ['Al-Kawthar', 'Al-Ikhlas', 'Al-Fatihah', 'An-Nas'], ref: '108:1', note: 'Al-Kawthar has only 3 short verses.' },
    { q: 'Which surah does NOT begin with "Bismillah"?', o: ['At-Tawbah', 'Al-Baqarah', 'Yusuf', 'Al-Fatihah'], ref: '9:1', note: 'Surah 9 is the only surah without Bismillah at its start.' },
    { q: 'Which surah contains "Bismillah" twice?', o: ['An-Naml', 'Maryam', 'Ya-Sin', 'Al-Kahf'], ref: '27:30', note: 'Once at its start, and once inside a letter from Prophet Sulayman.' },
    { q: 'Who is the only woman mentioned by name in the Quran?', o: ['Maryam (Mary)', 'Khadijah', 'Hawwa (Eve)', 'Asiyah'], ref: '19:16', note: 'A whole surah, Surah 19, carries her name.' },
    { q: 'Who promised to protect the Quran?', o: ['Allah Himself', 'The angels', 'The scholars', 'The caliphs'], ref: '15:9' },
    { q: 'About how many years did the revelation of the Quran take?', o: ['About 23 years', 'About 3 years', 'About 40 years', 'One night'], note: 'From the first revelation in Makkah until shortly before the Prophet\'s ﷺ passing.' },
    { q: 'What should you do before reciting the Quran?', o: ['Seek refuge in Allah from Satan', 'Face the north', 'Recite it silently', 'Wait for sunset'], ref: '16:98', note: 'This is why we say "A\'udhu billahi min ash-shaytan ir-rajim".' },
    { q: 'How does Allah describe the Quran in Surah Al-Qamar?', o: ['Easy to remember', 'Hard to understand', 'Only for scholars', 'Only for the Arabs'], ref: '54:17' },
    { q: 'How many verses does the Quran have in the common (Kufan) count?', o: ['6,236', '6,666', '5,000', '7,777'], note: 'You may hear "6,666", but the standard count used in most printed copies is 6,236.' },
  ],
  prophets1: [
    { q: 'Which prophet was swallowed by a big fish?', o: ['Yunus (Jonah)', 'Nuh (Noah)', 'Musa (Moses)', 'Ayyub (Job)'], ref: '37:142' },
    { q: 'Which prophet was put into a well by his brothers?', o: ['Yusuf (Joseph)', 'Yaqub (Jacob)', 'Ismail (Ishmael)', 'Harun (Aaron)'], ref: '12:15' },
    { q: 'For which prophet did Allah make the fire cool and peaceful?', o: ['Ibrahim (Abraham)', 'Musa (Moses)', 'Isa (Jesus)', 'Lut (Lot)'], ref: '21:69' },
    { q: 'Which prophet was told to build a ship?', o: ['Nuh (Noah)', 'Yunus (Jonah)', 'Sulayman (Solomon)', 'Hud'], ref: '11:37' },
    { q: 'Whose staff turned into a serpent?', o: ['Musa (Moses)', 'Harun (Aaron)', 'Dawud (David)', 'Shu\'ayb'], ref: '7:107' },
    { q: 'Which prophet heard an ant speak and smiled?', o: ['Sulayman (Solomon)', 'Dawud (David)', 'Ibrahim (Abraham)', 'Idris'], ref: '27:19' },
    { q: 'Which prophet spoke as a baby in the cradle?', o: ['Isa (Jesus)', 'Yahya (John)', 'Musa (Moses)', 'Ishaq (Isaac)'], ref: '19:30' },
    { q: 'Which prophet was given the Psalms (Zabur)?', o: ['Dawud (David)', 'Sulayman (Solomon)', 'Musa (Moses)', 'Isa (Jesus)'], ref: '4:163' },
    { q: 'Whose mother placed him in a basket on the river?', o: ['Musa (Moses)', 'Yusuf (Joseph)', 'Isa (Jesus)', 'Ismail (Ishmael)'], ref: '28:7' },
    { q: 'Which prophet saw eleven stars, the sun and the moon bowing to him in a dream?', o: ['Yusuf (Joseph)', 'Ibrahim (Abraham)', 'Yaqub (Jacob)', 'Muhammad ﷺ'], ref: '12:4' },
  ],
  prophets2: [
    { q: 'Which prophet is called "the Seal of the Prophets"?', o: ['Muhammad ﷺ', 'Isa (Jesus)', 'Musa (Moses)', 'Ibrahim (Abraham)'], ref: '33:40' },
    { q: 'Which two prophets raised the foundations of the Kaaba?', o: ['Ibrahim and Ismail', 'Musa and Harun', 'Dawud and Sulayman', 'Zakariyya and Yahya'], ref: '2:127' },
    { q: 'Prophet Zakariyya was given good news of a son. What was his name?', o: ['Yahya (John)', 'Isa (Jesus)', 'Ishaq (Isaac)', 'Yusuf (Joseph)'], ref: '19:7' },
    { q: 'Which prophet was sent to the people of Thamud with a she-camel as a sign?', o: ['Salih', 'Hud', 'Shu\'ayb', 'Lut (Lot)'], ref: '7:73' },
    { q: 'Which prophet was sent to the people of \'Ad?', o: ['Hud', 'Salih', 'Nuh (Noah)', 'Idris'], ref: '7:65' },
    { q: 'Which prophet was praised as patient and steadfast through great hardship?', o: ['Ayyub (Job)', 'Yunus (Jonah)', 'Lut (Lot)', 'Hud'], ref: '38:44' },
    { q: 'Which prophet struck the sea with his staff so it split apart?', o: ['Musa (Moses)', 'Nuh (Noah)', 'Ibrahim (Abraham)', 'Yunus (Jonah)'], ref: '26:63' },
    { q: 'Allah taught Adam something and then showed it to the angels. What was it?', o: ['The names of all things', 'How to build a house', 'How to pray', 'The stars'], ref: '2:31' },
    { q: 'The creation of Isa (Jesus) without a father is compared to the creation of whom?', o: ['Adam', 'Hawwa (Eve)', 'Yahya (John)', 'The angels'], ref: '3:59' },
    { q: 'What was Prophet Yunus\' famous prayer in the darkness?', o: ['There is no god but You, glory be to You', 'Our Lord, give us good in this world', 'My Lord, increase me in knowledge', 'Lord of the worlds, accept from us'], ref: '21:87' },
    { q: 'Which prophet is mentioned by name the most in the Quran?', o: ['Musa (Moses)', 'Ibrahim (Abraham)', 'Isa (Jesus)', 'Nuh (Noah)'], note: 'Musa is named more than 130 times.' },
  ],
};

Object.assign(FACTS, NEW_FACTS);

// Insight questions for each surah unit (used in the "Master" lesson)
export const INSIGHTS = {
  1: [
    { q: 'Al-Fatihah is also known as...', o: ['Umm al-Kitab (Mother of the Book)', 'Qalb al-Quran (Heart of the Quran)', 'Ayat al-Kursi', 'Al-Mu\'awwidhatayn'], note: 'It sums up the whole message of the Quran.' },
    { q: 'Which verse is described as "seven of the oft-repeated"?', o: ['Al-Fatihah, recited in every prayer', 'Al-Ikhlas', 'Ayat al-Kursi', 'The last verses of Al-Baqarah'], ref: '15:87', note: 'Most scholars explain "the seven oft-repeated" as the 7 verses of Al-Fatihah.' },
    { q: 'In verse 5, whom do we worship and ask for help?', o: ['Allah alone', 'The prophets', 'The angels', 'Our ancestors'], ref: '1:5' },
    { q: 'What do we ask for in verse 6?', o: ['To be guided to the straight path', 'Wealth and health', 'Rain', 'Victory in battle'], ref: '1:6' },
  ],
  112: [
    { q: 'What is the main theme of Al-Ikhlas?', o: ['The Oneness of Allah', 'The Day of Judgment', 'The story of a prophet', 'The rules of fasting'] },
    { q: 'According to verse 3, Allah...', o: ['neither begets nor was begotten', 'has a son', 'was created', 'has partners'], ref: '112:3' },
    { q: 'The Prophet ﷺ said Al-Ikhlas is equal to...', o: ['a third of the Quran', 'half of the Quran', 'the whole Quran', 'one juz'], note: 'Reported in Sahih al-Bukhari (5013).' },
  ],
  113: [
    { q: 'Al-Falaq and An-Nas are known together as...', o: ['Al-Mu\'awwidhatayn (the two surahs of refuge)', 'The twin openings', 'The seven oft-repeated', 'The Makkan pair'] },
    { q: 'In Al-Falaq, we seek refuge in the Lord of...', o: ['the daybreak', 'the night', 'mankind', 'the heavens'], ref: '113:1' },
    { q: 'Verse 4 seeks protection from the evil of...', o: ['witchcraft (those who blow on knots)', 'hunger', 'storms', 'wild animals'], ref: '113:4' },
  ],
  114: [
    { q: 'An-Nas describes Allah with three names. Which is NOT one of them?', o: ['Creator of mankind', 'Lord of mankind', 'King of mankind', 'God of mankind'], ref: '114:3' },
    { q: 'An-Nas asks for protection from...', o: ['the sneaking whisperer', 'the evil eye only', 'enemies in war', 'illness'], ref: '114:4' },
    { q: 'Where does the whisperer whisper?', o: ['Into the hearts (chests) of people', 'Into the ears of animals', 'In the markets', 'In the mosques only'], ref: '114:5' },
  ],
  108: [
    { q: 'What did Allah give the Prophet ﷺ in Al-Kawthar?', o: ['Al-Kawthar (abundance)', 'A kingdom', 'A ship', 'A staff'], ref: '108:1', note: 'In hadith, Al-Kawthar is described as a river in Paradise.' },
    { q: 'What does verse 2 command?', o: ['Pray and sacrifice for your Lord', 'Fast and give charity', 'Travel and trade', 'Read and write'], ref: '108:2' },
  ],
  103: [
    { q: 'By what does Allah swear at the start of Al-\'Asr?', o: ['Time (the declining day)', 'The fig and the olive', 'The sun', 'The pen'], ref: '103:1' },
    { q: 'According to Al-\'Asr, all of mankind is in...', o: ['loss', 'paradise', 'sleep', 'safety'], ref: '103:2' },
    { q: 'Which is NOT one of the four qualities of those saved from loss?', o: ['Being wealthy', 'Believing', 'Doing good deeds', 'Encouraging each other to patience'], ref: '103:3' },
  ],
  109: [
    { q: 'How does Al-Kafirun end?', o: ['"For you your religion, and for me my religion"', '"Allah is the Greatest"', '"Peace until the dawn"', '"He is ever ready to show mercy"'], ref: '109:6' },
    { q: 'What is the main message of Al-Kafirun?', o: ['A clear line in worship: no mixing of religions', 'The story of the elephant', 'Thankfulness for food', 'The night of power'] },
  ],
  110: [
    { q: 'What does An-Nasr say people will do?', o: ['Enter the religion of Allah in crowds', 'Leave Makkah', 'Build a mosque', 'Stop trading'], ref: '110:2' },
    { q: 'After victory, what are we told to do?', o: ['Praise Allah and seek His forgiveness', 'Celebrate with a feast', 'Take the spoils', 'Rest'], ref: '110:3' },
    { q: 'An-Nasr is linked by scholars to which event?', o: ['The conquest of Makkah', 'The battle of Badr', 'The Hijrah', 'The first revelation'] },
  ],
  111: [
    { q: 'Which man is named in Al-Masad?', o: ['Abu Lahab', 'Abu Jahl', 'Abu Talib', 'Abu Bakr'], ref: '111:1', note: 'Abu Lahab was an uncle of the Prophet ﷺ who opposed him.' },
    { q: 'How is Abu Lahab\'s wife described?', o: ['The carrier of firewood', 'The weaver', 'The singer', 'The merchant'], ref: '111:4' },
  ],
  105: [
    { q: 'Who are "the owners of the elephant"?', o: ['The army of Abrahah that marched on the Kaaba', 'The people of Nuh', 'Pharaoh\'s army', 'The Quraysh traders'], ref: '105:1', note: 'This happened in the year the Prophet ﷺ was born, known as the Year of the Elephant.' },
    { q: 'What did Allah send against the army?', o: ['Flocks of birds', 'A flood', 'An earthquake', 'Locusts'], ref: '105:3' },
    { q: 'What did the birds throw?', o: ['Stones of baked clay', 'Fire', 'Ice', 'Sand'], ref: '105:4' },
  ],
  106: [
    { q: 'Which two journeys does Surah Quraysh mention?', o: ['Winter and summer', 'Spring and autumn', 'Day and night', 'East and west'], ref: '106:2' },
    { q: 'What two blessings did Allah give Quraysh?', o: ['Food against hunger and safety from fear', 'Gold and silver', 'Rain and crops', 'Horses and camels'], ref: '106:4' },
    { q: 'Whom are Quraysh told to worship?', o: ['The Lord of this House (the Kaaba)', 'Their ancestors', 'The idols', 'The stars'], ref: '106:3' },
  ],
  107: [
    { q: 'Al-Ma\'un describes someone who denies the religion. How does he treat the orphan?', o: ['He pushes the orphan away', 'He adopts the orphan', 'He feeds the orphan', 'He teaches the orphan'], ref: '107:2' },
    { q: 'The last verse warns against people who refuse...', o: ['small kindnesses', 'big business deals', 'to travel', 'to marry'], ref: '107:7' },
    { q: 'Who are warned in verses 4 to 6?', o: ['Those who pray but are heedless and show off', 'Those who fast', 'Those who travel', 'Those who give charity'], ref: '107:6' },
  ],
  97: [
    { q: 'Laylat al-Qadr is better than...', o: ['a thousand months', 'a hundred days', 'a year', 'ten nights'], ref: '97:3' },
    { q: 'Who descends on this night?', o: ['The angels and the Spirit', 'The prophets', 'Rain clouds', 'The jinn'], ref: '97:4' },
    { q: 'Until when is the night peaceful?', o: ['Until the rising of dawn', 'Until midnight', 'Until the next day\'s sunset', 'Until the end of Ramadan'], ref: '97:5' },
  ],
  96: [
    { q: 'What is special about these verses of Al-\'Alaq?', o: ['They were the first verses ever revealed', 'They were the last verses revealed', 'They are recited at Eid only', 'They were revealed in Madinah'] },
    { q: 'Man was created from...', o: ['a clot (something that clings)', 'light', 'fire', 'water only'], ref: '96:2' },
    { q: 'Allah taught by means of...', o: ['the pen', 'the sword', 'the stars', 'dreams'], ref: '96:4' },
  ],
  102: [
    { q: 'What distracts people according to At-Takathur?', o: ['Competing for more worldly things', 'Sleep', 'Prayer', 'Travel'], ref: '102:1' },
    { q: 'Until when does this distraction last?', o: ['Until they reach the graves', 'Until old age', 'Until Ramadan', 'Until they marry'], ref: '102:2' },
  ],
  104: [
    { q: 'Al-Humazah warns the person who...', o: ['slanders and mocks others', 'prays at night', 'feeds the poor', 'travels a lot'], ref: '104:1' },
    { q: 'What does this person collect and count?', o: ['Wealth', 'Books', 'Friends', 'Good deeds'], ref: '104:2' },
    { q: 'What does he wrongly think his wealth will do?', o: ['Make him live forever', 'Make him wise', 'Make him loved', 'Make him a king'], ref: '104:3' },
  ],
  2: [
    { q: 'Ayat al-Kursi is which verse of Al-Baqarah?', o: ['255', '1', '100', '286'], ref: '2:255' },
    { q: 'What never overtakes Allah, according to Ayat al-Kursi?', o: ['Slumber or sleep', 'Knowledge', 'Mercy', 'Power'], ref: '2:255' },
    { q: 'What does Allah\'s Kursi (throne) encompass?', o: ['The heavens and the earth', 'Only the earth', 'Only Makkah', 'Only the oceans'], ref: '2:255' },
    { q: 'What does the last verse of Al-Baqarah teach about our burdens?', o: ['Allah does not burden a soul beyond what it can bear', 'Every soul carries all burdens', 'Burdens are passed to the family', 'Burdens disappear in Ramadan'], ref: '2:286' },
    { q: 'Verse 285 lists what the believers believe in. Which is listed?', o: ['His angels, books and messengers', 'The stars', 'Their ancestors', 'Fortune telling'], ref: '2:285' },
  ],
};

// The learning path. Sections > units > lessons (lessons are generated for surah units).
export const COURSE = [
  {
    id: 's0', title: 'Islam in a Nutshell', subtitle: 'The basics, explained simply', color: 'teal',
    units: [
      { id: 'islam', kind: 'facts', title: 'What is Islam?', desc: 'One God, and the six beliefs', icon: 'star', banks: ['islam1', 'islam2'] },
      { id: 'pillars', kind: 'facts', title: 'The Five Pillars', desc: 'Faith, prayer, charity, fasting, pilgrimage', icon: 'home', banks: ['pillars1', 'pillars2'] },
      { id: 'prophet', kind: 'facts', title: 'The Prophet Muhammad ﷺ', desc: 'His life, from Makkah to Madinah', icon: 'people', banks: ['prophet1', 'prophet2'] },
      { id: 'basics', kind: 'facts', title: 'Quran Basics', desc: 'What the Quran is and how it came', icon: 'book', banks: ['basics1', 'basics2'] },
    ],
  },
  {
    id: 's1', title: 'Key Surahs, Explained', subtitle: 'What Muslims recite every day', color: 'green',
    units: [
      { id: 'u1', kind: 'surah', surah: 1, title: 'Al-Fatihah', desc: 'The Opening, recited in every prayer', icon: 'star' },
      { id: 'u112', kind: 'surah', surah: 112, title: 'Al-Ikhlas', desc: 'The Oneness of God', icon: 'one' },
      { id: 'u113', kind: 'surah', surah: 113, title: 'Al-Falaq', desc: 'Protection at daybreak', icon: 'sun' },
      { id: 'u114', kind: 'surah', surah: 114, title: 'An-Nas', desc: 'Protection from inner whispers', icon: 'shield' },
    ],
  },
  {
    id: 's2', title: 'Short Surahs, Explained', subtitle: 'Big ideas in a few verses', color: 'blue',
    units: [
      { id: 'u108', kind: 'surah', surah: 108, title: 'Al-Kawthar', desc: 'The gift of abundance', icon: 'drop' },
      { id: 'u103', kind: 'surah', surah: 103, title: "Al-'Asr", desc: 'Time, and how not to lose', icon: 'clock' },
      { id: 'u109', kind: 'surah', surah: 109, title: 'Al-Kafirun', desc: 'Clarity in faith', icon: 'scale' },
      { id: 'u110', kind: 'surah', surah: 110, title: 'An-Nasr', desc: 'Victory and gratitude', icon: 'flag' },
      { id: 'u111', kind: 'surah', surah: 111, title: 'Al-Masad', desc: 'The fate of Abu Lahab', icon: 'flame' },
      { id: 'u105', kind: 'surah', surah: 105, title: 'Al-Fil', desc: 'The year of the elephant', icon: 'bird' },
      { id: 'u106', kind: 'surah', surah: 106, title: 'Quraysh', desc: 'Food and safety', icon: 'home' },
      { id: 'u107', kind: 'surah', surah: 107, title: "Al-Ma'un", desc: 'Small kindnesses', icon: 'heart' },
    ],
  },
  {
    id: 's3', title: 'Treasures', subtitle: 'Famous passages and stories', color: 'purple',
    units: [
      { id: 'u97', kind: 'surah', surah: 97, title: 'Al-Qadr', desc: 'The Night of Power', icon: 'moon' },
      { id: 'u96', kind: 'surah', surah: 96, range: [1, 5], title: 'The First Revelation', desc: "Al-'Alaq 1-5: \"Read!\"", icon: 'pen' },
      { id: 'u102', kind: 'surah', surah: 102, title: 'At-Takathur', desc: 'The race for more', icon: 'coins' },
      { id: 'u104', kind: 'surah', surah: 104, title: 'Al-Humazah', desc: 'The slanderer', icon: 'mask' },
      { id: 'u2k', kind: 'surah', surah: 2, verses: [255, 285, 286], title: 'Ayat al-Kursi', desc: 'And the last verses of Al-Baqarah', icon: 'crown' },
      { id: 'prophets', kind: 'facts', title: 'Prophets in the Quran', desc: 'Stories of the messengers', icon: 'people', banks: ['prophets1', 'prophets2'] },
    ],
  },
  {
    id: 's4', title: 'Living Islam', subtitle: 'Daily life of a Muslim', color: 'green',
    units: [
      { id: 'prayer', kind: 'facts', title: 'How Muslims Pray', desc: 'Washing, direction and the steps of prayer', icon: 'moon', banks: ['prayer1'] },
      { id: 'ramadan', kind: 'facts', title: 'Ramadan and Eid', desc: 'The month of fasting and the two festivals', icon: 'sun', banks: ['ramadan1'] },
      { id: 'manners', kind: 'facts', title: 'Character and Manners', desc: 'Kindness, honesty and respect', icon: 'heart', banks: ['manners1'] },
    ],
  },
];

export const LESSON_NAMES = ['Understand', 'Practice', 'Master'];

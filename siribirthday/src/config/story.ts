export interface StoryChapter {
  id: string;
  num: string;
  emoji: string;
  title: string;
  body: string;
  accent: string;
  sticker: string;
}

export interface PowerStat {
  label: string;
  value: number;
  badge: string;
}

export interface AyurvedaCard {
  emoji: string;
  title: string;
  desc: string;
}

export const STORY_CONFIG = {
  recipientName: 'Siri',
  senderName: 'Your Favourite Human',
  dateLabel: '20 · December · 2026',
  subtitle: 'Celebrating a beautiful soul destined to heal the world',
  typedLines: [
    'Today the whole world is a little brighter ✨',
    'Cute. Kind. Unstoppable. That’s you, Siri 🌸',
    'Another level unlocked — legendary healer status 🔥',
    'May every wish you make come true 💖',
  ],
  marqueeItems: [
    'Happy Birthday Siri',
    'Sakura Princess',
    'The Healer’s Heart',
    'Sparkle Breathing',
    'Main Character Energy',
    'Born To Heal & Shine',
    'Best Sis Ever',
    'Make A Wish',
  ],
  healerSection: {
    heading: "The Healer's Heart",
    lead: 'Some people light up a room. Siri lights up the whole season. Today the universe celebrates its favourite main character.',
    ayurvedaIntro:
      'You chose a path where kindness comes first and healing matters most. Your journey as an Ayurveda student reflects patience, discipline, and a deep desire to bring balance and peace into the world.',
    ayurvedaCards: [
      { emoji: '🌿', title: 'Nature-based Healing', desc: 'Rooted in ancient wisdom and gentle care.' },
      { emoji: '🧘', title: 'Balance of Body & Mind', desc: 'Calm strength through every storm.' },
      { emoji: '🤍', title: 'Service to Humanity', desc: 'A heart that always shows up for others.' },
      { emoji: '🔥', title: 'Discipline & Dedication', desc: 'Silent determination that moves mountains.' },
    ] as AyurvedaCard[],
  },
  powerLevels: {
    heading: "Siri's Power Levels",
    breathingStyle: 'Sparkle Breathing — Form 1: Instant Smile.',
    stats: [
      { label: 'Cuteness', value: 100, badge: '∞ / 10' },
      { label: 'Kindness', value: 98, badge: 'MAX' },
      { label: 'Healer Aura', value: 97, badge: 'DIVINE' },
      { label: 'Sass', value: 92, badge: 'DANGEROUS' },
      { label: 'Sparkle', value: 96, badge: 'OVER 9000' },
    ] as PowerStat[],
  },
  chapters: [
    {
      id: 'ch-soul',
      num: '01',
      emoji: '🌸',
      title: 'The Cutest Soul',
      body: 'Your smile could win wars and heal hearts, all at once.',
      accent: '#ff6fae',
      sticker: '/siri-birthday/assets/characters/stickers/sticker_01_cheering.png',
    },
    {
      id: 'ch-brave',
      num: '02',
      emoji: '⚔️',
      title: 'The Brave One',
      body: 'You face everything with courage that nobody even sees coming.',
      accent: '#2fd28a',
      sticker: '/siri-birthday/assets/characters/stickers/sticker_04_surprised.png',
    },
    {
      id: 'ch-moon',
      num: '03',
      emoji: '🌙',
      title: 'Moonlight Vibes',
      body: "Calm, glowing and kind — you're the comfort in every night.",
      accent: '#9b7bff',
      sticker: '/siri-birthday/assets/characters/stickers/sticker_02_shy.png',
    },
    {
      id: 'ch-dango',
      num: '04',
      emoji: '🍡',
      title: 'Sweet Like Dango',
      body: 'Pure sweetness with a little bit of sparkle on top.',
      accent: '#ffb347',
      sticker: '/siri-birthday/assets/characters/stickers/sticker_07_heart_eyes.png',
    },
    {
      id: 'ch-festival',
      num: '05',
      emoji: '🏮',
      title: 'Festival Heart',
      body: 'Wherever you go, a celebration somehow follows.',
      accent: '#ff5a5f',
      sticker: '/siri-birthday/assets/characters/stickers/sticker_08_confetti.png',
    },
    {
      id: 'ch-next',
      num: '06',
      emoji: '🌈',
      title: 'The Best Is Next',
      body: "This year is yours. Dream bigger — I'm cheering the loudest.",
      accent: '#18b7a0',
      sticker: '/siri-birthday/assets/characters/stickers/sticker_03_happy_tears.png',
    },
  ] as StoryChapter[],
  memories: [
    {
      src: '/siri-birthday/assets/characters/siri/siri_portrait_ghibli.jpg',
      caption: 'Real Portrait · Soft Ghibli Glow',
      tag: 'Real Photo',
    },
    {
      src: '/siri-birthday/assets/characters/siri/siri_portrait_underwater.jpg',
      caption: 'Real Portrait · Sunlit Water Magic',
      tag: 'Real Photo',
    },
  ],
  cakeWish: 'Your wish is already on its way, Siri ✨💖',
  letterParagraphs: [
    'Another year, another chapter — and somehow you keep getting more amazing.',
    "You're the kind of person who turns ordinary days into festival nights. Thank you for every laugh, every fight we pretended not to care about, and every time you showed up when it counted.",
    "I've seen your effort, your calm strength, and your silent determination. Choosing Ayurveda means choosing a life of healing and balance — and that makes you extraordinary.",
    "I hope this year hands you everything you've been quietly wishing for: big dreams, bigger smiles, and a heart that stays just as soft and strong as it is today.",
    'Never forget how loved you are. Now go be the main character you were born to be. 🌸',
  ],
  finalBlessing: {
    headline: 'Happy Birthday & Great Wishes for Your Beautiful Future 🌿✨',
    body: 'May your hands bring healing, your heart stay peaceful, and your knowledge uplift countless lives. The world truly needs healers like you, Siri.',
  },
} as const;

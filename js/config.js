// Shared constants, pen catalogue, avatars and copy for Pen Fight.

export const BENCH = { w: 84, d: 48 }; // cm-ish units; x in [-w/2, w/2], z in [-d/2, d/2]

export const PHYS = {
  g: 980,            // gravity (units/s^2) used for friction
  dt: 1 / 180,       // high-precision fixed physics step (prevents tunneling)
  vmax: 192,         // launch speed at full power for a 1.0 mass pen
  spin: 0.4,         // how much off-centre flicks turn into spin
  angFric: 2.6,      // rotational friction multiplier
  restitution: 0.44, // crisp plastic clack bounce
  hopSpeed: 72,      // speed threshold for a tiny vertical flinch on impact
  restLin: 2.4,
  restAng: 0.3,
  restHold: 0.38,    // seconds below thresholds to count as "at rest"
};

export const DESKS = {
  bench: { label: 'Last Bench', blurb: 'Dark scarred teak · classic grip', mu: 1.0 },
  library: { label: 'Library Table', blurb: 'Polished walnut · fast glide', mu: 0.84 },
  lab: { label: 'Science Lab', blurb: 'Dark slate bench · steady control', mu: 1.12 },
};

export const ZONE = {
  ink: { friction: 0.3 },   // slippery ink spill
  chalk: { friction: 2.5 }, // rough chalk dust
};

export const MODES = {
  classic: { label: 'Classic', blurb: 'Bare bench. Knock their pen off to win.' },
  extreme: { label: 'Extreme', blurb: 'Ink slicks, chalk dust and erasers.' },
};

export const LEVELS = {
  easy: { label: 'Back-bencher', blurb: 'Chilled. Misses a lot.', n: 60, noiseA: 0.16, noiseP: 0.2, think: [1.5, 2.5] },
  medium: { label: 'Class Rep', blurb: 'Decent aim, makes mistakes.', n: 110, noiseA: 0.07, noiseP: 0.09, think: [1.1, 1.9] },
  hard: { label: 'Topper', blurb: 'Calculates every flick.', n: 220, noiseA: 0.02, noiseP: 0.035, think: [0.9, 1.5] },
};

// Nostalgic school pen catalogue. `grams` is display weight; physics uses L/r/m/mu.
export const PENS = [
  {
    id: 'gripper', name: 'Cello Gripper', tag: 'Slim smoky barrel · ribbed grip', L: 14.3, r: 0.43, m: 0.78, mu: 0.27, grams: 7.4,
    c: { barrel: 0x3b4859, grip: 0x181c24, cap: 0x1644b8, clip: 0x1644b8, ink: 0x1644b8 }, style: 'gripper',
  },
  {
    id: 'reynolds045', name: 'Reynolds 045', tag: 'White classic · blue fluted cap', L: 14.5, r: 0.43, m: 0.72, mu: 0.24, grams: 6.8,
    c: { barrel: 0xf4f2ea, grip: 0xf4f2ea, cap: 0x1649c4, clip: 0x1649c4, ink: 0x1649c4 }, style: 'reynolds045',
  },
  {
    id: 'racergel', name: 'Reynolds Racer Gel', tag: 'Sporty gel · fast rebound', L: 14.2, r: 0.45, m: 0.88, mu: 0.21, grams: 8.3,
    c: { barrel: 0x2654c7, grip: 0x151821, cap: 0x1b45b2, clip: 0xc9ced6, ink: 0x1b45b2 }, style: 'racergel',
  },
  {
    id: 'trimax', name: 'Trimax', tag: 'Heavy metal-clip tank', L: 14.4, r: 0.52, m: 1.48, mu: 0.28, grams: 13.8,
    c: { barrel: 0x3e4452, grip: 0x181a20, cap: 0x222630, clip: 0xd0d4dc, ink: 0x1e50c8 }, style: 'trimax',
  },
  {
    id: 'pilotv5', name: 'Pilot V5', tag: 'Precision needle · balanced', L: 13.8, r: 0.46, m: 1.12, mu: 0.20, grams: 10.6,
    c: { barrel: 0xe6e8ec, grip: 0x1d2538, cap: 0x16264d, clip: 0xcfd4dc, ink: 0x12327a }, style: 'pilotv5',
  },
  {
    id: 'butterflow', name: 'Cello Butterflow', tag: 'Silky slide · sky-blue classic', L: 14.4, r: 0.44, m: 0.82, mu: 0.18, grams: 7.6,
    c: { barrel: 0x62b4f2, grip: 0x1847a8, cap: 0x1441a3, clip: 0x1441a3, ink: 0x1441a3 }, style: 'butterflow',
  },
  {
    id: 'writometer', name: 'Flair Writo-meter', tag: 'Jumbo ink tank · long reach', L: 15.2, r: 0.49, m: 1.24, mu: 0.25, grams: 11.4,
    c: { barrel: 0xd8e6f2, grip: 0x1748ad, cap: 0x1748ad, clip: 0x1748ad, ink: 0x13358a }, style: 'writometer',
  },
  {
    id: 'vector', name: 'Parker Vector', tag: 'Brushed steel · heavy striker', L: 13.6, r: 0.47, m: 1.62, mu: 0.19, grams: 15.2,
    c: { barrel: 0xc2c7cf, grip: 0x18191d, cap: 0xc2c7cf, clip: 0xd8b154, ink: 0x161922 }, style: 'vector',
  },
  {
    id: 'nataraj', name: 'Nataraj Ball Pen', tag: 'Clear classic · blue cap & plug', L: 14.0, r: 0.40, m: 0.64, mu: 0.23, grams: 5.8,
    c: { barrel: 0xdce4ee, grip: 0x1644b8, cap: 0x1644b8, clip: 0x1644b8, ink: 0x161922 }, style: 'nataraj',
  },
  {
    id: 'luxor', name: 'Luxor Fine Writer', tag: 'Crisp fineliner · high spin', L: 13.7, r: 0.42, m: 0.76, mu: 0.22, grams: 7.1,
    c: { barrel: 0xf2efe6, grip: 0xe6e1d5, cap: 0x1b45a8, clip: 0xcfd4dc, ink: 0x1b45a8 }, style: 'luxor',
  },
];

export const penById = (id) => PENS.find((p) => p.id === id) || PENS[0];

export const AVATARS = [
  { role: 'boy', img: 'assets/avatars/boy.png', skin: '#f1c9a4', hair: '#1b1a1a', shirt: '#f4f4f4', tie: '#c7352b', bg: '#8ce3c3', style: 'short' },
  { role: 'girl', img: 'assets/avatars/girl.png', skin: '#f4d2b3', hair: '#141216', shirt: '#f4f4f4', tie: '#c7352b', bg: '#7fd6e6', style: 'long' },
  { role: 'boy', img: 'assets/avatars/boy.png', skin: '#d9a47b', hair: '#241812', shirt: '#f4f4f4', tie: '#c7352b', bg: '#ffd98a', style: 'short' },
  { role: 'girl', img: 'assets/avatars/girl.png', skin: '#e8b995', hair: '#141216', shirt: '#f4f4f4', tie: '#c7352b', bg: '#f6b8d9', style: 'long' },
  { role: 'boy', img: 'assets/avatars/boy.png', skin: '#b8805a', hair: '#0f0d0d', shirt: '#f4f4f4', tie: '#c7352b', bg: '#b8b5ff', style: 'short' },
  { role: 'girl', img: 'assets/avatars/girl.png', skin: '#f1c9a4', hair: '#141216', shirt: '#f4f4f4', tie: '#c7352b', bg: '#ffb3a6', style: 'long' },
];

export const CLASSMATES = [
  { name: 'Arjun', avatar: 0 }, { name: 'Meera', avatar: 1 }, { name: 'Kabir', avatar: 2 },
  { name: 'Zoya', avatar: 3 }, { name: 'Rohan', avatar: 4 }, { name: 'Ishaan', avatar: 0 },
];

// Quick chat lines (emote wheel) and what the computer says in different moments.
export const QUICK_CHAT = [
  'Hm.', 'Easy.', 'Nice flick!', 'Ek aur?', 'So close!', 'Teacher’s coming!',
];

export const BOT_LINES = {
  start: ['Hm.', 'Let’s go.', 'Last bench rules.', 'Don’t blink.'],
  miss: ['Hm.', 'Oops.', 'That was close.', 'Wait, I had that.'],
  hit: ['Not bad.', 'Okay, okay.', 'Careful now.'],
  win: ['Easy.', 'Watch the end. Always.', 'Better luck next bell.'],
  lose: ['Nice one.', 'Rematch?', 'Fluke. Again?', 'Okay you got that.'],
};

export const ROUND_REASON = {
  cross: 'CROSSED!',
  edge: 'FELL OFF THE BENCH',
  draw: 'BELL RINGS. DRAW',
};

// Paste your Excel (Power Automate HTTP trigger) or Google Apps Script Web App URL to log entered names.
export const SHEET_WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbxE99H31pNZ_wX0_LPy4KeYsajwq6oHOigyPl6FxaF5bE8IKPJ0FH8FiBQCl3X_E5Qj/exec';

export const rnd = (a, b) => a + Math.random() * (b - a);
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const gauss = () => {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

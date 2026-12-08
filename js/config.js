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
  // Boys — varied hair (more/less), mustaches, goatees, beards, glasses
  { role: 'boy', skin: '#f5cfa8', hair: '#231b18', eye: '#2b201b', shirt: '#f6f5f0', tie: '#c44936', bg: '#b8e0d2', hairStyle: 'messy', facial: 'none', expr: 'smirk', glasses: false, freckles: false },
  { role: 'boy', skin: '#dca47d', hair: '#191615', eye: '#1d1816', shirt: '#eef2f7', tie: '#35589e', bg: '#f2d399', hairStyle: 'side', facial: 'stache', expr: 'smile', glasses: false, freckles: false },
  { role: 'boy', skin: '#b57b56', hair: '#120f0e', eye: '#181412', shirt: '#f6f5f0', tie: '#c44936', bg: '#c5c1ed', hairStyle: 'curly', facial: 'beard', expr: 'chill', glasses: false, freckles: false },
  { role: 'boy', skin: '#f2c7a2', hair: '#4a2e20', eye: '#3b2b22', shirt: '#f4f4ef', tie: '#2c6b4f', bg: '#a8d5e5', hairStyle: 'buzz', facial: 'none', expr: 'grin', glasses: true, freckles: true },
  { role: 'boy', skin: '#cf966f', hair: '#1e1917', eye: '#1f1916', shirt: '#edf1f6', tie: '#c44936', bg: '#f3c1b5', hairStyle: 'crop', facial: 'goatee', expr: 'smirk', glasses: false, freckles: false },
  { role: 'boy', skin: '#9b6847', hair: '#110e0d', eye: '#171311', shirt: '#f6f5f0', tie: '#d29d3c', bg: '#b3dcc2', hairStyle: 'messy', facial: 'stubble', expr: 'smile', glasses: true, freckles: false },
  { role: 'boy', skin: '#eab993', hair: '#2e221d', eye: '#2b221e', shirt: '#f2f4f8', tie: '#35589e', bg: '#e8c7df', hairStyle: 'buzz', facial: 'beard', expr: 'smirk', glasses: false, freckles: false },
  { role: 'boy', skin: '#f6d5b4', hair: '#3b2418', eye: '#2f241c', shirt: '#f6f5f0', tie: '#c44936', bg: '#d6e3a8', hairStyle: 'curly', facial: 'stache', expr: 'grin', glasses: false, freckles: true },

  // Girls — varied hair (long waves, bob, ponytail, twin buns, short pixie), accessories
  { role: 'girl', skin: '#f7d6b8', hair: '#1c181a', eye: '#262028', shirt: '#f6f5f0', tie: '#c44936', bg: '#f5c2d3', hairStyle: 'waves', facial: 'none', expr: 'smile', glasses: false, freckles: false },
  { role: 'girl', skin: '#dfa780', hair: '#291b16', eye: '#2b1e19', shirt: '#f0f3f7', tie: '#35589e', bg: '#bce3ec', hairStyle: 'ponytail', facial: 'none', expr: 'grin', glasses: false, freckles: true },
  { role: 'girl', skin: '#bd835d', hair: '#120f10', eye: '#1a1514', shirt: '#f6f5f0', tie: '#c44936', bg: '#f3d69c', hairStyle: 'bob', facial: 'none', expr: 'smirk', glasses: true, freckles: false },
  { role: 'girl', skin: '#f4ceac', hair: '#4d2b1d', eye: '#3b281f', shirt: '#f5f4ef', tie: '#2c6b4f', bg: '#c9c3ee', hairStyle: 'buns', facial: 'none', expr: 'smile', glasses: false, freckles: false },
  { role: 'girl', skin: '#d19870', hair: '#1a1515', eye: '#1f1918', shirt: '#eef2f6', tie: '#c44936', bg: '#b4e1c8', hairStyle: 'pixie', facial: 'none', expr: 'chill', glasses: false, freckles: false },
  { role: 'girl', skin: '#a36e4b', hair: '#141010', eye: '#181413', shirt: '#f6f5f0', tie: '#d29d3c', bg: '#f5bfb4', hairStyle: 'waves', facial: 'none', expr: 'grin', glasses: true, freckles: false },
  { role: 'girl', skin: '#efc29e', hair: '#261d24', eye: '#2c222a', shirt: '#f4f5f8', tie: '#35589e', bg: '#d4e2a8', hairStyle: 'bob', facial: 'none', expr: 'smile', glasses: false, freckles: true },
  { role: 'girl', skin: '#f5d2b2', hair: '#191618', eye: '#242024', shirt: '#f6f5f0', tie: '#c44936', bg: '#e7c6e4', hairStyle: 'ponytail', facial: 'none', expr: 'smirk', glasses: true, freckles: false },
];

export const CLASSMATES = [
  { name: 'Arjun', role: 'boy' },
  { name: 'Meera', role: 'girl' },
  { name: 'Kabir', role: 'boy' },
  { name: 'Zoya', role: 'girl' },
  { name: 'Rohan', role: 'boy' },
  { name: 'Ananya', role: 'girl' },
  { name: 'Ishaan', role: 'boy' },
  { name: 'Diya', role: 'girl' },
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

// Computer opponent. It "thinks" by simulating many candidate flicks with the
// same physics the game uses, scores the outcomes, then executes the chosen flick
// with some human-like error depending on the difficulty.
import { LEVELS, PHYS, gauss, clamp } from './config.js';
import { cloneWorld, applyFlick, stepWorld, atRest, edgeDistance } from './physics.js';

function simulate(world, me, flick) {
  const w = cloneWorld(world);
  applyFlick(w, me, flick);
  const maxSteps = Math.round(4.5 / PHYS.dt);
  let calm = 0;
  for (let i = 0; i < maxSteps; i++) {
    stepWorld(w);
    if (w.pens[0].fallen || w.pens[1].fallen) break;
    if (atRest(w)) { if (++calm > 20) break; } else calm = 0;
  }
  return w;
}

function score(w, me) {
  const opp = 1 - me;
  const P = w.pens;
  if (P[me].fallen) return -1000;
  if (P[opp].fallen) return 1000;
  const d = Math.hypot(P[0].x - P[1].x, P[0].z - P[1].z);
  const myEdge = Math.min(edgeDistance(P[me]), 14);
  const oppEdge = Math.min(edgeDistance(P[opp]), 16);
  return -0.06 * d + 0.7 * myEdge - 2.2 * oppEdge;
}

export class Thinker {
  constructor(world, me, level) {
    this.world = world; this.me = me; this.cfg = LEVELS[level]; this.level = level;
    this.opts = []; this.done = false; this.result = null;
    this.i = 0;
  }

  candidate() {
    const { world, me } = this;
    const a = world.pens[me], b = world.pens[1 - me];
    const toOpp = Math.atan2(b.z - a.z, b.x - a.x);
    const r = Math.random();
    let phi;
    if (r < 0.7) phi = toOpp + gauss() * 0.2;
    else if (r < 0.85) phi = toOpp + (Math.random() - 0.5) * 1.6;
    else phi = Math.random() * Math.PI * 2;
    const power = 0.22 + Math.random() * 0.78;
    const u = (Math.random() < 0.5 ? 0.25 : 0.9) * (Math.random() * 2 - 1);
    return { phi, power, u };
  }

  // Run for roughly `budgetMs`; returns true when finished.
  step(budgetMs = 8) {
    if (this.done) return true;
    const t0 = performance.now();
    while (this.i < this.cfg.n && performance.now() - t0 < budgetMs) {
      const f = this.candidate();
      const w = simulate(this.world, this.me, f);
      this.opts.push({ f, s: score(w, this.me) });
      this.i++;
    }
    if (this.i >= this.cfg.n) { this.finish(); }
    return this.done;
  }

  finish() {
    const opts = this.opts.sort((x, y) => y.s - x.s);
    let chosen;
    if (this.level === 'hard') chosen = opts[0];
    else if (this.level === 'medium') {
      const top = opts.slice(0, 5);
      chosen = top[Math.floor(Math.random() * Math.min(top.length, Math.random() < 0.6 ? 2 : 5))];
    } else {
      const safe = opts.filter((o) => o.s > -500);
      const pool = safe.length ? safe : opts;
      chosen = Math.random() < 0.3 ? pool[0] : pool[Math.floor(Math.random() * Math.max(1, pool.length * 0.6))];
    }
    const f = chosen.f;
    this.result = {
      phi: f.phi + gauss() * this.cfg.noiseA,
      power: clamp(f.power * (1 + gauss() * this.cfg.noiseP), 0.08, 1),
      u: f.u,
      expected: chosen.s,
    };
    this.done = true;
  }
}

export function thinkDelay(level) {
  const [a, b] = LEVELS[level].think;
  return a + Math.random() * (b - a);
}

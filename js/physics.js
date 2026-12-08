// Pure 2D pen physics: capsule bodies sliding on a bench with friction,
// hop-over crossings, circle obstacles and falling off the edge.
import { BENCH, PHYS, ZONE } from './config.js';

export function makePen(def, x = 0, z = 0, a = 0) {
  const L = def.L;
  return {
    id: def.id, x, z, a, vx: 0, vz: 0, w: 0,
    h: L / 2, r: def.r, L, m: def.m, I: def.m * L * L / 12, mu: def.mu,
    lift: 0, fallen: false, fallT: 0, fallNx: 0, fallNz: 0,
  };
}

export function createWorld(defs, layout = {}) {
  return {
    pens: [makePen(defs[0]), makePen(defs[1])],
    obstacles: layout.obstacles || [],
    zones: layout.zones || [],
    deskMu: layout.deskMu || 1,
    passing: false, jumper: -1, fellFirst: -1,
    events: [],
  };
}

export function cloneWorld(w) {
  return { ...w, pens: w.pens.map((p) => ({ ...p })), events: [] };
}

// ---------- geometry helpers ----------
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export function endpoints(p) {
  const c = Math.cos(p.a) * p.h, s = Math.sin(p.a) * p.h;
  return [p.x - c, p.z - s, p.x + c, p.z + s];
}

// Closest points between segments p1-q1 and p2-q2 (2D). Returns {d, cx1, cz1, cx2, cz2}.
export function segSeg(p1x, p1z, q1x, q1z, p2x, p2z, q2x, q2z) {
  const d1x = q1x - p1x, d1z = q1z - p1z, d2x = q2x - p2x, d2z = q2z - p2z;
  const rx = p1x - p2x, rz = p1z - p2z;
  const a = d1x * d1x + d1z * d1z, e = d2x * d2x + d2z * d2z, f = d2x * rx + d2z * rz;
  let s, t;
  const EPS = 1e-9;
  if (a <= EPS && e <= EPS) { s = t = 0; }
  else if (a <= EPS) { s = 0; t = clamp01(f / e); }
  else {
    const c = d1x * rx + d1z * rz;
    if (e <= EPS) { t = 0; s = clamp01(-c / a); }
    else {
      const b = d1x * d2x + d1z * d2z;
      const denom = a * e - b * b;
      s = denom > EPS ? clamp01((b * f - c * e) / denom) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = clamp01(-c / a); }
      else if (t > 1) { t = 1; s = clamp01((b - c) / a); }
    }
  }
  const cx1 = p1x + d1x * s, cz1 = p1z + d1z * s, cx2 = p2x + d2x * t, cz2 = p2z + d2z * t;
  return { d: Math.hypot(cx1 - cx2, cz1 - cz2), cx1, cz1, cx2, cz2 };
}

export function penDistance(A, B) {
  const a = endpoints(A), b = endpoints(B);
  return segSeg(a[0], a[1], a[2], a[3], b[0], b[1], b[2], b[3]);
}

// Exact segment intersection test (pens lying across each other).
export function crossing(world) {
  const [A, B] = world.pens;
  if (A.fallen || B.fallen) return false;
  const s = penDistance(A, B);
  return s.d < (A.r + B.r) * 0.55;
}

export function edgeDistance(p) {
  return Math.min(BENCH.w / 2 - Math.abs(p.x), BENCH.d / 2 - Math.abs(p.z));
}

function frictionScale(world, p) {
  let k = world.deskMu || 1;
  for (const z of world.zones) {
    if (Math.hypot(p.x - z.x, p.z - z.z) < z.r) return k * ZONE[z.type].friction;
  }
  return k;
}

const solid = (o) => ({ ...o, vx: 0, vz: 0, w: 0, m: Infinity, I: Infinity, h: 0, a: 0 });

// Put pens, obstacles and zones from a layout into the world and zero all motion.
export function setLayout(world, layout) {
  layout.pens.forEach((l, i) => {
    const p = world.pens[i];
    Object.assign(p, { x: l.x, z: l.z, a: l.a, vx: 0, vz: 0, w: 0, lift: 0, fallen: false, fallT: 0, fallNx: 0, fallNz: 0 });
  });
  world.obstacles = layout.obstacles.map(solid);
  world.zones = layout.zones;
  if (layout.deskMu) world.deskMu = layout.deskMu;
  world.passing = false; world.jumper = -1; world.fellFirst = -1; world.events = [];
}

// ---------- flick ----------
// u in [-1,1] picks where along the pen you flick (off-centre adds spin), phi is the world direction, power 0..1.
export function applyFlick(world, idx, { u = 0, phi, power }) {
  const p = world.pens[idx];
  const J = power * PHYS.vmax * Math.pow(p.m, 0.7);
  const jx = Math.cos(phi) * J, jz = Math.sin(phi) * J;
  p.vx += jx / p.m;
  p.vz += jz / p.m;
  const rx = Math.cos(p.a) * u * p.h, rz = Math.sin(p.a) * u * p.h;
  p.w += PHYS.spin * (rx * jz - rz * jx) / p.I;
}

// ---------- stepping ----------
export function stepWorld(world, dt = PHYS.dt) {
  const { pens } = world;
  for (let i = 0; i < 2; i++) {
    const p = pens[i];
    if (p.fallen) {
      p.fallT += dt;
      const drag = Math.max(0, 1 - 0.65 * dt);
      p.vx *= drag; p.vz *= drag;
      p.x += p.vx * dt; p.z += p.vz * dt; p.a += p.w * dt;
      continue;
    }
    const k = frictionScale(world, p);
    const sp = Math.hypot(p.vx, p.vz);
    if (sp > 0) {
      const dec = p.mu * k * PHYS.g * dt;
      const ns = Math.max(0, sp - dec);
      const f = ns / sp;
      p.vx *= f; p.vz *= f;
    }
    if (p.w !== 0) {
      const decA = (PHYS.angFric * p.mu * k * PHYS.g / p.L) * dt;
      const aw = Math.abs(p.w);
      p.w = Math.sign(p.w) * Math.max(0, aw - decA);
    }
    p.x += p.vx * dt; p.z += p.vz * dt; p.a += p.w * dt;
  }

  // pen vs pen — solid physical collision, never ghost/overlap
  const A = pens[0], B = pens[1];
  if (!A.fallen && !B.fallen) {
    const s = penDistance(A, B);
    if (s.d < A.r + B.r) {
      collide(world, A, B, s, 0, 1, true);
    }
  }
  // pens vs circular obstacles
  for (let i = 0; i < 2; i++) {
    const p = pens[i];
    if (p.fallen) continue;
    for (const o of world.obstacles) {
      const e = endpoints(p);
      const s = segSeg(e[0], e[1], e[2], e[3], o.x, o.z, o.x, o.z);
      if (s.d < p.r + o.r) collide(world, p, o, s, i, -1, false);
    }
  }
  // second separation pass so neither pen ever rests overlapping the other
  if (!A.fallen && !B.fallen) {
    const s2 = penDistance(A, B);
    const pen2 = A.r + B.r - s2.d;
    if (pen2 > 0.002) {
      let nx = s2.cx2 - s2.cx1, nz = s2.cz2 - s2.cz1;
      if (s2.d < 1e-5) {
        nx = -Math.sin(A.a); nz = Math.cos(A.a);
        if (nx * (B.x - A.x) + nz * (B.z - A.z) < 0) { nx = -nx; nz = -nz; }
      } else { nx /= s2.d; nz /= s2.d; }
      const iMa = 1 / A.m, iMb = 1 / B.m, k = pen2 / (iMa + iMb);
      A.x -= nx * k * iMa; A.z -= nz * k * iMa;
      B.x += nx * k * iMb; B.z += nz * k * iMb;
    }
  }
  // edge
  for (let i = 0; i < 2; i++) {
    const p = pens[i];
    if (!p.fallen && (Math.abs(p.x) > BENCH.w / 2 || Math.abs(p.z) > BENCH.d / 2)) {
      p.fallen = true; p.fallT = 0;
      const ox = Math.abs(p.x) / (BENCH.w / 2), oz = Math.abs(p.z) / (BENCH.d / 2);
      if (ox >= oz) { p.fallNx = Math.sign(p.x); p.fallNz = 0; }
      else { p.fallNx = 0; p.fallNz = Math.sign(p.z); }
      const outSp = p.vx * p.fallNx + p.vz * p.fallNz;
      if (outSp < 12) {
        p.vx += p.fallNx * (12 - outSp);
        p.vz += p.fallNz * (12 - outSp);
      }
      if (world.fellFirst < 0) world.fellFirst = i;
      world.events.push({ type: 'edge', i, x: p.x, z: p.z, nx: p.fallNx, nz: p.fallNz });
    }
  }
}

function collide(world, A, B, s, ia, ib, canHop) {
  let nx = s.cx2 - s.cx1, nz = s.cz2 - s.cz1;
  let d = s.d;
  if (d < 1e-5) {
    // overlapping axes: push perpendicular to A's axis, from A towards B
    nx = -Math.sin(A.a); nz = Math.cos(A.a);
    if (nx * (B.x - A.x) + nz * (B.z - A.z) < 0) { nx = -nx; nz = -nz; }
    d = 0;
  } else { nx /= d; nz /= d; }
  const cx = (s.cx1 + s.cx2) / 2, cz = (s.cz1 + s.cz2) / 2;
  const rAx = cx - A.x, rAz = cz - A.z, rBx = cx - B.x, rBz = cz - B.z;
  const vAx = A.vx - A.w * rAz, vAz = A.vz + A.w * rAx;
  const vBx = B.vx - B.w * rBz, vBz = B.vz + B.w * rBx;
  const rvx = vBx - vAx, rvz = vBz - vAz;
  const vn = rvx * nx + rvz * nz;

  if (canHop && -vn > PHYS.hopSpeed) {
    const sa = Math.hypot(A.vx, A.vz), sb = Math.hypot(B.vx, B.vz);
    const j = sa >= sb ? ia : ib;
    const jp = j === ia ? A : B;
    jp.lift = Math.max(jp.lift, 0.55);
    world.events.push({ type: 'hop', i: j, x: cx, z: cz, v: -vn });
  }

  const iMa = A.m === Infinity ? 0 : 1 / A.m, iMb = B.m === Infinity ? 0 : 1 / B.m;
  const iIa = A.I === Infinity ? 0 : 1 / A.I, iIb = B.I === Infinity ? 0 : 1 / B.I;
  const rAxn = rAx * nz - rAz * nx, rBxn = rBx * nz - rBz * nx;
  const denom = iMa + iMb + rAxn * rAxn * iIa + rBxn * rBxn * iIb;
  if (vn < 0 && denom > 0) {
    const j = -(1 + PHYS.restitution) * vn / denom;
    A.vx -= j * iMa * nx; A.vz -= j * iMa * nz; A.w -= j * iIa * rAxn;
    if (B.m !== Infinity) { B.vx += j * iMb * nx; B.vz += j * iMb * nz; B.w += j * iIb * rBxn; }
    // tangential friction for natural glancing hits & spin
    const tx = -nz, tz = nx;
    const vt = rvx * tx + rvz * tz;
    const rAxt = rAx * tz - rAz * tx, rBxt = rBx * tz - rBz * tx;
    const dT = iMa + iMb + rAxt * rAxt * iIa + rBxt * rBxt * iIb;
    let jt = -vt / dT;
    const lim = 0.22 * j;
    jt = Math.max(-lim, Math.min(lim, jt));
    A.vx -= jt * iMa * tx; A.vz -= jt * iMa * tz; A.w -= jt * iIa * rAxt;
    if (B.m !== Infinity) { B.vx += jt * iMb * tx; B.vz += jt * iMb * tz; B.w += jt * iIb * rBxt; }
    if (-vn > 5) world.events.push({ type: 'hit', x: cx, z: cz, v: -vn, obstacle: B.m === Infinity });
  }
  // solid positional separation
  const pen = Math.max(0, A.r + B.r - d);
  if (pen > 0 && iMa + iMb > 0) {
    const k = pen / (iMa + iMb);
    A.x -= nx * k * iMa; A.z -= nz * k * iMa;
    if (B.m !== Infinity) { B.x += nx * k * iMb; B.z += nz * k * iMb; }
  }
}

export function atRest(world) {
  for (const p of world.pens) {
    if (p.fallen) continue;
    if (Math.hypot(p.vx, p.vz) > PHYS.restLin || Math.abs(p.w) > PHYS.restAng) return false;
  }
  return true;
}

export function anyFallen(world) {
  return world.pens[0].fallen || world.pens[1].fallen;
}

// Random start layout for a round. Returns { pens:[{x,z,a},{x,z,a}], obstacles, zones }.
export function makeLayout(mode, rand = Math.random) {
  const R = (a, b) => a + rand() * (b - a);
  const placePen = (side) => ({
    x: R(-24, 24), z: side * R(7, 14.5), a: (rand() < 0.5 ? 0 : Math.PI) + R(-0.9, 0.9),
  });
  let obstacles = [], zones = [];
  const pens = [placePen(1), placePen(-1)];
  if (mode === 'extreme') {
    const clearOf = (x, z, r) => pens.every((p) => Math.hypot(p.x - x, p.z - z) > r + 11);
    const tryPlace = (r, list, extra = {}) => {
      for (let i = 0; i < 40; i++) {
        const x = R(-33, 33), z = R(-15, 15);
        if (clearOf(x, z, r) && [...obstacles, ...zones].every((o) => Math.hypot(o.x - x, o.z - z) > o.r + r + 3)) {
          list.push({ x, z, r, ...extra }); return;
        }
      }
    };
    tryPlace(3.4, obstacles, { kind: 'eraser', rot: R(0, 6.28) });
    tryPlace(3.4, obstacles, { kind: 'eraser', rot: R(0, 6.28) });
    tryPlace(8, zones, { type: 'ink' });
    tryPlace(7, zones, { type: 'chalk' });
    if (rand() < 0.5) tryPlace(6, zones, { type: 'ink' });
  }
  return { pens, obstacles, zones };
}

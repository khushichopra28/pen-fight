// Guest-side stand-in for Match: the host simulates, we just render its snapshots smoothly.
const angDiff = (a, b) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};

export class RemoteMatch {
  constructor({ players, mode, desk = 'bench', bestOf }) {
    this.players = players; this.mode = mode; this.desk = desk; this.bestOf = bestOf; this.need = Math.ceil(bestOf / 2);
    this.phase = 'vs'; this.phaseT = 2.4; this.introDur = 2.8;
    this.turn = 0; this.round = 0; this.scores = [0, 0]; this.flicks = [0, 0];
    this.reason = null; this.roundWinner = null; this.matchWinner = null;
    this.layoutId = -1; this.obstacles = []; this.zones = [];
    this.aim = null; this.chat = null; this.botThinking = false; this.speed = 0;
    this.pens = [0, 1].map(() => ({ x: 0, z: 0, a: 0, lift: 0, fallen: false, fallT: 0, fallNx: 0, fallNz: 0 }));
    this.tgt = [0, 1].map(() => [0, 0, 0, 0, 0, 0, 0, 0]);
    this.events = [];
    this.fresh = true;
  }

  apply(s) {
    this.phase = s.ph; this.phaseT = s.pt ?? 0; this.introDur = s.id ?? 2.8;
    this.turn = s.t; this.round = s.rd; this.scores = s.sc; this.flicks = s.fl;
    this.reason = s.rs; this.roundWinner = s.rw; this.matchWinner = s.mw;
    this.aim = s.aim; this.chat = s.chat; this.botThinking = false;
    if (s.layout && s.lid !== this.layoutId) {
      this.layoutId = s.lid; this.obstacles = s.layout.obstacles; this.zones = s.layout.zones; this.snap = true;
    }
    this.tgt = s.p;
    if (this.fresh || this.snap) {
      s.p.forEach((q, i) => Object.assign(this.pens[i], { x: q[0], z: q[1], a: q[2] }));
      this.fresh = false; this.snap = false;
    }
    for (const e of s.ev || []) this.events.push(e);
  }

  update(dt) {
    if (this.phaseT > 0) this.phaseT = Math.max(0, this.phaseT - dt);
    const k = 1 - Math.exp(-dt * 24);
    let sp = 0;
    this.tgt.forEach((q, i) => {
      const p = this.pens[i];
      const ox = p.x, oz = p.z;
      p.x += (q[0] - p.x) * k; p.z += (q[1] - p.z) * k; p.a += angDiff(p.a, q[2]) * k;
      p.lift = q[3]; p.fallen = !!q[4]; p.fallT = q[5]; p.fallNx = q[6] || 0; p.fallNz = q[7] || 0;
      sp = Math.max(sp, Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 1e-3));
    });
    this.speed = this.phase === 'moving' ? sp : 0;
  }

  drainEvents() { const e = this.events; this.events = []; return e; }

  view() {
    return {
      phase: this.phase, phaseT: this.phaseT, introDur: this.introDur,
      turn: this.turn, round: this.round, scores: this.scores, flicks: this.flicks,
      bestOf: this.bestOf, need: this.need, reason: this.reason, roundWinner: this.roundWinner,
      matchWinner: this.matchWinner, mode: this.mode, desk: this.desk, players: this.players,
      pens: this.pens, obstacles: this.obstacles, zones: this.zones, layoutId: this.layoutId,
      aim: this.aim, chat: this.chat, botThinking: false, speed: this.speed,
    };
  }
}

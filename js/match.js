// Match rules and state machine. Runs the physics, alternates turns, scores rounds,
// drives the computer opponent and produces snapshots the renderer/network can use.
import { PHYS, DESKS, BOT_LINES, pick, penById } from './config.js';
import {
  createWorld, setLayout, makeLayout, stepWorld, applyFlick, atRest,
} from './physics.js';
import { Thinker, thinkDelay } from './ai.js';

const INTRO_ROUND1_T = 2.8;
const INTRO_T = 1.5;
const VS_T = 2.4;
const FALL_WAIT_T = 1.35;
const RESULT_T = 3.0;
const MAX_TURNS = 14;

export class Match {
  constructor({ mode = 'classic', desk = 'bench', bestOf = 3, players, level = 'medium', showVs = false }) {
    this.mode = mode;
    this.desk = DESKS[desk] ? desk : 'bench';
    this.bestOf = bestOf;
    this.need = Math.ceil(bestOf / 2);
    this.level = level;
    this.players = players; // [{name, pen, avatar, bot}]
    this.world = createWorld(players.map((p) => penById(p.pen)), { deskMu: DESKS[this.desk].mu });
    this.scores = [0, 0];
    this.flicks = [0, 0];
    this.round = 0;
    this.firstTurn = 0;
    this.layoutId = 0;
    this.chat = null;
    this.chatId = 0;
    this.events = [];
    this.acc = 0;
    this.aim = null;
    this.matchWinner = null;
    this.roundWinner = null;
    this.reason = null;
    this.bot = null;
    this.pendingReply = null;
    this.introDur = INTRO_ROUND1_T;
    if (showVs) {
      setLayout(this.world, makeLayout(this.mode));
      this.layoutId++;
      this.phase = 'vs';
      this.phaseT = VS_T;
      this.turn = this.firstTurn;
      this.turns = 0;
    } else {
      this.startRound();
    }
  }

  // ---------- flow ----------
  startRound(reuseLayout = false) {
    this.round++;
    if (!reuseLayout) {
      const layout = makeLayout(this.mode);
      setLayout(this.world, layout);
      this.layoutId++;
    }
    this.phase = 'intro';
    this.introDur = this.round === 1 ? INTRO_ROUND1_T : INTRO_T;
    this.phaseT = this.introDur;
    this.turn = this.firstTurn;
    this.turns = 0;
    this.aim = null;
    this.roundWinner = null;
    this.reason = null;
    this.emit({ type: 'round', round: this.round });
    if (this.round === 1 || Math.random() < 0.25) this.botSay('start', 0.7);
  }

  beginAim() {
    this.phase = 'aim';
    this.aim = null;
    this.emit({ type: 'turn', turn: this.turn });
    const pl = this.players[this.turn];
    if (pl.bot) {
      this.bot = {
        stage: 'think', t: 0, delay: thinkDelay(this.level),
        thinker: new Thinker(this.world, this.turn, this.level), flick: null, pullT: 0, pullDur: 0.7,
      };
    } else this.bot = null;
  }

  setAim(player, aim) {
    if (this.phase === 'aim' && this.turn === player && !this.players[player].bot) {
      this.aim = aim ? { p: player, ...aim } : null;
    }
  }

  submitFlick(player, f) {
    if (this.phase !== 'aim' || this.turn !== player) return false;
    if (!(f.power > 0.04)) return false;
    const w = this.world;
    w.passing = false; w.jumper = -1;
    applyFlick(w, player, { u: f.u || 0, phi: f.phi, power: Math.min(1, f.power) });
    this.flicks[player]++;
    this.phase = 'moving';
    this.moveT = 0; this.restT = 0;
    this.aim = null; this.bot = null;
    this.emit({ type: 'flick', i: player, power: f.power });
    return true;
  }

  endRound(winner, reason) {
    this.phase = 'result';
    this.phaseT = RESULT_T;
    this.reason = reason;
    this.roundWinner = winner;
    if (winner >= 0) {
      this.scores[winner]++;
      if (this.scores[winner] >= this.need) this.matchWinner = winner;
    }
    this.firstTurn = 1 - this.firstTurn;
    this.emit({ type: 'roundEnd', winner, reason });
    if (this.matchWinner != null) this.emit({ type: 'matchEnd', winner: this.matchWinner });
    if (winner >= 0) this.botSay(this.players[winner].bot ? 'win' : 'lose', 0.8);
  }

  // ---------- chat ----------
  say(from, text) {
    this.chat = { from, text, id: ++this.chatId };
    this.emit({ type: 'chat', from, text });
    const other = 1 - from;
    if (this.players[other].bot && !this.players[from].bot && Math.random() < 0.55) {
      this.pendingReply = { t: 1.1 + Math.random() * 1.2, from: other };
    }
  }

  botSay(kind, chance = 1) {
    const bi = this.players.findIndex((p) => p.bot);
    if (bi < 0 || Math.random() > chance) return;
    this.say(bi, pick(BOT_LINES[kind]));
  }

  emit(e) { this.events.push(e); }
  drainEvents() { const e = this.events; this.events = []; return e; }

  // ---------- frame update ----------
  update(dtIn) {
    const dt = Math.min(dtIn, 0.05);
    if (this.pendingReply) {
      this.pendingReply.t -= dt;
      if (this.pendingReply.t <= 0) {
        const f = this.pendingReply.from; this.pendingReply = null;
        this.say(f, pick(['Hm.', 'Okay.', 'Haha.', 'We’ll see.', 'Focus.']));
      }
    }
    switch (this.phase) {
      case 'vs':
        this.phaseT -= dt;
        if (this.phaseT <= 0) this.startRound(true);
        break;
      case 'intro':
        this.phaseT -= dt;
        if (this.phaseT <= 0) this.beginAim();
        break;
      case 'aim':
        if (this.bot) this.updateBot(dt);
        break;
      case 'moving':
        this.updateMoving(dt);
        break;
      case 'result':
        this.phaseT -= dt;
        if (this.phaseT <= 0) {
          if (this.matchWinner != null) { this.phase = 'over'; }
          else this.startRound();
        }
        break;
      default: break;
    }
    this.updateLift(dt);
  }

  updateBot(dt) {
    const b = this.bot;
    if (b.stage === 'think') {
      b.t += dt;
      if (!b.thinker.done) b.thinker.step(9);
      if (b.thinker.done && b.t >= b.delay) {
        b.flick = b.thinker.result;
        b.stage = 'pull';
        b.pullDur = 0.55 + 0.35 * b.flick.power;
      }
    } else if (b.stage === 'pull') {
      b.pullT += dt;
      const k = Math.min(1, b.pullT / b.pullDur);
      const e = 1 - Math.pow(1 - k, 2);
      this.aim = { p: this.turn, u: b.flick.u, phi: b.flick.phi, power: b.flick.power * e };
      if (k >= 1) this.submitFlick(this.turn, b.flick);
    }
  }

  updateMoving(dt) {
    const w = this.world;
    this.acc += dt;
    this.moveT += dt;
    while (this.acc >= PHYS.dt) {
      this.acc -= PHYS.dt;
      stepWorld(w);
      if (atRest(w)) this.restT += PHYS.dt; else this.restT = 0;
    }
    for (const e of w.events) this.emit(e);
    w.events.length = 0;

    if (w.fellFirst >= 0) {
      if (w.pens[w.fellFirst].fallT > FALL_WAIT_T) this.endRound(1 - w.fellFirst, 'edge');
      return;
    }
    if (this.restT >= PHYS.restHold || this.moveT > 14) {
      for (const p of w.pens) { p.vx = p.vz = p.w = 0; }
      this.turns++;
      if (this.turns >= MAX_TURNS) { this.endRound(-1, 'draw'); return; }
      if (this.players[this.turn].bot) this.botSay('miss', 0.25);
      else if (this.players[1 - this.turn].bot) this.botSay('hit', 0.2);
      this.turn = 1 - this.turn;
      this.beginAim();
    }
  }

  updateLift(dt) {
    const w = this.world;
    w.pens.forEach((p) => {
      p.lift += (0 - p.lift) * Math.min(1, dt * 14);
    });
  }

  // ---------- views ----------
  view() {
    const w = this.world;
    return {
      phase: this.phase, phaseT: this.phaseT, introDur: this.introDur,
      turn: this.turn, round: this.round, scores: this.scores, flicks: this.flicks,
      bestOf: this.bestOf, need: this.need, reason: this.reason, roundWinner: this.roundWinner,
      matchWinner: this.matchWinner, mode: this.mode, desk: this.desk, players: this.players,
      pens: w.pens, obstacles: w.obstacles, zones: w.zones, layoutId: this.layoutId,
      aim: this.aim, chat: this.chat, botThinking: !!(this.bot && this.bot.stage === 'think'),
      speed: this.phase === 'moving' ? Math.max(...w.pens.map((p) => (p.fallen ? 0 : Math.hypot(p.vx, p.vz)))) : 0,
    };
  }

  // Compact snapshot for the network (host -> guest).
  snapshot(ev = [], includeLayout = false) {
    const w = this.world;
    const r = (n) => Math.round(n * 100) / 100;
    const s = {
      ph: this.phase, pt: r(this.phaseT || 0), id: r(this.introDur || INTRO_ROUND1_T),
      t: this.turn, rd: this.round, sc: this.scores, fl: this.flicks,
      rs: this.reason, rw: this.roundWinner, mw: this.matchWinner, lid: this.layoutId,
      p: w.pens.map((p) => [r(p.x), r(p.z), Math.round(p.a * 1000) / 1000, r(p.lift), p.fallen ? 1 : 0, r(p.fallT), p.fallNx || 0, p.fallNz || 0]),
      aim: this.aim, chat: this.chat, bt: this.bot && this.bot.stage === 'think' ? 1 : 0,
      ev,
    };
    if (includeLayout) s.layout = { obstacles: w.obstacles.map(({ x, z, r: rr, kind, rot }) => ({ x, z, r: rr, kind, rot })), zones: w.zones };
    return s;
  }
}

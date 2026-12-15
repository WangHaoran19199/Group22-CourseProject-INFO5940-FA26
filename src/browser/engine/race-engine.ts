import type { HabitId } from '../../shared/pet';
import type { Effect, Fact, FinishRecord, Place, RaceEvent, Racer, RaceSetup, RaceSnapshot, RaceUpdate, TimedInput } from './types';
import { pace, tieOrder } from './pace';

const STEP = 20;
const marks = [
  ['snack-stop', 90, 1400, 0, 'snack'],
  ['post-scratch', 165, 1200, 0, 'scratching-post'],
  ['nap-slowdown', 225, 2000, 0.5, 'zzz'],
] as const;

class Runner {
  readonly id: string;
  distance = 0;
  before = 0;
  speed = 0;
  gain = 0;
  end = 0;
  multiplier = 1;
  crossing = Infinity;
  place = 0;
  effect: Effect | null = null;
  used = new Set<HabitId>();
  constructor(readonly racer: Racer) { this.id = racer.id; }
  can(h: HabitId) { return this.racer.habits.includes(h) && !this.used.has(h); }
}

export function chaseTarget(id: string, racers: readonly { id: string; distance: number; place: number }[]) {
  const self = racers.find(r => r.id === id)!;
  let ahead: typeof self | undefined;
  for (const r of racers) {
    const gap = r.distance - self.distance;
    if (r.place || gap <= 0 || gap > 20) continue;
    if (!ahead || r.distance < ahead.distance || (r.distance === ahead.distance && r.id < ahead.id)) ahead = r;
  }
  return ahead?.id;
}

type Change = { at: number; who: Runner; passed?: Runner };
const byId = (a: Runner, b: Runner) => a.id < b.id ? -1 : a.id === b.id ? 0 : 1;

export class RaceEngine {
  private config!: RaceSetup;
  private runners: Runner[] = [];
  private order: Runner[] = [];
  private clock = 0;
  private next = 0;
  private log: RaceEvent[] = [];
  private places: Place[] = [];
  private record?: FinishRecord;
  private cheer: RaceSnapshot['cheer'] = 'available';
  private accepted = 0;
  private input?: number;

  constructor(private readonly drawPace = pace) {}

  start(setup: RaceSetup): RaceUpdate {
    this.strictPairs.clear();
    this.config = setup;
    this.runners = setup.racers.map(r => new Runner(r)).sort(byId);
    this.order = [...this.runners];
    this.clock = this.next = this.accepted = 0;
    this.log = [];
    this.places = [];
    this.input = this.record = undefined;
    this.cheer = 'available';
    return this.update();
  }

  result() { return this.record; }

  advanceTo(time: number, inputs: readonly TimedInput[] = []): RaceUpdate {
    if (!Number.isFinite(time) || time < this.clock || this.record) return this.update();
    for (const input of inputs) {
      if (input.kind === 'cheer' && this.cheer === 'available' && input.raceId === this.config.raceId &&
        input.racerId === this.config.playerId && input.atMs >= this.clock && input.atMs <= time &&
        (this.input === undefined || this.input > input.atMs)) this.input = input.atMs;
    }
    while (!this.record) {
      if (this.input === this.clock) {
        const player = this.runners.find(r => r.id === this.config.playerId)!;
        this.accept(player, this.clock);
      }
      // A second call can still supply a cheer at this boundary. Keep starts
      // unpublished until acceptance or the next move, without shifting their time.
      const canMove = this.clock + STEP <= time;
      if (!canMove && this.cheer === 'available') break;
      for (const r of this.runners) this.decide(r);
      if (!canMove) break;
      this.step();
    }
    return this.update();
  }

  private update(): RaceUpdate {
    const events = this.log.slice(this.next);
    this.next = this.log.length;
    return { events, snapshot: {
      phase: this.record ? 'finished' : 'racing', raceId: this.config.raceId,
      timeMs: this.clock, standings: this.order.map(r => r.id), cheer: this.cheer,
      racers: this.runners.map(({ id, distance, effect }) => ({ id, distance, effect })),
    } };
  }

  private emit(r: Runner, fact: Fact, atMs = this.clock) {
    const seq = this.log.length + 1;
    this.log.push(Object.freeze({ raceId: this.config.raceId, seq, racerId: r.id, atMs, ...fact }));
    return seq;
  }

  private accept(player: Runner, at: number) {
    this.input = undefined;
    if (player.place || this.cheer !== 'available') return;
    this.accepted = this.emit(player, { kind: 'cheer-accepted', queued: !!player.effect || !!this.due(player) }, at);
    this.cheer = 'queued';
  }

  private due(r: Runner) {
    for (const [habit, distance, duration, multiplier, cue] of marks) {
      if (r.distance >= distance && r.can(habit)) return { habit, duration, multiplier, cue };
    }
    if (r.can('chase-burst') && (r.racer.habits.length === 1 ? r.distance >= 90 : r.used.size > 0)) {
      const targetId = chaseTarget(r.id, this.runners);
      if (targetId) return { habit: 'chase-burst' as const, targetId, duration: 2000, multiplier: 1.5 };
    }
  }

  private decide(r: Runner) {
    if (r.effect || r.place) return;
    const action = this.due(r);
    if (action) {
      const { habit, duration, multiplier, ...details } = action;
      const startSeq = this.emit(r, { kind: 'habit-start', habit, ...details });
      r.effect = Object.freeze({ kind: habit, startSeq, ...(action.targetId ? { targetId: action.targetId } : {}) });
      r.used.add(habit);
      r.multiplier = multiplier;
      r.end = this.clock + duration;
    } else if (r.id === this.config.playerId && this.cheer === 'queued') {
      this.cheer = 'active';
      const startSeq = this.emit(r, { kind: 'boost-start', cheerSeq: this.accepted });
      r.effect = Object.freeze({ kind: 'cheer-boost', startSeq });
      r.end = this.clock + 1500;
      r.multiplier = 1.4;
    }
  }

  private close(r: Runner, at: number) {
    if (!r.effect) return;
    const { kind, startSeq } = r.effect;
    const reason = at < r.end ? 'finish' : 'elapsed';
    if (kind === 'cheer-boost') {
      this.emit(r, { kind: 'boost-end', reason, startSeq }, at);
      this.cheer = 'spent';
    } else this.emit(r, { kind: 'habit-end', habit: kind, reason, startSeq }, at);
    r.effect = null;
    r.multiplier = 1;
  }

  private step() {
    const start = this.clock;
    const end = start + STEP;
    const { seed, playerId, course, raceId } = this.config;
    const changes: Change[] = [];
    const player = this.runners.find(r => r.id === playerId)!;
    for (const r of this.runners) {
      if (r.place) continue;
      if (start % 5000 === 0) r.speed = this.drawPace(seed, r.id, start / 5000);
      r.before = r.distance;
      r.gain = r.speed * r.multiplier * STEP / 1000;
      if (r.distance + r.gain >= course.length - 1e-11 && r.gain > 0) {
        r.crossing = Math.min(end, start + STEP * (course.length - r.distance) / r.gain);
        changes.push({ at: r.crossing, who: r });
      }
    }
    // The previous order retains the last strict relationship while two paths are level.
    for (let i = this.places.length; i < 3; i++) {
      const a = this.order[i]!;
      for (let j = i + 1; j < 3; j++) {
        const b = this.order[j]!;
        const gap = a.distance - b.distance;
        if (b.gain - a.gain <= gap) continue;
        const at = gap === 0 ? end : start + STEP * gap / (b.gain - a.gain);
        if (at < Math.min(a.crossing, b.crossing) && (gap > 0 || start > 0 && this.strictPairs.has(this.key(a,b))))
          changes.push({ at, who: b, passed: a });
      }
    }
    for (const r of this.runners) if (!r.place) r.distance = Math.min(course.length, r.distance + r.gain);

    const press = this.input;
    const acceptBefore = (at: number) => {
      if (press !== undefined && this.input !== undefined && press < at && press < player.crossing) this.accept(player, press);
    };
    changes.sort((a,b) => a.at-b.at || Number(!!a.passed)-Number(!!b.passed) ||
      (a.passed ? byId(a.who,b.who) : tieOrder(seed,a.who.id,b.who.id)));
    for (let i = 0; i < changes.length;) {
      const at = changes[i]!.at;
      acceptBefore(at);
      let j = i;
      while (j < changes.length && changes[j]!.at === at) {
        const { who } = changes[j]!;
        if (!changes[j]!.passed) {
          who.place = this.places.length + 1;
          who.distance = course.length;
          const tiebreak = this.runners.some(r => r !== who && r.crossing === at);
          this.places.push(Object.freeze({ id: who.id, name: who.racer.name, place: who.place, atMs: at, tiebreak }));
          this.emit(who, { kind: 'finish', place: who.place, tiebreak }, at);
        }
        j++;
      }
      this.sortAt(at, end);
      for (let k = i; k < j; k++) {
        const { passed, who } = changes[k]!;
        if (passed) this.emit(who, { kind: 'pass', passedId: passed.id,
          place: this.order.indexOf(who)+1, passedPlace: this.order.indexOf(passed)+1 }, at);
      }
      for (const r of this.runners) if (r.crossing === at || at === end && r.end === end) this.close(r, at);
      if (press === at && at < end) this.accept(player, at);
      i = j;
    }
    acceptBefore(end);
    this.clock = end;
    this.sortAt(end,end);
    for (const r of this.runners) if (r.end === end) this.close(r, end);
    if (player.place && this.cheer !== 'spent') this.cheer = 'expired';
    if (this.places.length === 3) {
      this.clock = this.places[2]!.atMs;
      this.record = Object.freeze({ raceId, ranking: Object.freeze(this.places), events: Object.freeze(this.log) });
    }
  }

  private strictPairs = new Set<string>();
  private key(a: Runner,b: Runner) { return JSON.stringify([a.id,b.id].sort()); }
  private sortAt(at: number, end: number) {
    this.order.sort((a,b) => {
      if (a.place || b.place) return (a.place || 4) - (b.place || 4);
      const left = (end-at) / STEP;
      const delta = left ? b.before - a.before + (1-left) * (b.gain-a.gain) : b.distance - a.distance;
      if (left && Math.abs(delta) < 1e-10) return b.gain-a.gain;
      return delta;
    });
    if (at === end && this.strictPairs.size < 3) {
      for (const a of this.runners) for (const b of this.runners)
        if (a.id < b.id && a.distance !== b.distance) this.strictPairs.add(this.key(a,b));
    }
  }
}

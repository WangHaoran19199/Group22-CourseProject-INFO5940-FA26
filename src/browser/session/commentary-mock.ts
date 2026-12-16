import { fail, ok } from '../../shared/result';
import { cheerEvidence, type FinishRecord, type RaceBrief, type RaceUpdate } from '../engine/types';
import type { Caption, Commentary, CommentaryView } from './ports';

export type Scenario = {
  prepareMs?: number; highlightMs?: number; recapMs?: number;
  fail?: 'prepareLines'|'highlight'|'recap';
  noVoice?: boolean;
};

// Only synthetic captions and a cancellable playback timer. No device or provider access.
export class MockCommentary implements Commentary {
  private listeners = new Set<() => void>();
  private view: CommentaryView;
  private scope = new AbortController();
  private leader?: string;
  private pending = false;
  private requests = 0;
  private last = 0;
  private opening?: Caption;
  private live = false;
  private mutedByTab = false;
  private version = 0;
  private audio?: ReturnType<typeof setTimeout>;
  private queued?: Caption;
  private names = new Map<string,string>();
  private routine: Record<string,string> = {};

  constructor(private readonly scenario: Scenario = {}) {
    this.view = { raceId: null, captions: [], sound: true, voice: this.idle(), error: null };
  }
  private idle() { return this.scenario.noVoice ? 'unavailable' as const : 'simulated' as const; }
  read() { return this.view; }
  subscribe(fn: () => void) { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }
  private publish(change: Partial<CommentaryView>) {
    this.view = { ...this.view, ...change };
    this.listeners.forEach(fn => fn());
  }
  private wait(ms: number) {
    const { signal } = this.scope;
    return new Promise<boolean>(done => {
      const cancel = () => { clearTimeout(timer); done(false); };
      const timer = setTimeout(() => { signal.removeEventListener('abort',cancel); done(true); }, ms);
      signal.addEventListener('abort',cancel,{once:true});
    });
  }
  private silence() {
    clearTimeout(this.audio);
    this.audio = this.queued = undefined;
    this.view = { ...this.view, voice: this.idle() };
  }
  private speak(line: Caption) {
    if (!this.view.sound || this.scenario.noVoice || this.mutedByTab) return;
    if (this.audio) { this.queued = line; return; }
    this.view = { ...this.view, voice: 'playing' };
    this.audio = setTimeout(() => {
      const next = this.queued;
      this.silence();
      if (next && this.view.captions[0] === next) this.speak(next);
      this.publish({});
    }, 850);
  }
  private show(line: Caption) {
    if (this.mutedByTab || this.view.raceId !== line.raceId) return;
    this.speak(line);
    this.publish({ captions: [line] });
  }
  setSound(sound: boolean) {
    if (!sound) this.silence();
    this.publish({ sound });
  }
  hidden(value: boolean) {
    this.mutedByTab = value;
    if (value) {
      this.version++;
      this.silence();
      if (this.live && this.view.captions[0]?.kind !== 'opening') this.publish({ captions: [] });
    }
  }
  private retire() {
    this.scope.abort();
    this.scope = new AbortController();
    this.version++;
    this.opening = undefined;
    this.live = this.pending = false;
    this.silence();
  }
  clearRace() {
    this.retire();
    this.names.clear();
    this.routine = {};
    this.last = this.requests = 0;
    this.leader = undefined;
    this.publish({ raceId: null, captions: [], error: null });
  }
  async prepare(brief: RaceBrief) {
    if (this.view.raceId) this.clearRace();
    const { raceId } = brief;
    this.publish({ raceId });
    if (!await this.wait(this.scenario.prepareMs ?? 450)) return fail<never>('prepareLines','superseded','Round closed.');
    if (this.scenario.fail === 'prepareLines') return fail<never>('prepareLines','provider','Opening unavailable.');
    this.names = new Map(brief.racers.map(r => [r.id, r.name]));
    this.routine = { 'snack-stop': 'stops for a bite!', 'post-scratch': 'takes a scratch break!',
      'chase-burst': 'chases a rival!', 'nap-slowdown': 'is getting sleepy!' };
    const opening: Caption = { raceId, kind: 'opening', text: `All eyes on ${this.names.get(brief.playerId)}. Ready, set…`,
      priority: 1, refs: [], timeMs: 0 };
    this.opening = opening;
    return ok({ opening, routine: this.routine });
  }
  showOpening(raceId: string) {
    const opening = this.opening;
    if (!opening || opening.raceId !== raceId) return;
    this.opening = undefined;
    this.live = true;
    this.speak(opening);
    this.publish({ captions: [opening] });
  }
  observe({ snapshot, events }: RaceUpdate) {
    if (!this.live || snapshot.raceId !== this.view.raceId) return;
    if (this.view.captions[0]?.kind === 'opening') this.publish({ captions: [] });
    const leader = snapshot.standings[0];
    if (leader !== this.leader) {
      this.version++;
      this.leader = leader;
      if (this.view.captions[0]?.kind === 'highlight') {
        this.silence();
        this.publish({ captions: [] });
      }
    }
    if (snapshot.phase === 'finished') { this.retire(); this.publish({ captions: [] }); return; }
    if (this.view.captions[0] && snapshot.timeMs - this.view.captions[0].timeMs > 3000) this.publish({ captions: [] });
    for (const e of events) {
      if (e.raceId !== snapshot.raceId || e.seq <= this.last) continue;
      this.last = e.seq;
      if (this.mutedByTab || snapshot.timeMs - e.atMs > 1500) continue;
      const ref = { raceId: e.raceId, refs: [e.seq], timeMs: e.atMs };
      const name = this.names.get(e.racerId);
      if (e.kind === 'habit-start' || e.kind === 'boost-start' || e.kind === 'cheer-accepted') {
        const action = e.kind === 'habit-start' ? this.routine[e.habit] : e.kind === 'boost-start'
          ? 'gets a cheer boost!' : e.queued ? 'has a cheer waiting!' : 'hears the crowd!';
        this.show({ ...ref, kind: 'routine', text: `${name} ${action}`, priority: 1 });
      }
      if (e.kind !== 'pass' || leader !== e.racerId || this.pending || this.requests >= 2) continue;
      this.pending = true;
      this.requests++;
      const version = this.version;
      void this.wait(this.scenario.highlightMs ?? 1200).then(current => {
        if (!current) return;
        this.pending = false;
        if (this.live && version === this.version && this.scenario.fail !== 'highlight')
          this.show({ ...ref, kind: 'highlight', text: `${name} leads the pack!`, priority: 2 });
      });
    }
  }
  async finish(record: FinishRecord) {
    if (record.raceId !== this.view.raceId) return fail<never>('recap','superseded','Round closed.');
    this.retire();
    this.publish({ captions: [] });
    if (!await this.wait(this.scenario.recapMs ?? 1600)) return fail<never>('recap','superseded','Round closed.');
    if (this.scenario.fail === 'recap') return fail<never>('recap','provider','Recap unavailable.');
    const evidence = cheerEvidence(record.events);
    const tail = { unused: 'No cheer used.', 'no-boost': 'Cheer accepted too late to boost.',
      clipped: 'Your boost lasted to the line!', boosted: 'Your cheer gave a burst of speed!' }[evidence];
    const line: Caption = { raceId: record.raceId, kind: 'recap', priority: 3,
      text: `${record.ranking[0]!.name} takes first! ${tail}`, timeMs: record.ranking[2]!.atMs,
      refs: record.events.filter(e => e.kind === 'finish' || e.kind === 'boost-start' || e.kind === 'cheer-accepted').map(e => e.seq) };
    if (this.mutedByTab) this.view = { ...this.view, captions: [line] };
    else this.show(line);
    return ok(line);
  }
}

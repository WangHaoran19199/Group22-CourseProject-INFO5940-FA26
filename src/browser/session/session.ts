import type { ConfirmedPet, PetDraft, Transcript } from '../../shared/pet';
import { fail, ok, type OperationError, type Result } from '../../shared/result';
import { RaceEngine } from '../engine/race-engine';
import type { TimedInput } from '../engine/types';
import { findExample } from '../pet/examples';
import { brief, makeRoster, publicRecord, publicUpdate } from './race-setup';
import type { Dependencies, PlayerIntent, ScreenState, SessionPort } from './ports';

type Editor = Extract<PlayerIntent, { kind: 'editor' }>;
let activation = 0;

export class Session implements SessionPort {
  private view: ScreenState;
  private listeners = new Set<() => void>();
  private unsubscribe: () => void;
  private previous?: ConfirmedPet;
  private attempt?: AbortController;
  private round?: AbortController;
  private engine?: RaceEngine;
  private inputs: TimedInput[] = [];
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private advancing = false;
  private hidden = false;
  private deadline = 0;

  constructor(private readonly deps: Dependencies) {
    this.view = { phase: 'creation', activation: ++activation, draft: null, commentary: deps.commentary.read() };
    this.unsubscribe = deps.commentary.subscribe(() => {
      if (!this.round || this.round.signal.aborted || this.advancing || this.hidden || this.view.waiting || this.view.error) return;
      const commentary = deps.commentary.read();
      if (commentary.raceId === this.view.roster?.setup.raceId) this.publish({ commentary });
    });
  }
  read() { return this.view; }
  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  }
  private publish(patch: Partial<ScreenState>) {
    this.view = { ...this.view, ...patch };
    this.listeners.forEach(fn => fn());
  }
  private cancel() {
    this.attempt?.abort();
    this.attempt = undefined;
  }
  private edit({ action, token }: Editor) {
    const { pet } = this.deps;
    this.cancel();
    if (action.kind === 'cancel') { this.publish({ reply: undefined }); return; }
    if (action.kind === 'changed') {
      this.publish({ phase:'creation', confirmed:undefined, reply:undefined, error:undefined });
      return;
    }
    const attempt = this.attempt = new AbortController();
    const done = (result: Result<PetDraft | Transcript | ConfirmedPet>) => {
      if (this.attempt !== attempt || attempt.signal.aborted) return;
      this.attempt = undefined;
      const draft = pet.current;
      let confirmed: ConfirmedPet | undefined;
      if (result.ok && action.kind === 'confirm') {
        const pair = result.value as ConfirmedPet;
        if (draft?.sessionId !== pair.sessionId || draft.revision !== pair.revision) return;
        confirmed = this.previous = pair;
      }
      this.publish({ phase: confirmed ? 'ready' : 'creation', confirmed, draft,
        artwork: draft ? pet.matchingArtwork(draft, this.previous) : undefined,
        reply:{ token, result }, error: !result.ok && result.error.category !== 'superseded' ? result.error : undefined });
    };
    this.publish({ phase:'creation', confirmed:undefined, reply:undefined, error:undefined });
    const draft = pet.current;
    switch (action.kind) {
      case 'example': {
        const example = findExample(action.id);
        this.previous = undefined;
        if (example) done(ok(pet.loadExample(example)));
        else done(fail('confirmPet','input','Choose an available example.'));
        break;
      }
      case 'edit':
        done(draft ? pet.edit(draft,action.change) : fail('editCard','input','Review the pet first.'));
        break;
      case 'interpret':
        this.previous = undefined;
        void pet.interpret(action.input).then(done);
        break;
      case 'transcribe': void pet.transcribe(action.clip).then(done); break;
      case 'confirm':
        if (draft) void pet.confirm(draft,this.previous,attempt.signal).then(done);
        else done(fail('confirmPet','input','Review the pet first.'));
    }
  }
  dispatch(intent: PlayerIntent) {
    const s = this.view;
    if (s.phase === 'closed') return;
    switch (intent.kind) {
      case 'editor':
        if ((s.phase === 'creation' || s.phase === 'ready') && s.activation === intent.activation) this.edit(intent);
        break;
      case 'start':
        if (s.phase === 'ready' && s.activation === intent.activation && s.confirmed && s.draft === this.deps.pet.current)
          this.prepare();
        break;
      case 'sound':
        this.deps.commentary.setSound(intent.enabled);
        this.publish({ commentary: { ...s.commentary, sound:intent.enabled, voice:this.deps.commentary.read().voice } });
        break;
      case 'visibility':
        this.hidden = intent.hidden;
        this.deps.commentary.hidden(intent.hidden || !!s.error);
        if (!this.hidden && this.round) {
          if (s.waiting && this.deps.now() >= this.deadline) this.timeout(s.waiting);
          else if (!s.error) this.publish({ commentary:this.deps.commentary.read() });
        }
        break;
      case 'cheer':
        if (s.phase === 'racing' && s.roster?.setup.raceId === intent.raceId && s.update?.snapshot.cheer === 'available'
          && intent.atMs >= 0 && Number.isFinite(intent.atMs)) {
          this.inputs.push({ ...intent, racerId:s.roster.setup.playerId });
          this.advanceTo(intent.atMs);
        }
        break;
      case 'back':
        if (this.round) {
          this.retire();
          this.publish({ phase:'ready', activation:++activation, commentary:this.deps.commentary.read() });
        }
        break;
      case 'replay':
        if (s.phase === 'results') { this.retire(); this.prepare(); }
        break;
      case 'restart':
      case 'exit':
        this.cancel();
        this.unsubscribe();
        this.retire();
        this.deps.pet.reset();
        this.previous = undefined;
        this.view = { phase:'closed', activation:++activation, draft:null, commentary:this.deps.commentary.read() };
        this.publish({});
        this.listeners.clear();
    }
  }
  private later(ms: number, task: () => void) {
    const owner = this.round;
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      if (owner && this.round === owner) task();
    }, ms);
    this.timers.add(timer);
  }
  private clearTimers() {
    this.timers.forEach(clearTimeout);
    this.timers.clear();
  }
  private retire() {
    if (!this.round) return;
    const round = this.round;
    this.round = undefined;
    round.abort();
    this.clearTimers();
    this.inputs = [];
    this.engine = undefined;
    this.deps.commentary.clearRace();
    this.deps.commentary.hidden(this.hidden);
    const { activation, confirmed, draft, artwork } = this.view;
    this.view = { phase:'ready', activation, confirmed, draft, artwork, commentary:this.deps.commentary.read() };
  }
  private problem(error: OperationError) {
    this.clearTimers();
    this.round?.abort();
    this.deps.commentary.clearRace();
    this.deps.commentary.hidden(true);
    this.publish({ error, waiting:undefined, longWait:false });
  }
  private timeout(operation: 'prepareLines'|'recap') {
    this.problem({operation, category:'network', message:'No response within 15 seconds.'});
  }
  private watch(operation: 'prepareLines'|'recap') {
    this.deadline = this.deps.now() + 15000;
    this.later(5000, () => {
      if (this.deps.now() >= this.deadline) this.timeout(operation);
      else this.publish({ longWait:true });
    });
    this.later(15000, () => this.timeout(operation));
  }
  private async prepare() {
    const { newId, newSeed, loadArt, commentary } = this.deps;
    const round = this.round = new AbortController();
    const { confirmed, draft } = this.view;
    this.cancel();
    this.watch('prepareLines');
    try {
      const roster = makeRoster(confirmed!, draft?.exampleId, newId(), newSeed());
      this.publish({ phase:'preparing', roster, waiting:'prepareLines', reply:undefined, error:undefined });
      const [response] = await Promise.all([commentary.prepare(brief(roster.setup)), loadArt(roster, round.signal)]);
      if (round.signal.aborted) return;
      if (this.deps.now() >= this.deadline) return this.timeout('prepareLines');
      if (!response.ok) return this.problem(response.error);
      this.clearTimers();
      const go = this.deps.now()+3000;
      commentary.showOpening(roster.setup.raceId);
      const tick = () => {
        const remaining = go - this.deps.now();
        if (remaining > 0) {
          this.publish({ phase:'countdown', countdown:Math.ceil(remaining/1000), longWait:false,
            commentary:commentary.read(), waiting:undefined });
          this.later(Math.min(1000,remaining),tick);
        } else {
          this.engine = new RaceEngine();
          const update = this.engine.start(roster.setup);
          commentary.observe(publicUpdate(update));
          this.publish({ phase:'racing', goAt:go, update, countdown:undefined, commentary:commentary.read() });
        }
      };
      tick();
    } catch {
      if (!round.signal.aborted) {
        this.publish({phase:'preparing'});
        this.problem({ operation:'confirmPet', category:'input', message:'Unable to load the race artwork.' });
      }
    }
  }
  advanceTo(time: number) {
    if (!this.engine || this.view.phase !== 'racing' || !this.round || this.advancing) return;
    this.advancing = true;
    const round = this.round;
    const { commentary } = this.deps;
    try {
      const update = this.engine.advanceTo(time,this.inputs.splice(0));
      const record = this.engine.result();
      if (record) performance.mark('race-terminal');
      commentary.observe(publicUpdate(update));
      if (!record) {
        this.publish({ update, commentary:commentary.read() });
        return;
      }
      this.watch('recap');
      const pending = commentary.finish(publicRecord(record));
      this.publish({ phase:'results', update, record, waiting:'recap', commentary:commentary.read() });
      void pending.then(response => {
        if (round.signal.aborted) return;
        if (this.deps.now() >= this.deadline) return this.timeout('recap');
        if (!response.ok) return this.problem(response.error);
        this.clearTimers();
        this.publish({ waiting:undefined, longWait:false, commentary:commentary.read() });
      });
    } finally { this.advancing = false; }
  }
}

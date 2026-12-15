// Pet creation as a short game-style sequence of steps (US-01 to US-05):
//   start → draw → describe → send → check → ready
// Each step is its own screen. Back (in-app or the browser's back button)
// returns to the previous step with all inputs kept.

import { HABITS, HABIT_IDS, LIMITS, MOTION_OPTIONS, type ConfirmedPet, type CreationInput, type HabitId, type PetDraft, type Transcript, type CardEdit } from '../../shared/pet';
import type { OperationError, Result } from '../../shared/result';
import { DrawingPad } from '../pet/drawing-pad';
import { BRUSHES, BRUSH_IDS, PALETTE, type BrushId } from '../pet/strokes';
import { EXAMPLE_STYLE, PREPARED_EXAMPLES } from '../pet/examples';
import type { EditorAction, SessionPort } from '../session/ports';
import { VoiceRecorder } from '../pet/recorder';
import { h, show } from './dom';

export interface PetCreationViewOptions {
  session: SessionPort;
  mockMode?: boolean;
}

export const STEPS = ['start', 'draw', 'describe', 'send', 'check', 'ready'] as const;
export type StepId = (typeof STEPS)[number];

interface VoiceAttempt {
  phase: 'permission' | 'recording' | 'processing';
}

/** Steps shown in the progress bar (start is the title screen). */
const PROGRESS: ReadonlyArray<[StepId, string]> = [
  ['draw', 'Draw'],
  ['describe', 'Describe'],
  ['send', 'Send'],
  ['check', 'Check'],
  ['ready', 'Ready'],
];

/** Small "(optional)" tags next to step titles (FR-01: any one input is enough). */
const OPTIONAL_TAGS: Partial<Record<StepId, string>> = {
  draw: 'Optional',
  describe: 'Optional if you drew',
};

/** Ink-line icons (24px grid, drawn with the page's 3px-line style). */
const ICONS: Record<string, string> = {
  create: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 7l3 3"/>',
  check: '<rect x="4" y="4" width="16" height="16"/><path d="M8 12l3 3 5-6"/>',
  race: '<path d="M6 21V4"/><path d="M6 4h12l-3 4 3 4H6"/>',
  results: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M12 13v4M8 20h8M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4"/>',
};

const icon = (name: keyof typeof ICONS): SVGSVGElement => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'icon');
  svg.innerHTML = ICONS[name]!; // static markup defined above, never user text
  return svg;
};

/** How a round works (vision.md), as a compact icon strip. */
const HOW_TO_PLAY: ReadonlyArray<[keyof typeof ICONS, string, string]> = [
  ['create', 'Create', 'Draw, type or say a pet; pick up to 2 habits'],
  ['check', 'Check', 'Fix anything, then confirm'],
  ['race', 'Race', '~30 s vs 2 computer pets, one cheer'],
  ['results', 'Results', 'Ranking, recap, replay'],
];

const isStep = (v: string): v is StepId => (STEPS as readonly string[]).includes(v);

const speedLines = (): HTMLElement =>
  h('span', { class: 'speed-lines', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i'));

export class PetCreationView {
  readonly root: HTMLElement;
  private readonly session: SessionPort;
  private activation: number;
  private suspended = false;
  private readonly disabled = new Set<HTMLButtonElement | HTMLTextAreaElement | HTMLInputElement>();
  private resolveReply?: (value: Result<unknown>) => void;
  private token?: symbol;

  private issue(action: EditorAction) {
    this.resolveReply?.({ok:false,error:{operation:'confirmPet',category:'superseded',message:'Request cancelled.'}});
    this.resolveReply = undefined;
    const token = this.token = Symbol();
    this.session.dispatch({kind:'editor',activation:this.activation,token,action});
    return this.session.read().reply;
  }
  private request<T>(action: EditorAction): Promise<Result<T>> {
    const reply = this.issue(action);
    if (reply?.token === this.token && reply) return Promise.resolve(reply.result as Result<T>);
    return new Promise(resolve => { this.resolveReply = value => resolve(value as Result<T>); });
  }
  receive() {
    const reply = this.session.read().reply;
    if (!this.suspended && reply && reply.token === this.token && this.resolveReply) {
      this.resolveReply(reply.result);
      this.resolveReply = undefined;
    }
  }
  private get draft() { return this.session.read().draft; }
  private get confirmed() { return this.session.read().confirmed; }
  private readonly mockMode: boolean;
  private readonly pad: DrawingPad;
  private readonly recorder = new VoiceRecorder();
  private readonly screens = {} as Record<StepId, HTMLElement>;
  private readonly progress: HTMLElement;
  private current: StepId = 'start';
  /** Inputs associated with the current draft, including a bundled example. */
  private sentKey = '';
  private drawVersion = 0;
  private submission: { inputKey: string } | undefined;
  private voiceAttempt: VoiceAttempt | undefined;
  private confirmation: AbortController | undefined;
  private readonly onPageHide = () => {
    this.cancelVoiceAttempt();
    this.cancelConfirmation();
  };
  /** True when the card changed after the last confirmation. */
  private cardEdited = false;
  // draw / describe
  private readonly brushButtons: HTMLButtonElement[];
  private readonly swatches: HTMLButtonElement[];
  private readonly eraserButton: HTMLButtonElement;
  private readonly undoButton: HTMLButtonElement;
  private readonly strokeBadge: HTMLElement;
  private readonly drawNext: HTMLButtonElement;
  private readonly textInput: HTMLTextAreaElement;
  private readonly textCount: HTMLElement;
  private readonly recordButton: HTMLButtonElement;
  private readonly voiceStatus: HTMLElement;
  private readonly transcriptInput: HTMLTextAreaElement;
  private readonly transcriptRow: HTMLElement;
  private readonly describeNext: HTMLButtonElement;
  private readonly describeError: HTMLElement;
  // send
  private readonly sendList: HTMLElement;
  private readonly disclosure: HTMLElement;
  private readonly submitButton: HTMLButtonElement;
  private readonly sendError: HTMLElement;
  // check
  private readonly reviewBody: HTMLElement;
  private readonly artworkDisclosure: HTMLElement;
  private readonly reviewError: HTMLElement;
  private readonly confirmButton: HTMLButtonElement;
  // ready
  private readonly readyBody: HTMLElement;

  constructor({ session, mockMode = false }: PetCreationViewOptions) {
    this.session = session;
    this.activation = session.read().activation;
    this.mockMode = mockMode;

    // ---- start ------------------------------------------------------------
    this.screens.start = this.screen(
      'start',
      'Draw & Dash',
      h(
        'ol',
        { class: 'how-to', 'data-testid': 'how-to-play', 'aria-label': 'How to play' },
        ...HOW_TO_PLAY.map(([name, label, tip], i) =>
          h('li', { class: `how-step how-${name}`, title: tip }, icon(name), h('span', { class: 'how-title', text: label }), h('span', { class: 'sr-only', text: `: ${tip}` }), i < HOW_TO_PLAY.length - 1 ? h('span', { class: 'how-arrow', 'aria-hidden': 'true', text: '→' }) : null),
        ),
      ),
      h('p', { class: 'lead', text: 'Invent a pet. Give it habits. Watch it race.' }),
      h(
        'div',
        { class: 'start-actions' },
        h('button', { type: 'button', class: 'btn btn-primary btn-big', 'data-testid': 'start-create', onclick: () => this.go('draw') }, speedLines(), 'Create a pet'),
        h('span', { class: 'hint', text: 'Draw it, type it, or say it — any one is enough.' }),
      ),
      h('hr', { class: 'ink' }),
      h('h3', { class: 'label', text: 'Or quick play with a ready pet' }),
      h(
        'div',
        { class: 'example-grid' },
        ...PREPARED_EXAMPLES.map((ex) =>
          h(
            'button',
            { type: 'button', class: 'card example-card', 'data-testid': `example-${ex.id}`, onclick: () => this.openExample(ex.id) },
            h('img', { src: ex.sprite.imageDataUrl, alt: '', class: 'example-sprite' }),
            h('span', { class: 'card-title', text: ex.card.name }),
            h('span', { class: 'hint', text: ex.label }),
            EXAMPLE_STYLE[ex.id] ? h('span', { class: 'badge style-badge', text: EXAMPLE_STYLE[ex.id]! }) : null,
          ),
        ),
      ),
    );

    // ---- draw -------------------------------------------------------------
    const canvas = h('canvas', { width: 640, height: 400, class: 'pad', 'data-testid': 'drawing-canvas', 'aria-label': 'Drawing canvas' });
    this.pad = new DrawingPad(canvas);
    this.pad.onChange = () => {
      this.drawVersion++;
      this.refreshInputs();
    };
    this.brushButtons = BRUSH_IDS.map((id) =>
      h('button', { type: 'button', class: `btn btn-tool brush-btn brush-${id}`, 'data-testid': `brush-${id}`, 'aria-pressed': String(id === this.pad.brush), onclick: () => this.setBrush(id) }, h('span', { class: 'brush-sample', 'aria-hidden': 'true' }), BRUSHES[id].label),
    );
    this.swatches = PALETTE.map((c) =>
      h('button', { type: 'button', class: 'swatch', style: `--swatch: ${c.value}`, title: c.name, 'aria-label': `${c.name} color`, 'data-testid': `color-${c.name.toLowerCase()}`, 'aria-pressed': String(c.value === this.pad.color), onclick: () => this.setColor(c.value) }),
    );
    this.eraserButton = h('button', { type: 'button', class: 'btn btn-tool', text: 'Stroke eraser', 'aria-pressed': 'false', 'data-testid': 'eraser', onclick: () => this.setTool('eraser') });
    this.undoButton = h('button', { type: 'button', class: 'btn btn-tool', text: 'Undo', 'data-testid': 'draw-undo', onclick: () => this.pad.undo() });
    this.strokeBadge = h('span', { class: 'badge', 'data-testid': 'stroke-count' });
    this.drawNext = h('button', { type: 'button', class: 'btn btn-primary', 'data-testid': 'next-draw', onclick: () => this.go('describe') }, speedLines(), 'Skip drawing');
    this.screens.draw = this.screen(
      'draw',
      'Draw your pet',
      h('p', { class: 'hint', text: 'Your lines become the racer, exactly as you draw them. Rather not draw? Skip — you can describe it instead.' }),
      h(
        'div',
        { class: 'draw-layout' },
        h(
          'div',
          {},
          h('div', { class: 'toolbar', role: 'group', 'aria-label': 'Brush' }, ...this.brushButtons, h('span', { class: 'tool-sep', 'aria-hidden': 'true' }), this.eraserButton),
          h('div', { class: 'palette', role: 'group', 'aria-label': 'Color', 'data-testid': 'palette' }, ...this.swatches),
          h('div', { class: 'pad-frame' }, canvas),
          h(
            'div',
            { class: 'toolbar' },
            this.undoButton,
            h('button', { type: 'button', class: 'btn btn-tool', text: 'Clear canvas', 'data-testid': 'clear', onclick: () => this.pad.clear() }),
            this.strokeBadge,
          ),
        ),
        h(
          'aside',
          { class: 'card checklist', 'data-testid': 'draw-checklist' },
          h('h3', { class: 'label', text: 'Tips for a great racer' }),
          h('ul', {}, ...['A body', 'A head and face', 'Legs or feet (optional)', 'Facing right →'].map((t) => h('li', { text: t }))),
          h('p', { class: 'hint', text: 'No legs? That is fine — we will ask how it gets around.' }),
        ),
      ),
      h('div', { class: 'nav' }, this.backButton(), this.drawNext),
    );

    // ---- describe ---------------------------------------------------------
    this.textInput = h('textarea', { rows: 3, maxlength: LIMITS.maxTextChars, placeholder: 'A blue pet with three ears that loves snacks…', 'data-testid': 'text-input', oninput: () => this.refreshInputs() });
    this.textCount = h('span', { class: 'hint' });
    this.recordButton = h('button', { type: 'button', class: 'btn btn-aqua', 'data-testid': 'record', onclick: () => void this.toggleRecording() }, h('span', { class: 'rec-dot', 'aria-hidden': 'true' }), 'Record');
    this.voiceStatus = h('span', { class: 'hint', 'aria-live': 'polite', text: this.voiceDisclosure() });
    this.transcriptInput = h('textarea', { rows: 2, maxlength: LIMITS.maxTranscriptChars, 'data-testid': 'transcript', oninput: () => this.refreshInputs() });
    this.transcriptRow = h('label', { class: 'field' }, h('span', { class: 'label', text: 'What we heard — fix any word' }), this.transcriptInput);
    show(this.transcriptRow, false);
    this.recorder.onAutoStop = () => void this.toggleRecording();
    this.describeError = h('p', { class: 'error', role: 'alert' });
    this.describeNext = h('button', { type: 'button', class: 'btn btn-primary', 'data-testid': 'next-describe', onclick: () => this.go('send') }, speedLines(), 'Next');
    this.screens.describe = this.screen(
      'describe',
      'Tell us about it',
      h('p', { class: 'hint', text: 'Looks, personality, favourite snack… Type it, say it, or both. Optional if you drew.' }),
      h('label', { class: 'field' }, h('span', { class: 'label', text: 'Type it (optional)' }), this.textInput, this.textCount),
      h('div', { class: 'field' }, h('span', { class: 'label', text: 'Or say it (optional)' }), h('div', { class: 'toolbar' }, this.recordButton, this.voiceStatus), this.transcriptRow),
      this.describeError,
      h('div', { class: 'nav' }, this.backButton(), this.describeNext),
    );

    // ---- send -------------------------------------------------------------
    this.sendList = h('ul', { class: 'send-list' });
    this.disclosure = h('p', { class: 'disclosure', 'data-testid': 'disclosure', 'aria-live': 'polite' });
    this.sendError = h('p', { class: 'error', role: 'alert' });
    this.submitButton = h('button', { type: 'button', class: 'btn btn-primary btn-big', 'data-testid': 'submit', onclick: () => void this.submit() }, speedLines(), 'Create pet');
    this.screens.send = this.screen(
      'send',
      'Ready to send?',
      this.sendList,
      this.disclosure,
      this.sendError,
      h('div', { class: 'nav' }, this.backButton(), this.submitButton),
    );

    // ---- check ------------------------------------------------------------
    this.reviewBody = h('div', { class: 'review' });
    this.artworkDisclosure = h('p', { class: 'disclosure', 'data-testid': 'artwork-disclosure', 'aria-live': 'polite' });
    show(this.artworkDisclosure, false);
    this.reviewError = h('p', { class: 'error', role: 'alert' });
    this.confirmButton = h('button', { type: 'button', class: 'btn btn-primary', 'data-testid': 'confirm', onclick: () => void this.confirm() }, speedLines(), 'Confirm pet');
    this.screens.check = this.screen(
      'check',
      'Check your pet',
      this.reviewBody,
      this.artworkDisclosure,
      this.reviewError,
      h('div', { class: 'nav' }, this.backButton('back'), this.confirmButton),
    );

    // ---- ready ------------------------------------------------------------
    this.readyBody = h('div', { class: 'ready' });
    this.screens.ready = this.screen('ready', 'Ready to race!', this.readyBody);

    this.progress = h('ol', { class: 'progress', 'aria-label': 'Steps' });
    this.root = h('div', { class: 'pet-creation' }, this.progress, ...STEPS.map((s) => this.screens[s]));
    this.screens.ready.setAttribute('data-testid', 'confirmed-screen');
    this.screens.check.setAttribute('data-testid', 'review-screen');

    for (const name of ['click','input','change','keydown','submit','pointerdown','pointermove','pointerup']) {
      this.root.addEventListener(name, event => {
        const node = event.target as HTMLElement;
        if (this.suspended || node.closest('[hidden]')) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      }, true);
    }
    this.refreshInputs();
    this.fromHash();
  }

  // -- navigation ---------------------------------------------------------------

  private screen(id: StepId, title: string, ...children: (Node | null)[]): HTMLElement {
    const heading = h('h2', { class: id === 'start' ? 'display' : 'heading', tabindex: '-1', text: title });
    const tag = OPTIONAL_TAGS[id];
    const head = tag ? h('div', { class: 'title-row' }, heading, h('span', { class: 'badge badge-optional', 'data-testid': `optional-${id}`, text: tag })) : heading;
    // The start screen shows its how-to strip beside the title.
    const [first, ...rest] = id === 'start' ? children : [null, ...children];
    const top = id === 'start' && first ? h('div', { class: 'start-head' }, head, first) : head;
    const section = h('section', { class: `screen screen-${id}`, 'data-step': id }, top, ...rest);
    section.hidden = true;
    return section;
  }

  private backButton(testId = 'back-step'): HTMLButtonElement {
    return h('button', { type: 'button', class: 'btn btn-ghost', text: '← Back', 'data-testid': testId, onclick: () => this.back() });
  }

  private nav(testId: string, label: string, next: () => void): HTMLElement {
    return h(
      'div',
      { class: 'nav' },
      this.backButton(),
      h('button', { type: 'button', class: 'btn btn-primary', 'data-testid': testId, onclick: next }, speedLines(), label),
    );
  }

  /** Is the step reachable with the current state? */
  private allowed(step: StepId): boolean {
    // Check shows the interpretation of the inputs as sent; if the inputs
    // changed since, the player must send again first.
    if (step === 'check') return !this.submission && this.draft !== null && this.sentKey === this.inputKey();
    if (step === 'ready') return this.allowed('check') && this.confirmed !== undefined && this.draft?.revision === this.confirmed.revision && !this.cardEdited;
    if (step === 'send') return this.hasInput();
    return true;
  }

  /** Moves forward to a step and records it in browser history. */
  go(step: StepId): void {
    this.releaseDepartingWork(step);
    if (location.hash === `#${step}`) this.render(step);
    else location.hash = step;
  }

  private back(): void {
    this.onPageHide();
    if (history.length > 1 && this.current !== 'start') history.back();
    else this.go('start');
  }

  fromHash(): void {
    if (this.suspended) return;
    const raw = location.hash.replace(/^#/, '');
    let step: StepId = 'start';
    if (isStep(raw)) {
      // Fall back to the nearest earlier step that is still reachable.
      for (let i = STEPS.indexOf(raw); i >= 0; i--) {
        if (this.allowed(STEPS[i]!)) {
          step = STEPS[i]!;
          break;
        }
      }
    }
    if (raw !== step) history.replaceState(null, '', `#${step}`);
    this.render(step);
  }

  private releaseDepartingWork(step: StepId): void {
    if (this.current === 'describe' && step !== 'describe') this.cancelVoiceAttempt();
    if (this.current === 'check' && step !== 'check') this.cancelConfirmation();
  }

  private render(step: StepId): void {
    this.releaseDepartingWork(step);
    this.current = step;
    if (step === 'draw') this.pad.resume();
    else this.pad.suspend();
    for (const s of STEPS) show(this.screens[s], s === step);
    if (step === 'send') this.renderSend();
    if (step === 'check' && this.draft) {
      // Coming back from "ready" to edit: keep the confirmed artwork for reuse.
      this.renderCard(this.draft);
    }
    this.renderProgress();
    this.screens[step].querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }

  private renderProgress(): void {
    show(this.progress, this.current !== 'start');
    const index = PROGRESS.findIndex(([id]) => id === this.current);
    const fromExample = this.draft?.exampleId !== undefined && (this.current === 'check' || this.current === 'ready');
    const skipped = (id: StepId): boolean => {
      if (fromExample) return id === 'draw' || id === 'describe' || id === 'send';
      if (id === 'draw') return this.pad.strokeCount === 0;
      if (id === 'describe') return !this.textInput.value.trim() && !this.transcriptText();
      return false;
    };
    this.progress.replaceChildren(
      ...PROGRESS.map(([id, label], i) => {
        const state = i === index ? 'now' : i < index ? (skipped(id) ? 'skipped' : 'done') : '';
        const reachable = i !== index && this.allowed(id);
        return h(
          'li',
          { class: state, 'data-testid': `step-${id}`, 'data-state': state || 'todo' },
          h(
            'button',
            {
              type: 'button',
              class: 'step-btn',
              'aria-current': i === index ? 'step' : undefined,
              disabled: !reachable && i !== index,
              title: reachable ? `Go to ${label}` : i === index ? undefined : 'Finish the earlier steps first',
              onclick: () => {
                if (reachable) this.go(id);
              },
            },
            h('span', { class: 'dot', text: String(i + 1) }),
            h('span', { class: 'step-label', text: state === 'skipped' ? `${label} · skipped` : label }),
          ),
        );
      }),
    );
  }

  // -- inputs -------------------------------------------------------------------

  private setTool(tool: 'pen' | 'eraser'): void {
    this.pad.tool = tool;
    this.eraserButton.setAttribute('aria-pressed', String(tool === 'eraser'));
    this.brushButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(tool === 'pen' && BRUSH_IDS[i] === this.pad.brush)));
  }

  private setBrush(id: BrushId): void {
    this.pad.brush = id;
    this.setTool('pen');
  }

  /** Picking a color also switches back from the eraser to drawing. */
  private setColor(value: string): void {
    this.pad.color = value;
    this.swatches.forEach((b, i) => b.setAttribute('aria-pressed', String(PALETTE[i]!.value === value)));
    this.setTool('pen');
  }

  private transcriptText(): string {
    return this.transcriptRow.hidden ? '' : this.transcriptInput.value.trim();
  }

  private hasInput(): boolean {
    return this.pad.strokeCount > 0 || this.textInput.value.trim() !== '' || this.transcriptText() !== '';
  }

  private inputKey(): string {
    return JSON.stringify([this.pad.strokeCount ? this.drawVersion : 0, this.textInput.value.trim(), this.transcriptText()]);
  }

  private selectedInput(): CreationInput {
    const input: CreationInput = {};
    const drawing = this.pad.strokeCount > 0 ? this.pad.toDrawing() : null;
    if (drawing) input.drawing = drawing;
    if (this.textInput.value.trim()) input.text = this.textInput.value.trim();
    if (this.transcriptText()) input.transcript = this.transcriptText();
    return input;
  }

  private refreshInputs(): void {
    if (this.sentKey && this.sentKey !== this.inputKey() && this.confirmed) this.issue({kind:'changed'});
    if (this.submission && this.submission.inputKey !== this.inputKey()) {
      this.releaseSubmission();
      this.issue({kind:'changed'});
    }
    this.showError(this.sendError,null);
    const n = this.pad.strokeCount;
    this.undoButton.disabled = n === 0;
    this.strokeBadge.textContent = n === 0 ? 'Empty' : `${n} stroke${n === 1 ? '' : 's'}`;
    this.strokeBadge.classList.toggle('badge-on', n > 0);
    this.setLabel(this.drawNext, n > 0 ? 'Next' : 'Skip drawing');
    this.textCount.textContent = `${this.textInput.value.length}/${LIMITS.maxTextChars}`;
    this.describeNext.disabled = !this.hasInput();
    this.showError(this.describeError,null);
    this.describeError.textContent = this.hasInput() ? '' : 'Draw something or describe your pet to continue.';
    if (this.current === 'send') this.renderSend();
    this.renderProgress();
  }

  private renderSend(): void {
    if (this.draft?.exampleId && this.allowed('check')) {
      this.sendList.replaceChildren();
      this.disclosure.textContent = 'This example uses its bundled card and artwork.';
      this.submitButton.disabled = this.submission !== undefined;
      return;
    }
    const items: Array<[string, boolean]> = [
      ['Your drawing', this.pad.strokeCount > 0],
      ['Your description', this.textInput.value.trim() !== ''],
      ['Your spoken words (transcript)', this.transcriptText() !== ''],
    ];
    this.sendList.replaceChildren(
      ...items.map(([label, on]) =>
        h('li', { class: on ? 'on' : 'off' }, h('span', { class: `badge ${on ? 'badge-on' : ''}`, text: on ? 'Sending' : 'Not used' }), ` ${label}`),
      ),
    );
    const parts = items.filter(([, on]) => on).map(([l]) => l.toLowerCase());
    if (parts.length === 0) {
      this.disclosure.textContent = 'Nothing to send yet. Go back and draw or describe your pet.';
    } else {
      this.disclosure.textContent = this.mockMode
        ? `This mock interprets ${parts.join(', ')} locally.`
        : `When you press Create pet, ${parts.join(', ')} will be sent to OpenAI to interpret your pet.`;
    }
    this.submitButton.disabled = this.submission !== undefined || parts.length === 0;
  }

  private showError(target: HTMLElement, error: OperationError | null, retryMessage?: string): void {
    const canRetry = error?.category === 'provider' || error?.category === 'network';
    const recovery = target.nextElementSibling;
    if (recovery?.classList.contains('editor-restart')) recovery.remove();
    if (canRetry) target.after(h('button',{type:'button',class:'btn btn-ghost editor-restart',
      text:'Restart',onclick:()=>this.startOver(),'data-testid':'restart-creation'}));
    target.textContent = (canRetry ? retryMessage : undefined) ?? error?.message ?? '';
  }

  private setBusy(button: HTMLButtonElement, label: string | null): void {
    button.disabled = label !== null;
    button.classList.toggle('busy', label !== null);
    const text = [...button.childNodes].find((n) => n.nodeType === Node.TEXT_NODE);
    if (!button.dataset.label) button.dataset.label = text?.textContent ?? '';
    if (text) text.textContent = label ?? button.dataset.label;
  }

  private voiceDisclosure(): string {
    const destination = this.mockMode
      ? 'This mock uses a local transcript.'
      : 'Your recording is sent to OpenAI to transcribe.';
    return `Up to ${LIMITS.maxAudioMs / 1000} seconds. ${destination}`;
  }

  private resetVoiceControls(status = this.voiceDisclosure()): void {
    this.voiceAttempt = undefined;
    this.recordButton.disabled = false;
    this.recordButton.classList.remove('recording');
    this.setLabel(this.recordButton, 'Record');
    this.voiceStatus.textContent = status;
  }

  private cancelVoiceAttempt(): void {
    if (!this.voiceAttempt) return;
    this.recorder.releaseCapture();
    if (this.voiceAttempt.phase === 'processing') this.issue({kind:'cancel'});
    this.resetVoiceControls();
  }

  private async toggleRecording(): Promise<void> {
    const active = this.voiceAttempt;
    if (active && active.phase !== 'recording') return;
    this.showError(this.describeError, null);
    if (!active) {
      const attempt: VoiceAttempt = { phase: 'permission' };
      this.voiceAttempt = attempt;
      this.recordButton.disabled = true;
      this.voiceStatus.textContent = 'Waiting for microphone permission…';
      const started = await this.recorder.startRecording();
      if (this.voiceAttempt !== attempt) return;
      if (location.hash !== '#describe') {
        this.cancelVoiceAttempt();
        return;
      }
      if (!started.ok) {
        this.resetVoiceControls();
        if (started.error.category !== 'superseded') this.showError(this.describeError, started.error);
        return;
      }
      attempt.phase = 'recording';
      this.recordButton.disabled = false;
      this.setLabel(this.recordButton, 'Stop');
      this.recordButton.classList.add('recording');
      this.voiceStatus.textContent = 'Recording…';
      return;
    }
    active.phase = 'processing';
    this.recordButton.disabled = true;
    this.recordButton.classList.remove('recording');
    const clip = await this.recorder.stopRecording();
    if (this.voiceAttempt !== active || location.hash !== '#describe') return;
    if (!clip.ok) {
      this.resetVoiceControls();
      if (clip.error.category !== 'superseded') this.showError(this.describeError, clip.error);
      return;
    }
    this.voiceStatus.textContent = this.mockMode ? 'Preparing a mock transcript…' : 'Sending your recording to OpenAI to transcribe…';
    const transcript = await this.request<Transcript>({kind:'transcribe',clip:clip.value});
    if (this.voiceAttempt !== active || location.hash !== '#describe') return;
    if (!transcript.ok) {
      this.resetVoiceControls();
      if (transcript.error.category !== 'superseded') this.showError(this.describeError, transcript.error, 'Transcription failed. Record again or enter text.');
      return;
    }
    this.resetVoiceControls(`Check the words below. ${this.voiceDisclosure()}`);
    this.transcriptInput.value = transcript.value.text;
    show(this.transcriptRow, true);
    this.refreshInputs();
  }

  private setLabel(button: HTMLButtonElement, label: string): void {
    const text = [...button.childNodes].find((n) => n.nodeType === Node.TEXT_NODE);
    if (text) text.textContent = label;
  }

  private async submit(): Promise<void> {
    if (this.submission) return;
    if (this.draft?.exampleId && this.allowed('check')) {
      this.go('check');
      return;
    }
    this.showError(this.sendError, null);
    const submission = { inputKey: this.inputKey() };
    this.submission = submission;
    this.setBusy(this.submitButton, 'Reading your pet…');
    const result = await this.request<PetDraft>({kind:'interpret',input:this.selectedInput()});
    if (this.submission !== submission) return;
    this.releaseSubmission();
    this.renderSend();
    if (!result.ok) {
      if (result.error.category !== 'superseded') {
        this.showError(this.sendError, result.error, 'We couldn’t interpret your pet. Select Create pet to try again.');
      }
      return;
    }
    this.sentKey = submission.inputKey;
    this.cardEdited = false;
    if (this.current === 'send' && location.hash === '#send' && this.allowed('check')) this.go('check');
    else this.renderProgress();
  }

  private releaseSubmission(): void {
    if (!this.submission) return;
    this.submission = undefined;
    this.setBusy(this.submitButton, null);
  }

  private openExample(id: string): void {
    const example = PREPARED_EXAMPLES.find((e) => e.id === id);
    if (!example) return;
    this.cancelVoiceAttempt();
    this.cancelConfirmation();
    this.releaseSubmission();
    this.pad.resume();
    this.pad.clear();
    this.pad.suspend();
    const draft = this.issue({kind:'example',id:example.id});
    if (!draft?.result.ok || !this.draft) return;
    this.textInput.value = this.draft.source.text ?? '';
    this.transcriptInput.value = this.draft.source.transcript ?? '';
    show(this.transcriptRow, this.transcriptInput.value !== '');
    this.showError(this.reviewError,null);
    this.sentKey = this.inputKey();
    this.cardEdited = false;
    this.refreshInputs();
    this.go('check');
  }

  // -- check --------------------------------------------------------------------

  private applyEdit(change: CardEdit): void {
    if (this.confirmation) return;
    const draft = this.draft;
    if (!draft) return;
    const result = this.issue({kind:'edit',change})!.result as Result<PetDraft>;
    if (!result.ok) {
      this.showError(this.reviewError, result.error);
      this.renderCard(draft);
      return;
    }
    this.showError(this.reviewError, null);
    this.cardEdited = true;
    this.renderCard(result.value);
    this.renderProgress();
  }

  private renderCard(draft: PetDraft): void {
    const { card } = draft;
    const locked = this.confirmation !== undefined;
    const imageUrl = draft.source.drawing?.pngDataUrl ?? this.session.read().artwork?.imageDataUrl;
    show(this.artworkDisclosure, !imageUrl);
    this.artworkDisclosure.textContent = this.mockMode
      ? 'Confirm to create artwork locally in this mock.'
      : 'If live AI is enabled, confirming sends the appearance shown here to OpenAI to generate artwork.';
    const art = imageUrl
      ? h('img', { src: imageUrl, alt: `Artwork for ${card.name}`, class: 'sprite', 'data-testid': 'sprite-preview' })
      : h('div', { class: 'sprite sprite-empty' }, h('span', { text: 'Art will be drawn from your words when you confirm' }));

    const input = (testId: string, value: string, max: number, onChange: (v: string) => void) =>
      h('input', { value, maxlength: max, disabled: locked, 'data-testid': testId, onchange: (e: Event) => onChange((e.target as HTMLInputElement).value) });

    const desc = h('textarea', { rows: 3, maxlength: LIMITS.maxAppearanceChars, disabled: locked, 'data-testid': 'appearance', onchange: (e: Event) => this.applyEdit({ kind: 'appearance', appearance: { description: (e.target as HTMLTextAreaElement).value } }) });
    desc.value = card.appearance.description;

    const habitChips = HABIT_IDS.map((id) => {
      const checked = card.habits.includes(id);
      const box = h('input', {
        type: 'checkbox',
        value: id,
        'data-testid': `habit-${id}`,
        checked,
        disabled: locked || (!checked && card.habits.length >= LIMITS.maxHabits),
        onchange: (e: Event) => {
          const on = (e.target as HTMLInputElement).checked;
          const habits: HabitId[] = on ? [...card.habits, id] : card.habits.filter((x) => x !== id);
          this.applyEdit({ kind: 'habits', habits });
        },
      });
      return h('label', { class: `habit-chip ${checked ? 'on' : ''}` }, box, h('span', { class: 'habit-name', text: HABITS[id].label }), h('span', { class: 'habit-desc', text: HABITS[id].description }));
    });

    const conflicts = card.conflicts.map((c) =>
      h(
        'fieldset',
        { class: `conflict ${c.answer ? '' : 'open'}`, 'data-testid': `conflict-${c.id}` },
        h('legend', {}, h('span', { class: 'badge badge-alert', text: '?' }), ` ${c.question}`),
        ...c.options.map((o) =>
          h('label', { class: 'option' }, h('input', { type: 'radio', name: `conflict-${c.id}`, value: o.id, checked: c.answer === o.id, disabled: locked, onchange: () => this.applyEdit({ kind: 'answer', conflictId: c.id, optionId: o.id }) }), ` ${o.label}`),
        ),
      ),
    );

    this.reviewBody.replaceChildren(
      h('div', { class: 'card art-card' }, art),
      h(
        'div',
        { class: 'card fields-card' },
        ...conflicts,
        h('label', { class: 'field' }, h('span', { class: 'label', text: 'Name' }), input('name', card.name, LIMITS.maxNameChars, (v) => this.applyEdit({ kind: 'name', name: v }))),
        h('label', { class: 'field' }, h('span', { class: 'label', text: 'Kind of creature' }), input('species', card.appearance.species, 60, (v) => this.applyEdit({ kind: 'appearance', appearance: { species: v } }))),
        h('label', { class: 'field' }, h('span', { class: 'label', text: 'How it looks' }), desc),
        h('label', { class: 'field' }, h('span', { class: 'label', text: 'Features to keep (comma-separated)' }), input('features', card.appearance.features.join(', '), 300, (v) => this.applyEdit({ kind: 'appearance', appearance: { features: v.split(',') } }))),
        h('fieldset', { class: 'habits' }, h('legend', { class: 'label', text: `Special habits · pick up to ${LIMITS.maxHabits} (optional)` }), ...habitChips),
      ),
    );
  }

  private cancelConfirmation(): void {
    if (!this.confirmation) return;
    this.confirmation.abort();
    this.issue({kind:'cancel'});
    this.confirmation = undefined;
    this.setBusy(this.confirmButton, null);
    if (this.current === 'check' && this.draft) this.renderCard(this.draft);
  }

  private async confirm(): Promise<void> {
    const draft = this.draft;
    if (!draft || this.confirmation || !this.allowed('check')) return;
    const confirmation = new AbortController();
    this.confirmation = confirmation;
    this.showError(this.reviewError, null);
    this.renderCard(draft);
    const needsArtwork = !draft.source.drawing && !this.session.read().artwork;
    this.setBusy(this.confirmButton, needsArtwork ? 'Drawing your pet…' : 'Confirming…');
    const result = await this.request<ConfirmedPet>({kind:'confirm'});
    if (this.confirmation !== confirmation || location.hash !== '#check') return;
    this.confirmation = undefined;
    this.setBusy(this.confirmButton, null);
    if (!result.ok) {
      if (this.draft) this.renderCard(this.draft);
      if (result.error.category !== 'superseded') {
        this.showError(
          this.reviewError,
          result.error,
          needsArtwork ? 'We couldn’t create your pet’s image. Select Confirm pet to try again.' : undefined,
        );
      }
      return;
    }
    this.cardEdited = false;
    this.renderReady(result.value);
    this.go('ready');
  }

  // -- ready --------------------------------------------------------------------

  private renderReady(pet: ConfirmedPet): void {
    const habits = pet.card.habits.length
      ? pet.card.habits.map((id) => h('span', { class: 'badge badge-sun', text: HABITS[id].label }))
      : [h('span', { class: 'badge', text: 'No special habits' })];
    this.readyBody.replaceChildren(
      h(
        'div',
        { class: 'card ready-card' },
        h('div', { class: 'ready-art' }, speedLines(), h('img', { src: pet.sprite.imageDataUrl, alt: pet.card.name, class: 'sprite sprite-run', 'data-testid': 'confirmed-sprite' })),
        h('p', { class: 'subheading', 'data-testid': 'ready-name', text: `${pet.card.name} is ready to race!` }),
        h('div', { class: 'badges' }, ...habits, pet.card.motion !== 'walk' ? h('span', { class: 'badge badge-aqua', 'data-testid': 'motion', text: MOTION_OPTIONS.find((o) => o.id === pet.card.motion)!.label }) : null),
        h('p', { class: 'hint', 'data-testid': 'sprite-origin', text: `Artwork: ${pet.sprite.origin}` }),
        h('button', { type:'button', class:'btn btn-primary btn-big', text:'Start Race', 'data-testid':'start-race',
          onclick:() => {
            if (!this.suspended && this.current === 'ready' && this.allowed('ready'))
              this.session.dispatch({kind:'start',activation:this.activation});
          } }),
      ),
      h(
        'div',
        { class: 'nav' },
        h('button', { type: 'button', class: 'btn btn-ghost', text: '← Change habits', 'data-testid': 'edit-again', onclick: () => this.back() }),
        h('button', { type: 'button', class: 'btn btn-aqua', text: 'Make another pet', 'data-testid': 'start-over', onclick: () => this.startOver() }),
      ),
    );
  }

  private startOver() {
    this.session.dispatch({kind:'restart'});
  }

  suspend() {
    if (this.suspended) return;
    this.suspended = true;
    this.onPageHide();
    this.pad.suspend();
    this.root.inert = this.root.hidden = true;
    for (const control of this.root.querySelectorAll<HTMLButtonElement | HTMLInputElement | HTMLTextAreaElement>('button,input,textarea')) {
      if (!control.disabled) this.disabled.add(control);
      control.disabled = true;
    }
  }

  resume() {
    this.activation = this.session.read().activation;
    this.root.inert = this.root.hidden = this.suspended = false;
    this.disabled.forEach(control => { control.disabled = false; });
    this.disabled.clear();
    this.render('ready');
    this.readyBody.querySelector('button')?.focus();
  }

  dispose() {
    this.suspend();
    this.releaseSubmission();
    this.recorder.releaseCapture();
    this.pad.dispose();
    this.disabled.clear();
    this.resolveReply = this.token = undefined;
    this.root.querySelectorAll('input,textarea').forEach(el => {
      (el as HTMLInputElement).value = '';
      el.removeAttribute('value');
    });
    this.root.querySelectorAll('img').forEach(img => img.removeAttribute('src'));
    this.root.querySelectorAll('.error').forEach(el => { el.textContent = ''; });
    this.sentKey = '';
    this.reviewBody.replaceChildren();
    this.readyBody.replaceChildren();
    this.root.replaceChildren();
    this.root.remove();
  }
}

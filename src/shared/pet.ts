// Pet creation contracts shared by Pet (browser), Session, Engine, Commentary
// and the local API. Names follow the approved component methods; the field
// layouts below are the Construction proposal from the pet-creation area.

/** Limits enforced in the browser before sending and again on the server. */
export const LIMITS = {
  maxTextChars: 500,
  maxTranscriptChars: 500,
  maxAudioMs: 15_000,
  maxAudioBytes: 2 * 1024 * 1024,
  maxDrawingBytes: 2 * 1024 * 1024,
  maxHabits: 2,
  maxNameChars: 24,
  maxAppearanceChars: 300,
  maxFeatures: 6,
  maxFeatureChars: 40,
} as const;

// ---------------------------------------------------------------------------
// Habit catalog (proposal). The engine area owns trigger rules, magnitudes and
// durations; Pet only guarantees that a confirmed card contains IDs from here.
// ---------------------------------------------------------------------------

export type MovementEffect = 'pause' | 'slow' | 'burst';

export interface HabitDefinition {
  id: HabitId;
  label: string;
  /** Short player-facing description shown on the pet card. */
  description: string;
  effect: MovementEffect;
  /** Track object or visual cue the race shows, if any. */
  prop?: string;
}

export const HABIT_IDS = ['snack-stop', 'chase-burst', 'post-scratch', 'nap-slowdown'] as const;
export type HabitId = (typeof HABIT_IDS)[number];

export const HABITS: Readonly<Record<HabitId, HabitDefinition>> = {
  'snack-stop': {
    id: 'snack-stop',
    label: 'Snack lover',
    description: 'Stops to eat a snack on the track.',
    effect: 'pause',
    prop: 'snack',
  },
  'chase-burst': {
    id: 'chase-burst',
    label: 'Chaser',
    description: 'Speeds up to chase a rival just ahead.',
    effect: 'burst',
  },
  'post-scratch': {
    id: 'post-scratch',
    label: 'Scratcher',
    description: 'Pauses to scratch a post beside the track.',
    effect: 'pause',
    prop: 'scratching-post',
  },
  'nap-slowdown': {
    id: 'nap-slowdown',
    label: 'Sleepyhead',
    description: 'Gets drowsy and slows down for a moment.',
    effect: 'slow',
    prop: 'zzz',
  },
};

export const isHabitId = (value: unknown): value is HabitId =>
  typeof value === 'string' && (HABIT_IDS as readonly string[]).includes(value);

// ---------------------------------------------------------------------------
// Creation inputs
// ---------------------------------------------------------------------------

/** A normalized drawing: PNG data URL of the visible strokes. */
export interface Drawing {
  pngDataUrl: string;
  width: number;
  height: number;
  strokeCount: number;
}

/** Selected inputs. At least one must be present to interpret. */
export interface CreationInput {
  drawing?: Drawing;
  text?: string;
  /** The player's reviewed (possibly edited) transcript. */
  transcript?: string;
}

/** A recording, sent separately for transcription. */
export interface AudioClip {
  mimeType: string;
  /** Base64 audio without a data: prefix. */
  base64: string;
  durationMs: number;
}

export interface Transcript {
  text: string;
}

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------

export interface Appearance {
  /** What kind of creature, e.g. "dog", "three-eared blob". */
  species: string;
  /** One or two sentences describing how it looks. */
  description: string;
  /** Distinctive features to keep recognizable, e.g. "drooping left wing". */
  features: string[];
}

export interface ConflictOption {
  id: string;
  label: string;
}

/** A focused question raised when inputs disagree. */
export interface Conflict {
  id: string;
  question: string;
  options: ConflictOption[];
  /** Selected option id; undefined while unresolved. */
  answer?: string;
}

export interface DraftCard {
  name: string;
  appearance: Appearance;
  habits: HabitId[];
  conflicts: Conflict[];
}

export type CardEdit =
  | { kind: 'name'; name: string }
  | { kind: 'appearance'; appearance: Partial<Appearance> }
  | { kind: 'habits'; habits: HabitId[] }
  | { kind: 'answer'; conflictId: string; optionId: string };

// ---------------------------------------------------------------------------
// Movement style (drawing guidance, layer 2). When a drawing shows no legs or
// feet, interpretation asks how the pet gets around (FR-02 clarification).
// The answer is visual only: it never changes speed or habits. The race area
// may use it to animate the static sprite (hop, roll, float); "walk" is the
// default when no question was asked.
// ---------------------------------------------------------------------------

export const MOTION_CONFLICT_ID = 'movement';
export const MOTION_STYLES = ['walk', 'hop', 'roll', 'float'] as const;
export type MotionStyle = (typeof MOTION_STYLES)[number];

export const MOTION_OPTIONS: ReadonlyArray<{ id: MotionStyle; label: string }> = [
  { id: 'walk', label: 'It walks — the legs are just not drawn' },
  { id: 'hop', label: 'It hops' },
  { id: 'roll', label: 'It rolls' },
  { id: 'float', label: 'It floats' },
];

export const MOTION_QUESTION = 'Your drawing has no legs. How does your pet get around?';

export interface ConflictResolution {
  conflictId: string;
  question: string;
  answer: string;
}

export interface ConfirmedCard {
  name: string;
  appearance: Appearance;
  /** Zero to two validated habit IDs. */
  habits: HabitId[];
  resolutions: ConflictResolution[];
  /** Visual movement style for the race animation. Never affects speed. */
  motion: MotionStyle;
}

// ---------------------------------------------------------------------------
// Artwork and pets
// ---------------------------------------------------------------------------

export type SpriteOrigin = 'drawing' | 'generated' | 'example';

export interface Sprite {
  origin: SpriteOrigin;
  /** PNG or SVG data URL, drawable on Canvas. */
  imageDataUrl: string;
  /**
   * Key of what this artwork represents: the drawing (origin "drawing") or
   * the confirmed appearance (origin "generated" / "example"). Used to reuse
   * artwork after a habit-only change.
   */
  sourceKey: string;
}

export interface PetDraft {
  sessionId: string;
  /** Increments on every new draft; stale async results are discarded. */
  revision: number;
  source: CreationInput;
  card: DraftCard;
  /** Set when the draft came from a prepared example. */
  exampleId?: string;
  /** Artwork already available for this draft (examples). */
  sprite?: Sprite;
}

/** Handoff from Pet to Session: the confirmed card paired with its artwork. */
export interface ConfirmedPet {
  sessionId: string;
  revision: number;
  card: ConfirmedCard;
  sprite: Sprite;
}

export interface PreparedExample {
  id: string;
  label: string;
  source: CreationInput;
  card: DraftCard;
  sprite: Sprite;
}

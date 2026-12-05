// Fixed synthetic behaviour for development and tests (no OpenAI calls).
// Used by the browser MockPetApi and by the server's mock provider.

import { appearanceKey } from './pet-validation';
import { renderSketch, svgDataUrl, type SketchShape } from './sketch';
import { MOTION_CONFLICT_ID, MOTION_OPTIONS, MOTION_QUESTION } from './pet';
import type { Appearance, CreationInput, DraftCard, HabitId, Sprite, Transcript } from './pet';

const HABIT_KEYWORDS: ReadonlyArray<[RegExp, HabitId]> = [
  [/snack|treat|food|eat|hungry/i, 'snack-stop'],
  [/chase|chasing|hunt/i, 'chase-burst'],
  [/scratch|post|claw/i, 'post-scratch'],
  [/nap|sleep|drows|lazy|tired/i, 'nap-slowdown'],
];

const SPECIES = ['dog', 'puppy', 'cat', 'kitten', 'dragon', 'bird', 'fox', 'rabbit', 'bunny', 'blob', 'monster'];

export const MOCK_TRANSCRIPT: Transcript = { text: 'A blue pet with three ears that likes naps.' };

/** Deterministic interpretation from keywords; enough to exercise the flow. */
export const mockInterpret = (input: CreationInput): DraftCard => {
  const words = [input.text, input.transcript].filter(Boolean).join(' ');
  const lower = words.toLowerCase();
  const species = SPECIES.find((s) => lower.includes(s)) ?? (input.drawing ? 'doodled creature' : 'creature');
  const habits: HabitId[] = [];
  for (const [re, id] of HABIT_KEYWORDS) {
    if (re.test(words) && habits.length < 2) habits.push(id);
  }
  const features: string[] = [];
  const ears = lower.match(/(two|three|four|\d)[- ]eared|(two|three|four|\d) ears/);
  if (ears) features.push(ears[0]);
  const color = lower.match(/\b(red|orange|yellow|green|blue|purple|pink|black|white|grey|gray|brown|tan)\b/);
  if (color) features.push(`${color[1]} fur`);
  if (/wing/.test(lower) || (input.drawing && /fly/.test(lower))) features.push('wings');

  const description = words
    ? words.slice(0, 200)
    : `A ${species} drawn by the player, with ${input.drawing?.strokeCount ?? 0} strokes.`;

  const conflicts: DraftCard['conflicts'] = [];
  if ((/wing/.test(lower) || input.drawing) && /(can ?not|can't|cannot|doesn't|does not) fly/.test(lower)) {
    conflicts.push({
      id: 'wings',
      question: 'Your pet has wings but cannot fly. What are the wings for?',
      options: [
        { id: 'decorative', label: 'Decorative only' },
        { id: 'remove', label: 'Remove the wings' },
      ],
    });
  }
  // The mock cannot see the drawing, so it treats a drawing as legless unless
  // the words mention legs or feet. The real model looks at the image.
  if (input.drawing && !/\b(legs?|paws?|feet|foot|walks?)\b/.test(lower)) {
    conflicts.push({ id: MOTION_CONFLICT_ID, question: MOTION_QUESTION, options: MOTION_OPTIONS.map((o) => ({ ...o })) });
  }

  return {
    name: species === 'dog' || species === 'puppy' ? 'Scout' : 'Doodle',
    appearance: { species, description, features },
    habits,
    conflicts,
  };
};

const COLOR_WORDS: Record<string, string> = {
  red: '#e63946', orange: '#f4a261', yellow: '#f1c40f', green: '#2ecc71', blue: '#4ea8de',
  purple: '#9b5de5', pink: '#ff8fab', brown: '#8d5a3b', tan: '#e8a54b', grey: '#9aa4b8', gray: '#9aa4b8',
};

/** A placeholder sketchbook doodle: a round critter, crayon-colored if a color is named. */
export const mockSprite = (appearance: Appearance): Sprite => {
  const words = `${appearance.description} ${appearance.features.join(' ')}`.toLowerCase();
  const named = Object.keys(COLOR_WORDS).find((c) => new RegExp(`\\b${c}\\b`).test(words));
  const shapes: SketchShape[] = [
    { pts: [[70, 168], [64, 128], [98, 96], [150, 90], [196, 112], [208, 152], [190, 180], [130, 188], [88, 186]], closed: true, ...(named ? { color: COLOR_WORDS[named]! } : {}) },
    { pts: [[110, 98], [102, 72], [126, 78]], weight: 1 },
    { pts: [[160, 92], [170, 68], [186, 84]], weight: 1 },
    { pts: [[180, 124], [187, 122], [188, 130], [181, 131]], solid: true },
    { pts: [[204, 138], [212, 136], [212, 144], [205, 145]], solid: true },
    { pts: [[106, 184], [100, 208]] },
    { pts: [[164, 186], [170, 208]] },
  ];
  const seed = parseInt(appearanceKey(appearance).slice(-6), 16) % 1000;
  return {
    origin: 'generated',
    imageDataUrl: svgDataUrl(renderSketch(shapes, named ? 'crayon' : 'fineliner', seed)),
    sourceKey: appearanceKey(appearance),
  };
};

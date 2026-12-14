// Team-prepared examples (decision 2A): each pairs a source input with its
// matching editable draft card and artwork. Selecting one opens a fresh copy.
// The dog is the shared synthetic fixture for the race and commentary areas.
// Artwork is drawn by the sketch renderer in three hand-drawn styles, matching
// the doodle direction used for generated sprites. All face right.

import { appearanceKey } from '../../shared/pet-validation';
import { renderSketch, ring, svgDataUrl, type SketchShape, type SketchStyle } from '../../shared/sketch';
import type { Appearance, DraftCard, PreparedExample } from '../../shared/pet';

const DOG: SketchShape[] = [
  // body
  { pts: [[68, 150], [78, 120], [126, 108], [172, 112], [196, 134], [186, 164], [132, 172], [84, 168]], closed: true, color: '#e8a54b' },
  // head
  { pts: [[176, 104], [188, 74], [220, 66], [242, 88], [240, 116], [214, 128], [188, 124]], closed: true, color: '#e8a54b' },
  // floppy ear
  { pts: [[194, 76], [176, 92], [178, 124], [194, 116], [202, 86]], closed: true, solid: true },
  // eye, nose
  { pts: [[218, 88], [224, 86], [225, 93], [219, 95]], solid: true },
  { pts: [[238, 98], [246, 96], [248, 104], [240, 106]], solid: true },
  // smile
  { pts: [[222, 114], [230, 118], [238, 113]] },
  // spot
  { pts: [[112, 124], [126, 120], [130, 134], [116, 138]], solid: true },
  // legs
  { pts: [[92, 166], [88, 186], [86, 208]] },
  { pts: [[116, 170], [118, 190], [116, 210]] },
  { pts: [[158, 170], [156, 190], [160, 208]] },
  { pts: [[180, 162], [186, 184], [190, 204]] },
  // tail
  { pts: [[72, 140], [54, 126], [46, 104], [52, 92]] },
];

const CAT: SketchShape[] = [
  // body
  { pts: [[66, 162], [72, 132], [118, 120], [168, 124], [190, 148], [178, 172], [120, 178], [78, 176]], closed: true, color: '#8ea3c8' },
  // head with pointy ears
  { pts: [[166, 124], [168, 96], [172, 66], [192, 86], [210, 84], [226, 62], [230, 94], [238, 116], [222, 134], [190, 136]], closed: true, color: '#8ea3c8' },
  // eyes, nose
  { pts: [[194, 104], [199, 102], [200, 109], [195, 110]], solid: true },
  { pts: [[214, 102], [219, 100], [220, 107], [215, 108]], solid: true },
  { pts: [[226, 114], [232, 113], [230, 119]], solid: true },
  // whiskers
  { pts: [[230, 118], [252, 112]], weight: 0.6 },
  { pts: [[230, 122], [254, 124]], weight: 0.6 },
  // stripes
  { pts: [[100, 128], [104, 146]], weight: 0.9 },
  { pts: [[124, 124], [126, 144]], weight: 0.9 },
  // legs
  { pts: [[90, 174], [86, 196], [88, 210]] },
  { pts: [[112, 178], [114, 196], [110, 210]] },
  { pts: [[152, 178], [150, 196], [156, 210]] },
  { pts: [[174, 170], [180, 190], [182, 208]] },
  // curly tail
  { pts: [[70, 150], [46, 132], [40, 104], [54, 86], [68, 94], [62, 106]] },
];

const OWL: SketchShape[] = [
  // egg-shaped body, warm caramel crayon
  { pts: [[88, 204], [70, 164], [72, 116], [94, 82], [132, 68], [170, 78], [192, 112], [194, 162], [176, 202], [132, 214]], closed: true, color: '#e0a15a' },
  // ear tufts
  { pts: [[98, 88], [90, 56], [116, 76]], closed: true, solid: true },
  { pts: [[158, 74], [174, 46], [180, 82]], closed: true, solid: true },
  // big eye whites with outlines, pupils looking right
  { pts: ring(116, 118, 21, 9), closed: true, paper: true },
  { pts: ring(162, 114, 21, 9), closed: true, paper: true },
  { pts: ring(124, 120, 9, 7), solid: true },
  { pts: ring(170, 116, 9, 7), solid: true },
  // tiny beak
  { pts: [[138, 132], [150, 131], [143, 144]], closed: true, solid: true },
  // wing
  { pts: [[84, 128], [76, 160], [92, 190], [106, 168]] },
  // belly feather marks
  { pts: [[120, 160], [126, 167], [132, 160]], weight: 0.8 },
  { pts: [[144, 166], [150, 173], [156, 166]], weight: 0.8 },
  { pts: [[128, 184], [134, 191], [140, 184]], weight: 0.8 },
  // feet
  { pts: [[118, 210], [112, 224]] },
  { pts: [[126, 212], [126, 226]] },
  { pts: [[150, 212], [150, 226]] },
  { pts: [[158, 210], [164, 224]] },
];

const art = (shapes: SketchShape[], style: SketchStyle, seed: number) => svgDataUrl(renderSketch(shapes, style, seed));

const dogAppearance: Appearance = {
  species: 'dog',
  description: 'A tan, roly-poly puppy with a floppy black ear, a black spot and a skinny tail.',
  features: ['floppy black ear', 'black spot', 'skinny tail'],
};

const catAppearance: Appearance = {
  species: 'cat',
  description: 'A blue-grey cat with pointy ears, long whiskers, two stripes and a curly tail.',
  features: ['pointy ears', 'long whiskers', 'curly tail'],
};

const owlAppearance: Appearance = {
  species: 'owl',
  description: 'A round, caramel-brown baby owl with huge eyes, black ear tufts and a tiny beak.',
  features: ['huge round eyes', 'black ear tufts', 'tiny beak'],
};

const dogCard: DraftCard = { name: 'Biscuit', appearance: dogAppearance, habits: ['snack-stop', 'chase-burst'], conflicts: [] };
const catCard: DraftCard = { name: 'Pepper', appearance: catAppearance, habits: ['post-scratch'], conflicts: [] };
const owlCard: DraftCard = { name: 'Hoot', appearance: owlAppearance, habits: ['nap-slowdown'], conflicts: [] };

export const PREPARED_EXAMPLES: readonly PreparedExample[] = [
  {
    id: 'example-dog',
    label: 'Snack-loving dog',
    source: { text: 'A roly-poly tan puppy with a floppy ear who loves snacks and chases other pets.' },
    card: dogCard,
    sprite: { origin: 'example', imageDataUrl: art(DOG, 'fineliner', 3), sourceKey: appearanceKey(dogAppearance) },
  },
  {
    id: 'example-cat',
    label: 'Post-scratching cat',
    source: { text: 'A blue-grey cat with long whiskers who cannot pass a scratching post.' },
    card: catCard,
    sprite: { origin: 'example', imageDataUrl: art(CAT, 'crayon', 5), sourceKey: appearanceKey(catAppearance) },
  },
  {
    id: 'example-owl',
    label: 'Sleepy owl',
    source: { text: 'A round baby owl with huge eyes who keeps dozing off in the daytime.' },
    card: owlCard,
    sprite: { origin: 'example', imageDataUrl: art(OWL, 'brush', 7), sourceKey: appearanceKey(owlAppearance) },
  },
];

/** Art style shown on each example card. */
export const EXAMPLE_STYLE: Readonly<Record<string, string>> = {
  'example-dog': 'Fineliner',
  'example-cat': 'Crayon',
  'example-owl': 'Brush ink',
};

export const findExample = (id: string): PreparedExample | undefined => PREPARED_EXAMPLES.find((e) => e.id === id);

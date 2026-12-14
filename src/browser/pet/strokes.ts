// Pure stroke helpers for the drawing pad (testable without a DOM).

export interface Point {
  x: number;
  y: number;
}

export const BRUSH_IDS = ['pencil', 'crayon', 'marker'] as const;
export type BrushId = (typeof BRUSH_IDS)[number];

export interface BrushDefinition {
  id: BrushId;
  label: string;
  /** Line width in canvas pixels. */
  width: number;
}

export const BRUSHES: Readonly<Record<BrushId, BrushDefinition>> = {
  pencil: { id: 'pencil', label: 'Pencil', width: 3 },
  crayon: { id: 'crayon', label: 'Crayon', width: 12 },
  marker: { id: 'marker', label: 'Marker', width: 7 },
};

/** Drawing colors: the design palette first, then a few pet-friendly extras. */
export const PALETTE: ReadonlyArray<{ name: string; value: string }> = [
  { name: 'Ink', value: '#1a1a2e' },
  { name: 'Red', value: '#e63946' },
  { name: 'Aqua', value: '#4ea8de' },
  { name: 'Grass', value: '#2ecc71' },
  { name: 'Sunset', value: '#f1c40f' },
  { name: 'Orange', value: '#f4a261' },
  { name: 'Pink', value: '#ff8fab' },
  { name: 'Purple', value: '#9b5de5' },
  { name: 'Brown', value: '#8d5a3b' },
  { name: 'Grey', value: '#9aa4b8' },
];

export interface Stroke {
  id: number;
  points: Point[];
  width: number;
  color: string;
  brush: BrushId;
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

const distToSegment = (p: Point, a: Point, b: Point): number => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
};

export const distanceToStroke = (p: Point, stroke: Stroke): number => {
  const pts = stroke.points;
  if (pts.length === 0) return Infinity;
  if (pts.length === 1) return Math.hypot(p.x - pts[0]!.x, p.y - pts[0]!.y);
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) best = Math.min(best, distToSegment(p, pts[i - 1]!, pts[i]!));
  return best;
};

/** Removes the topmost stroke within `radius` of p. Returns the new list. */
export const eraseStrokeAt = (strokes: readonly Stroke[], p: Point, radius: number): Stroke[] => {
  for (let i = strokes.length - 1; i >= 0; i--) {
    const s = strokes[i]!;
    if (distanceToStroke(p, s) <= radius + s.width / 2) return [...strokes.slice(0, i), ...strokes.slice(i + 1)];
  }
  return [...strokes];
};

export const strokeBounds = (strokes: readonly Stroke[]): Bounds | null => {
  let b: Bounds | null = null;
  for (const s of strokes) {
    for (const { x, y } of s.points) {
      const r = s.width / 2;
      b = b
        ? { minX: Math.min(b.minX, x - r), minY: Math.min(b.minY, y - r), maxX: Math.max(b.maxX, x + r), maxY: Math.max(b.maxY, y + r) }
        : { minX: x - r, minY: y - r, maxX: x + r, maxY: y + r };
    }
  }
  return b;
};

/**
 * Deterministic pseudo-random offset in [-1, 1] for texture jitter, so a
 * stroke looks the same on screen and in the exported PNG.
 */
export const jitter = (seed: number, i: number, k: number): number => {
  let h = (seed * 374761393 + i * 668265263 + k * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return ((h >>> 0) / 0xffffffff) * 2 - 1;
};

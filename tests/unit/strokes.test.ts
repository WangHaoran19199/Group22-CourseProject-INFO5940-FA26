import { describe, expect, it } from 'vitest';
import { BRUSHES, PALETTE, eraseStrokeAt, jitter, strokeBounds, type Stroke } from '../../src/browser/pet/strokes';

const line = (id: number, y: number): Stroke => ({ id, width: 4, color: '#1a1a2e', brush: 'marker', points: [{ x: 0, y }, { x: 100, y }] });

describe('stroke eraser (US-01)', () => {
  it('erasing one of two strokes leaves the other', () => {
    const strokes = [line(1, 10), line(2, 50)];
    const after = eraseStrokeAt(strokes, { x: 50, y: 11 }, 5);
    expect(after.map((s) => s.id)).toEqual([2]);
  });

  it('does nothing when no stroke is near', () => {
    const strokes = [line(1, 10)];
    expect(eraseStrokeAt(strokes, { x: 50, y: 80 }, 5)).toHaveLength(1);
  });

  it('computes bounds including stroke width', () => {
    expect(strokeBounds([line(1, 10)])).toEqual({ minX: -2, minY: 8, maxX: 102, maxY: 12 });
    expect(strokeBounds([])).toBe(null);
  });
});

describe('brushes and colors', () => {
  it('offers pencil, crayon and marker with different widths', () => {
    expect(Object.keys(BRUSHES)).toEqual(['pencil', 'crayon', 'marker']);
    expect(BRUSHES.pencil.width < BRUSHES.marker.width && BRUSHES.marker.width < BRUSHES.crayon.width).toBe(true);
  });

  it('starts the palette with the design colors', () => {
    expect(PALETTE.slice(0, 5).map((c) => c.value)).toEqual(['#1a1a2e', '#e63946', '#4ea8de', '#2ecc71', '#f1c40f']);
  });

  it('texture jitter is deterministic and bounded, so the export matches the screen', () => {
    for (let i = 0; i < 50; i++) {
      const v = jitter(7, i, 3);
      expect(v).toBe(jitter(7, i, 3));
      expect(Math.abs(v) <= 1).toBe(true);
    }
  });
});

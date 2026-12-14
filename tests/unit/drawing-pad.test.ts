import fc from 'fast-check';
import { describe, expect, it, vi } from 'vitest';
import { DrawingPad } from '../../src/browser/pet/drawing-pad';
import { BRUSH_IDS, PALETTE } from '../../src/browser/pet/strokes';

const WIDTH = 640;
const HEIGHT = 400;

function setupPad() {
  const marks: Array<[x: number, y: number, radius: number, color: string]> = [];
  const listeners = new Map<string, (event: PointerEvent) => void>();
  const noop = () => {};
  const context = {
    fillStyle: '',
    clearRect() { marks.length = 0; },
    arc(x: number, y: number, radius: number) { marks.push([x, y, radius, this.fillStyle]); },
    fillRect: noop,
    save: noop,
    restore: noop,
    setLineDash: noop,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    stroke: noop,
    fill: noop,
    fillText: noop,
  };
  const canvas = {
    width: WIDTH,
    height: HEIGHT,
    style: {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: WIDTH, height: HEIGHT }),
    getContext: () => context,
    addEventListener: (name: string, listener: (event: PointerEvent) => void) => listeners.set(name, listener),
    setPointerCapture: noop,
  };
  const pad = new DrawingPad(canvas as unknown as HTMLCanvasElement);
  const onChange = vi.fn();
  pad.onChange = onChange;

  return {
    pad,
    marks,
    onChange,
    pointer: (event: string, x: number, y: number) => {
      listeners.get(event)!({ clientX: x, clientY: y, pointerId: 1, buttons: event === 'pointerup' ? 0 : 1 } as PointerEvent);
    },
  };
}

const stroke = fc.record({
  x: fc.integer({ min: 0, max: WIDTH - 1 }),
  y: fc.integer({ min: 0, max: HEIGHT - 1 }),
  color: fc.constantFrom(...PALETTE.map(({ value }) => value)),
  brush: fc.constantFrom(...BRUSH_IDS),
});

describe('drawing pad Undo', () => {
  it('retains the earlier strokes in drawing order as the latest strokes are undone', () => {
    fc.assert(fc.property(fc.array(stroke, { maxLength: 16 }), (strokes) => {
      const { pad, marks, onChange, pointer } = setupPad();
      const drawings = [[...marks]];
      for (const { x, y, color, brush } of strokes) {
        pad.color = color;
        pad.brush = brush;
        pointer('pointerdown', x, y);
        pointer('pointerup', x, y);
        drawings.push([...marks]);
      }

      onChange.mockClear();
      for (let count = strokes.length - 1; count >= 0; count--) {
        pad.undo();
        expect(pad.strokeCount).toBe(count);
        expect(marks).toEqual(drawings[count]);
        expect(onChange).toHaveBeenCalledTimes(strokes.length - count);
      }

      pad.undo();
      expect(pad.strokeCount).toBe(0);
      expect(marks).toEqual([]);
      expect(onChange).toHaveBeenCalledTimes(strokes.length);
    }));
  });

  it('ends a stroke if it is undone while the pointer is still down', () => {
    const { pad, marks, onChange, pointer } = setupPad();
    pointer('pointerdown', 60, 70);
    expect(pad.strokeCount).toBe(1);

    pad.undo();
    pointer('pointermove', 160, 170);
    pointer('pointerup', 160, 170);

    expect(pad.strokeCount).toBe(0);
    expect(marks).toEqual([]);
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

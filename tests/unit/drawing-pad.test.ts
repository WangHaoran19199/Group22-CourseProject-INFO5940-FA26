import fc from 'fast-check';
import { describe, expect, it, vi } from 'vitest';
import { DrawingPad } from '../../src/browser/pet/drawing-pad';
import { BRUSH_IDS, PALETTE } from '../../src/browser/pet/strokes';

const WIDTH = 640;
const HEIGHT = 400;

function setupPad() {
  const marks: Array<[x: number, y: number, radius: number, color: string]> = [];
  const listeners = new Map<string, (event: PointerEvent) => void>();
  const captured = new Set<number>();
  const release = vi.fn((id: number) => captured.delete(id));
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
    addEventListener(name: string, listener: (event: PointerEvent) => void) {
      if (listeners.has(name)) throw new Error('Duplicate pointer listener');
      listeners.set(name, listener);
    },
    removeEventListener(name: string, listener: (event: PointerEvent) => void) {
      if (listeners.get(name) === listener) listeners.delete(name);
    },
    setPointerCapture: (id: number) => captured.add(id),
    hasPointerCapture: (id: number) => captured.has(id),
    releasePointerCapture: release,
  };
  const pad = new DrawingPad(canvas as unknown as HTMLCanvasElement);
  const onChange = vi.fn();
  pad.onChange = onChange;

  return {
    pad,
    marks,
    onChange,
    listeners,
    captured,
    release,
    pointer: (event: string, x: number, y: number) => {
      listeners.get(event)!({ clientX: x, clientY: y, pointerId: 1, buttons: event === 'pointerup' ? 0 : 1 } as PointerEvent);
    },
  };
}

describe('drawing pad lifecycle', () => {
  it('releases capture, preserves Undo and invalidates previous handlers after Back', () => {
    const { pad, marks, pointer, listeners, captured, release, onChange } = setupPad();
    const staleDown = listeners.get('pointerdown')!;
    const originalHandlers = [...listeners.keys()];
    pointer('pointerdown', 20, 25);
    pointer('pointerup', 20, 25);
    const first = [...marks];
    pointer('pointerdown', 70, 80);
    const both = [...marks];
    expect(captured.has(1)).toBe(true);
    release.mockClear();
    onChange.mockClear();

    pad.suspend();
    pad.suspend();
    expect(release).toHaveBeenCalledExactlyOnceWith(1);
    expect(captured.size).toBe(0);
    expect(listeners.size).toBe(0);
    pad.undo();
    pad.clear();
    const late = { pointerId: 1, clientX: 100, clientY: 120, buttons: 1 } as PointerEvent;
    staleDown(late);
    expect(marks).toEqual(both);
    expect(onChange).not.toHaveBeenCalled();

    pad.resume();
    pad.resume();
    expect([...listeners.keys()]).toEqual(originalHandlers);
    staleDown(late);
    pointer('pointermove', 100, 120);
    pointer('pointerup', 100, 120);
    expect(pad.strokeCount).toBe(2);
    expect(marks).toEqual(both);
    expect(onChange).not.toHaveBeenCalled();
    pad.undo();
    expect(marks).toEqual(first);
    pointer('pointerdown', 30, 35);
    pointer('pointercancel', 30, 35);
    expect(captured.size).toBe(0);
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('permanently clears the drawing, Undo, capture and callbacks on disposal', () => {
    const { pad, marks, pointer, listeners, captured, release, onChange } = setupPad();
    const staleDown = listeners.get('pointerdown')!;
    pointer('pointerdown', 50, 60);
    pad.dispose();
    pad.dispose();
    pad.resume();
    staleDown({ pointerId: 1, clientX: 60, clientY: 70 } as PointerEvent);
    pad.undo();
    expect(release).toHaveBeenCalledExactlyOnceWith(1);
    expect(captured.size).toBe(0);
    expect(listeners.size).toBe(0);
    expect(pad.strokeCount).toBe(0);
    expect(marks).toEqual([]);
    expect(pad.onChange).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });
});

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

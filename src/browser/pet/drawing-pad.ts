// Canvas drawing pad with a pen, a stroke eraser, Undo and Clear Canvas (US-01).
// Exports the visible strokes as a transparent, cropped PNG for the sprite.

import { LIMITS, type Drawing } from '../../shared/pet';
import { BRUSHES, eraseStrokeAt, jitter, strokeBounds, type BrushId, type Point, type Stroke } from './strokes';

export type Tool = 'pen' | 'eraser';

const EXPORT_SIZE = 512;
const PADDING = 16;

export class DrawingPad {
  private strokes: Stroke[] = [];
  private active: Stroke | null = null;
  private pointerId: number | null = null;
  private detach: (() => void) | null = null;
  private disposed = false;
  private nextId = 1;
  private ctx: CanvasRenderingContext2D;
  tool: Tool = 'pen';
  color = '#1a1a2e';
  brush: BrushId = 'marker';
  eraserRadius = 10;
  onChange: (() => void) | null = null;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not available');
    this.ctx = ctx;
    canvas.style.touchAction = 'none';
    this.resume();
    this.redraw();
  }

  resume(): void {
    if (this.disposed || this.detach) return;
    const removals: Array<() => void> = [];
    const detach = () => removals.forEach(remove => remove());
    this.detach = detach;
    for (const [name, handler] of [
      ['pointerdown', this.onDown], ['pointermove', this.onMove],
      ['pointerup', this.onUp], ['pointerleave', this.onUp],
      ['pointercancel', this.onUp], ['lostpointercapture', this.onUp],
    ] as const) {
      // A listener from a previous editor activation stays inert even after Back.
      const listener = (event: PointerEvent) => {
        if (this.detach === detach) handler(event);
      };
      this.canvas.addEventListener(name, listener);
      removals.push(() => this.canvas.removeEventListener?.(name, listener));
    }
  }

  suspend(): void {
    if (!this.detach) return;
    this.detach();
    this.detach = null;
    this.endGesture();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.suspend();
    this.onChange = null;
    this.strokes = [];
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  private endGesture(): void {
    const id = this.pointerId;
    this.pointerId = null;
    this.active = null;
    if (id !== null && this.canvas.hasPointerCapture?.(id) !== false) {
      this.canvas.releasePointerCapture?.(id);
    }
  }

  get strokeCount(): number {
    return this.strokes.length;
  }

  undo(): void {
    if (!this.detach) return;
    const stroke = this.strokes.pop();
    if (!stroke) return;
    if (this.active === stroke) this.endGesture();
    this.redraw();
    this.onChange?.();
  }

  clear(): void {
    if (!this.detach) return;
    this.endGesture();
    this.strokes = [];
    this.redraw();
    this.onChange?.();
  }

  private point(e: PointerEvent): Point {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * this.canvas.width,
      y: ((e.clientY - r.top) / r.height) * this.canvas.height,
    };
  }

  private erase(p: Point): void {
    const before = this.strokes.length;
    this.strokes = eraseStrokeAt(this.strokes, p, this.eraserRadius);
    if (this.strokes.length !== before) {
      this.redraw();
      this.onChange?.();
    }
  }

  private onDown = (e: PointerEvent): void => {
    if (this.pointerId !== null) return;
    this.canvas.setPointerCapture?.(e.pointerId);
    this.pointerId = e.pointerId;
    const p = this.point(e);
    if (this.tool === 'eraser') {
      this.erase(p);
      return;
    }
    this.active = { id: this.nextId++, points: [p], width: BRUSHES[this.brush].width, color: this.color, brush: this.brush };
    this.strokes.push(this.active);
    this.redraw();
  };

  private onMove = (e: PointerEvent): void => {
    if (e.pointerId !== this.pointerId || e.buttons === 0) return;
    const p = this.point(e);
    if (this.tool === 'eraser') {
      this.erase(p);
      return;
    }
    if (this.active) {
      this.active.points.push(p);
      this.redraw();
    }
  };

  private onUp = (e: PointerEvent): void => {
    if (e.pointerId !== this.pointerId) return;
    const changed = this.active !== null;
    this.endGesture();
    if (changed) this.onChange?.();
  };

  private paint(ctx: CanvasRenderingContext2D, strokes: readonly Stroke[], offset: Point, scale: number): void {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of strokes) {
      const pts = s.points.map((p) => ({ x: (p.x - offset.x) * scale, y: (p.y - offset.y) * scale }));
      const width = s.width * scale;
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.fillStyle = s.color;
      if (s.brush === 'pencil') {
        // Graphite: a crisp core plus a faint offset pass for grain.
        ctx.globalAlpha = 0.9;
        this.line(ctx, pts, width);
        ctx.globalAlpha = 0.35;
        this.line(ctx, pts.map((p, i) => ({ x: p.x + jitter(s.id, i, 1) * 0.8 * scale, y: p.y + jitter(s.id, i, 2) * 0.8 * scale })), width * 0.6);
      } else if (s.brush === 'crayon') {
        // Wax: several thin, jittered passes leave a rough, slightly gappy line.
        ctx.globalAlpha = 0.5;
        for (let k = 0; k < 5; k++) {
          const spread = width * 0.35;
          this.line(ctx, pts.map((p, i) => ({ x: p.x + jitter(s.id, i, k * 2 + 3) * spread, y: p.y + jitter(s.id, i, k * 2 + 4) * spread })), width * 0.45);
        }
      } else {
        this.line(ctx, pts, width);
      }
      ctx.restore();
    }
  }

  private line(ctx: CanvasRenderingContext2D, pts: Point[], width: number): void {
    ctx.lineWidth = width;
    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0]!.x, pts[0]!.y, width / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(pts[0]!.x, pts[0]!.y);
    for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }

  private redraw(): void {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (this.showGuide) this.paintGuide(ctx);
    this.paint(ctx, this.strokes, { x: 0, y: 0 }, 1);
  }

  /**
   * Faint on-screen guides: a ground line and the race direction. They are
   * never part of the exported drawing.
   */
  showGuide = true;

  private paintGuide(ctx: CanvasRenderingContext2D): void {
    const { width: w, height: h } = this.canvas;
    const groundY = Math.round(h * 0.85);
    ctx.save();
    ctx.strokeStyle = '#d6d6cc';
    ctx.fillStyle = '#b8b8ad';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(24, groundY);
    ctx.lineTo(w - 24, groundY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '900 14px "Inter", "Arial Black", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('GROUND', 28, groundY + 22);
    // Direction arrow, top right.
    const ax = w - 170;
    const ay = 36;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + 120, ay);
    ctx.lineTo(ax + 108, ay - 10);
    ctx.moveTo(ax + 120, ay);
    ctx.lineTo(ax + 108, ay + 10);
    ctx.stroke();
    ctx.fillText('RUNS THIS WAY', ax, ay + 28);
    ctx.restore();
  }

  /** Exports visible strokes cropped and scaled into a transparent square PNG. */
  toDrawing(): Drawing | null {
    const b = strokeBounds(this.strokes);
    if (!b) return null;
    const w = b.maxX - b.minX;
    const h = b.maxY - b.minY;
    const scale = (EXPORT_SIZE - PADDING * 2) / Math.max(w, h, 1);
    const out = document.createElement('canvas');
    out.width = EXPORT_SIZE;
    out.height = EXPORT_SIZE;
    const ctx = out.getContext('2d')!;
    ctx.translate((EXPORT_SIZE - w * scale) / 2, (EXPORT_SIZE - h * scale) / 2);
    this.paint(ctx, this.strokes, { x: b.minX, y: b.minY }, scale);
    const pngDataUrl = out.toDataURL('image/png');
    if (pngDataUrl.length * 0.75 > LIMITS.maxDrawingBytes) return null;
    return { pngDataUrl, width: EXPORT_SIZE, height: EXPORT_SIZE, strokeCount: this.strokes.length };
  }
}

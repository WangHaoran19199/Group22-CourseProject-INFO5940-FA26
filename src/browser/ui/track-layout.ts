import { COURSE } from '../engine/types';

/** World coordinate at the left edge and CSS pixels per course unit. */
export type Camera = { left: number; scale: number };

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));

export function progress(distance: number): number {
  return clamp(distance / COURSE.length, 0, 1);
}

export function fit(w: number, h: number, maxWidth: number, maxHeight: number): { width: number; height: number } {
  if (Math.min(w, h, maxWidth, maxHeight) <= 0) return { width: 0, height: 0 };
  const ratio = Math.min(maxWidth / w, maxHeight / h);
  return { width: w * ratio, height: h * ratio };
}

export function camera(
  width: number, distances: readonly number[], previous?: Camera, dtMs = 16, reduced = false,
): Camera {
  // Reserve room for silhouettes, the player pennant and action cues on both sides.
  const padding = Math.min(94, Math.max(0, (width - 1) / 2));
  const usable = Math.max(1, width - 2 * padding);
  if (reduced) {
    const scale = usable / COURSE.length;
    return { left: -padding / scale, scale };
  }

  const back = distances.length ? Math.min(...distances) : 0;
  const front = distances.length ? Math.max(...distances) : 0;
  const spread = front - back;
  const center = (front + back) / 2;
  const frame = (left: number, scale: number): Camera => ({
    left: clamp(left, front - (width - padding) / scale, back - padding / scale),
    scale,
  });

  // Start widening slightly before a racer reaches the padded edge.
  const targetScale = Math.min(Math.max(1, width) / 90, usable / (spread + 10));
  const span = width / targetScale;
  const target = frame(clamp(center - 0.41 * span, -0.19 * span, COURSE.length - 0.80 * span), targetScale);
  if (!previous) return target;

  // Smooth in elapsed time, then re-fit even after a long frame or a resize.
  const blend = 1 - Math.exp(-Math.max(0, dtMs) / 140);
  const scale = previous.scale + (target.scale - previous.scale) * blend;
  const left = previous.left + (target.left - previous.left) * blend;
  return frame(left, spread > 0 ? Math.min(scale, usable / spread) : scale);
}

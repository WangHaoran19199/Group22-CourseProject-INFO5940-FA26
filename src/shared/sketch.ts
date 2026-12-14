// Tiny deterministic "sketchbook" SVG renderer for bundled and mock artwork.
// Shapes are rough point lists; each style redraws them with wobble, repeated
// strokes, open gaps and crayon hatching so they look hand-drawn, not vector.

export type SketchStyle = 'fineliner' | 'crayon' | 'brush';

export interface SketchShape {
  pts: Array<[number, number]>;
  closed?: boolean;
  /** Crayon hatch color inside a closed shape (ignored by the brush style). */
  color?: string;
  /** Solid ink fill (eyes, noses, spots). */
  solid?: boolean;
  /** Flat paper-colored fill under the line (eye whites, highlights). */
  paper?: boolean;
  /** Line weight multiplier. */
  weight?: number;
}

const INK = '#1d1b1a';

/** Deterministic noise in [-1, 1]. */
const noise = (seed: number, i: number, k: number): number => {
  let h = (seed * 374761393 + i * 668265263 + k * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return ((h >>> 0) / 0xffffffff) * 2 - 1;
};

const fmt = (n: number): string => n.toFixed(1);

/** Catmull-Rom spline through points, as an SVG path. */
const smoothPath = (pts: Array<[number, number]>, closed: boolean): string => {
  if (pts.length < 2) return '';
  const p = closed ? [pts[pts.length - 1]!, ...pts, pts[0]!, pts[1]!] : [pts[0]!, ...pts, pts[pts.length - 1]!];
  let d = `M${fmt(p[1]![0])} ${fmt(p[1]![1])}`;
  for (let i = 1; i < p.length - 2; i++) {
    const [p0, p1, p2, p3] = [p[i - 1]!, p[i]!, p[i + 1]!, p[i + 2]!];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${fmt(c1[0]!)} ${fmt(c1[1]!)} ${fmt(c2[0]!)} ${fmt(c2[1]!)} ${fmt(p2[0])} ${fmt(p2[1])}`;
  }
  return d;
};

const wobble = (pts: Array<[number, number]>, amp: number, seed: number, pass: number): Array<[number, number]> =>
  pts.map(([x, y], i) => [x + noise(seed, i, pass * 2) * amp, y + noise(seed, i, pass * 2 + 1) * amp]);


const hatch = (id: string, shape: SketchShape, color: string, seed: number, spacing: number, width: number, opacity: number): string => {
  const xs = shape.pts.map((p) => p[0]);
  const ys = shape.pts.map((p) => p[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs) - 6, Math.max(...xs) + 6, Math.min(...ys) - 6, Math.max(...ys) + 6];
  const lines: string[] = [];
  let i = 0;
  for (let x = minX - (maxY - minY); x < maxX; x += spacing, i++) {
    const j = noise(seed, i, 9) * 2;
    lines.push(`<path d="M${fmt(x + j)} ${fmt(maxY)} L${fmt(x + (maxY - minY) + j)} ${fmt(minY)}"/>`);
  }
  // Clip slightly larger than the outline so color can spill over the line.
  const clip = smoothPath(wobble(shape.pts, 3, seed, 7), true);
  return `<clipPath id="${id}"><path d="${clip}"/></clipPath><g clip-path="url(#${id})" stroke="${color}" stroke-width="${width}" stroke-opacity="${opacity}" stroke-linecap="round" fill="none">${lines.join('')}</g>`;
};

export const renderSketch = (shapes: SketchShape[], style: SketchStyle, seed = 1): string => {
  const parts: string[] = [];
  shapes.forEach((shape, si) => {
    const s = seed * 97 + si * 13;
    const w = shape.weight ?? 1;
    if (shape.solid) {
      parts.push(`<path d="${smoothPath(wobble(shape.pts, 0.8, s, 3), true)}" fill="${INK}"/>`);
      return;
    }
    if (shape.paper) {
      parts.push(`<path d="${smoothPath(wobble(shape.pts, 0.6, s, 5), true)}" fill="#ffffff" stroke="none"/>`);
      if (!shape.closed) return;
    }
    if (shape.closed && shape.color) {
      parts.push(
        style === 'crayon'
          ? hatch(`h${seed}-${si}`, shape, shape.color, s, 4.5, 4.2, 0.7)
          : style === 'brush'
            ? hatch(`h${seed}-${si}`, shape, shape.color, s, 8, 5, 0.55)
            : hatch(`h${seed}-${si}`, shape, shape.color, s, 6.5, 2.6, 0.75),
      );
    }
    const closed = !!shape.closed;
    if (style === 'fineliner') {
      parts.push(`<path d="${smoothPath(wobble(shape.pts, 1.6, s, 0), false) /* open: the outline does not quite meet */}" stroke-width="${fmt(2.8 * w)}"/>`);
      parts.push(`<path d="${smoothPath(wobble(shape.pts, 2.2, s, 1), closed)}" stroke-width="${fmt(1.3 * w)}" stroke-opacity="0.75"/>`);
    } else if (style === 'crayon') {
      for (let k = 0; k < 4; k++) {
        parts.push(`<path d="${smoothPath(wobble(shape.pts, 2.4, s, k), closed)}" stroke-width="${fmt(2.6 * w)}" stroke-opacity="0.45"/>`);
      }
    } else {
      parts.push(`<path d="${smoothPath(wobble(shape.pts, 1.2, s, 0), closed)}" stroke-width="${fmt(6 * w)}"/>`);
      parts.push(`<path d="${smoothPath(wobble(shape.pts, 2, s, 1), closed)}" stroke-width="${fmt(2 * w)}" stroke-opacity="0.8"/>`);
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">${parts.join('')}</svg>`;
};

/** Points on a slightly irregular circle, for eyes and round shapes. */
export const ring = (cx: number, cy: number, r: number, n = 8): Array<[number, number]> =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as [number, number];
  });

export const svgDataUrl = (svg: string): string => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

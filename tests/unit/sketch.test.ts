import { describe, expect, it } from 'vitest';
import { EXAMPLE_STYLE, PREPARED_EXAMPLES } from '../../src/browser/pet/examples';
import { appearanceKey } from '../../src/shared/pet-validation';
import { renderSketch } from '../../src/shared/sketch';

describe('sketch renderer and examples', () => {
  const shape = [{ pts: [[10, 10], [60, 12], [58, 60], [12, 58]] as Array<[number, number]>, closed: true, color: '#e63946' }];

  it('is deterministic, so the same example always looks the same', () => {
    expect(renderSketch(shape, 'crayon', 4)).toBe(renderSketch(shape, 'crayon', 4));
  });

  it('draws each style differently, all keeping the named color', () => {
    const [a, b, c] = (['fineliner', 'crayon', 'brush'] as const).map((s) => renderSketch(shape, s, 4));
    expect(a !== b && b !== c).toBe(true);
    for (const svg of [a, b, c]) expect(svg).toContain('#e63946');
  });

  it('offers three examples in three different styles with matching artwork keys', () => {
    expect(PREPARED_EXAMPLES).toHaveLength(3);
    expect(new Set(PREPARED_EXAMPLES.map((e) => EXAMPLE_STYLE[e.id])).size).toBe(3);
    for (const e of PREPARED_EXAMPLES) {
      expect(e.sprite.imageDataUrl.startsWith('data:image/svg+xml')).toBe(true);
      expect(e.sprite.sourceKey).toBe(appearanceKey(e.card.appearance));
      expect(e.card.habits.length <= 2).toBe(true);
    }
  });
});

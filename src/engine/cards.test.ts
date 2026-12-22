import { describe, expect, it } from 'vitest';
import { createShoe, hiLoValue, seededRng, shuffle } from './cards';

describe('cards', () => {
  it('crea 6 mazos con ids únicos', () => {
    const shoe = createShoe(6, seededRng(1));
    expect(shoe).toHaveLength(312);
    expect(new Set(shoe.map((c) => c.id)).size).toBe(312);
    expect(shoe.filter((c) => c.rank === 'A')).toHaveLength(24);
  });
  it('baraja de forma determinista con RNG inyectado y sin mutar', () => {
    const base = [1, 2, 3, 4, 5, 6, 7, 8];
    const a = shuffle(base, seededRng(42));
    const b = shuffle(base, seededRng(42));
    expect(a).toEqual(b);
    expect(base).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect([...a].sort()).toEqual(base);
  });
  it('rng que siempre da 0 produce una permutación conocida', () => {
    expect(shuffle([1, 2, 3], () => 0)).toEqual([2, 3, 1]);
  });
  it('hiLoValue', () => {
    expect(['2', '3', '4', '5', '6'].map((r) => hiLoValue({ rank: r as '2' }))).toEqual([1, 1, 1, 1, 1]);
    expect(['7', '8', '9'].map((r) => hiLoValue({ rank: r as '7' }))).toEqual([0, 0, 0]);
    expect(['10', 'J', 'Q', 'K', 'A'].map((r) => hiLoValue({ rank: r as 'A' }))).toEqual([-1, -1, -1, -1, -1]);
  });
  it('un zapato completo suma 0 en Hi-Lo', () => {
    expect(createShoe(6).reduce((s, c) => s + hiLoValue(c), 0)).toBe(0);
  });
});

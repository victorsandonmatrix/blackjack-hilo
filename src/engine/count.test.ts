import { describe, expect, it } from 'vitest';
import { computeTrueCount, decksRemaining, initialCount, revealCards } from './count';
import { mk } from './testUtils';

describe('count', () => {
  it('redondea mazos restantes a 0.5 (mín 0.5)', () => {
    expect(decksRemaining(312)).toBe(6);
    expect(decksRemaining(260)).toBe(5);
    expect(decksRemaining(240)).toBe(4.5); // 4.615
    expect(decksRemaining(250)).toBe(5); // 4.81
    expect(decksRemaining(10)).toBe(0.5);
    expect(decksRemaining(0)).toBe(0.5);
  });
  it('cuenta real truncada hacia cero', () => {
    expect(computeTrueCount(7, 2)).toBe(3);
    expect(computeTrueCount(-7, 2)).toBe(-3);
    expect(computeTrueCount(-1, 2)).toBe(0);
    expect(Object.is(computeTrueCount(-1, 2), -0)).toBe(false);
  });
  it('actualiza la corrida al revelar cartas', () => {
    let c = initialCount(104);
    c = revealCards(c, mk('2', '5', '6', 'K', '8'), 99);
    expect(c.running).toBe(2);
    expect(c.decksRemaining).toBe(2);
    expect(c.trueCount).toBe(1);
    expect(c.cardsRemaining).toBe(99);
  });
});

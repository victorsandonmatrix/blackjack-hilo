import { describe, expect, it } from 'vitest';
import { cardValue, handValue, isPair } from './hand';
import { mk } from './testUtils';

describe('hand', () => {
  it('valores duros', () => {
    expect(handValue(mk('10', '7'))).toMatchObject({ total: 17, soft: false, bust: false, blackjack: false });
    expect(handValue(mk('K', 'Q', '5'))).toMatchObject({ total: 25, bust: true });
  });
  it('As suave y duro', () => {
    expect(handValue(mk('A', '6'))).toMatchObject({ total: 17, soft: true });
    expect(handValue(mk('A', '6', '10'))).toMatchObject({ total: 17, soft: false });
  });
  it('varios ases', () => {
    expect(handValue(mk('A', 'A'))).toMatchObject({ total: 12, soft: true });
    expect(handValue(mk('A', 'A', 'A', '8'))).toMatchObject({ total: 21, soft: true });
    expect(handValue(mk('A', 'A', 'K', '9'))).toMatchObject({ total: 21, soft: false });
    expect(handValue(mk('A', 'A', 'K', 'Q'))).toMatchObject({ total: 22, bust: true });
  });
  it('blackjack solo con 2 cartas y no tras dividir', () => {
    expect(handValue(mk('A', 'K')).blackjack).toBe(true);
    expect(handValue(mk('A', 'K'), { fromSplit: true }).blackjack).toBe(false);
    expect(handValue(mk('7', '7', '7')).blackjack).toBe(false);
  });
  it('isPair por valor', () => {
    expect(isPair(mk('K', '10'))).toBe(true);
    expect(isPair(mk('J', 'Q'))).toBe(true);
    expect(isPair(mk('8', '8'))).toBe(true);
    expect(isPair(mk('A', 'A'))).toBe(true);
    expect(isPair(mk('9', '8'))).toBe(false);
    expect(isPair(mk('8', '8', '8'))).toBe(false);
  });
  it('cardValue', () => {
    expect(cardValue('A')).toBe(11);
    expect(cardValue('Q')).toBe(10);
    expect(cardValue({ rank: '7' })).toBe(7);
  });
});

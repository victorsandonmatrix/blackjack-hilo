import { describe, expect, it } from 'vitest';
import type { Action, Rank } from '../engine/types';
import { recommendAction, recommendInsurance } from './advisor';
import { ctx } from './testutil';

interface Case { hand: Rank[]; up: Rank; index: number; dir: 'gte' | 'lte'; dev: Action; basic: Action }

const CASES: Case[] = [
  { hand: ['10', '6'], up: '10', index: 0, dir: 'gte', dev: 'stand', basic: 'hit' },
  { hand: ['10', '5'], up: '10', index: 4, dir: 'gte', dev: 'stand', basic: 'hit' },
  { hand: ['10', 'K'], up: '5', index: 5, dir: 'gte', dev: 'split', basic: 'stand' },
  { hand: ['Q', '10'], up: '6', index: 4, dir: 'gte', dev: 'split', basic: 'stand' },
  { hand: ['6', '4'], up: '10', index: 4, dir: 'gte', dev: 'double', basic: 'hit' },
  { hand: ['10', '2'], up: '3', index: 2, dir: 'gte', dev: 'stand', basic: 'hit' },
  { hand: ['10', '2'], up: '2', index: 3, dir: 'gte', dev: 'stand', basic: 'hit' },
  { hand: ['6', '5'], up: 'A', index: 1, dir: 'gte', dev: 'double', basic: 'hit' },
  { hand: ['5', '4'], up: '2', index: 1, dir: 'gte', dev: 'double', basic: 'hit' },
  { hand: ['7', '3'], up: 'A', index: 4, dir: 'gte', dev: 'double', basic: 'hit' },
  { hand: ['6', '3'], up: '7', index: 3, dir: 'gte', dev: 'double', basic: 'hit' },
  { hand: ['9', '7'], up: '9', index: 5, dir: 'gte', dev: 'stand', basic: 'hit' },
  { hand: ['10', '3'], up: '2', index: -1, dir: 'lte', dev: 'hit', basic: 'stand' },
  { hand: ['10', '2'], up: '4', index: -1, dir: 'lte', dev: 'hit', basic: 'stand' },
  { hand: ['10', '2'], up: '5', index: -2, dir: 'lte', dev: 'hit', basic: 'stand' },
  { hand: ['10', '2'], up: '6', index: -1, dir: 'lte', dev: 'hit', basic: 'stand' },
  { hand: ['10', '3'], up: '3', index: -2, dir: 'lte', dev: 'hit', basic: 'stand' },
];

describe('Illustrious 18 (sin rendición)', () => {
  for (const k of CASES) {
    const name = `${k.hand.join(',')} vs ${k.up} (${k.dir === 'gte' ? '≥' : '≤'} ${k.index})`;
    it(`${name}: en el índice se desvía`, () => {
      const r = recommendAction(ctx(k.hand, k.up, k.index));
      expect(r.action).toBe(k.dev);
      expect(r.basic).toBe(k.basic);
      expect(r.deviation).toBe(true);
      expect(r.explanation).toMatch(/Desviación por la cuenta/);
    });
    it(`${name}: un paso antes juega básica`, () => {
      const tc = k.dir === 'gte' ? k.index - 1 : k.index + 1;
      const r = recommendAction(ctx(k.hand, k.up, tc));
      expect(r.action).toBe(k.basic);
      expect(r.deviation).toBe(false);
    });
  }

  it('16 contra 10 con tres cartas también se planta con real ≥ 0', () => {
    expect(recommendAction(ctx(['5', '5', '6'], '10', 0)).action).toBe('stand');
  });
  it('8,8 contra 10 divide aunque la cuenta sea alta', () => {
    expect(recommendAction(ctx(['8', '8'], '10', 6)).action).toBe('split');
  });
  it('6,6 contra 4 con cuenta negativa sigue dividiendo', () => {
    expect(recommendAction(ctx(['6', '6'], '4', -3)).action).toBe('split');
  });
  it('desviación de doblar no aplica si no se puede doblar', () => {
    const r = recommendAction(ctx(['6', '5'], 'A', 5, { canDouble: false }));
    expect(r.action).toBe('hit');
    expect(r.deviation).toBe(false);
  });
  it('10,10 no se divide si no se puede dividir', () => {
    expect(recommendAction(ctx(['10', '10'], '6', 6, { canSplit: false })).action).toBe('stand');
  });
  it('suave 16 contra 10 no usa la desviación del 16 duro', () => {
    expect(recommendAction(ctx(['A', '5'], '10', 3)).action).toBe('hit');
  });
  it('explicación de ejemplo del diseño', () => {
    expect(recommendAction(ctx(['10', '6'], '10', 2)).explanation).toMatch(
      /^Con tantas cartas altas por salir, 16 contra 10 se planta\./,
    );
  });

  it('seguro: tomar con real ≥ +3', () => {
    expect(recommendInsurance(3).take).toBe(true);
    expect(recommendInsurance(2).take).toBe(false);
    expect(recommendInsurance(-1).take).toBe(false);
  });
});

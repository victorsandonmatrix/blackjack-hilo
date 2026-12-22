import { describe, expect, it } from 'vitest';
import type { Action, Rank } from '../engine/types';
import { basicStrategy } from './basic';
import { c, hand } from './testutil';

const UPS: Rank[] = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A'];
const M: Record<string, Action> = { H: 'hit', S: 'stand', D: 'double', P: 'split' };

function row(ranks: Rank[], expected: string, canDouble = true, canSplit = true) {
  const codes = expected.split(' ');
  UPS.forEach((up, i) => {
    const got = basicStrategy(hand(...ranks), c(up), canDouble, canSplit).action;
    expect(got, `${ranks.join(',')} vs ${up}`).toBe(M[codes[i]]);
  });
}

describe('totales duros', () => {
  it('5–8 siempre pide', () => {
    row(['2', '3'], 'H H H H H H H H H H', true, false);
    row(['3', '5'], 'H H H H H H H H H H');
  });
  it('9', () => row(['4', '5'], 'H D D D D H H H H H'));
  it('10', () => row(['4', '6'], 'D D D D D D D D H H'));
  it('11 (pide contra As en S17)', () => row(['5', '6'], 'D D D D D D D D D H'));
  it('12', () => row(['10', '2'], 'H H S S S H H H H H'));
  it('13–16', () => {
    row(['10', '3'], 'S S S S S H H H H H');
    row(['10', '4'], 'S S S S S H H H H H');
    row(['10', '5'], 'S S S S S H H H H H');
    row(['10', '6'], 'S S S S S H H H H H');
  });
  it('17–21 se planta', () => {
    row(['10', '7'], 'S S S S S S S S S S');
    row(['10', '2', '9'], 'S S S S S S S S S S');
  });
  it('tres cartas: 16 contra 10 pide, 11 sin poder doblar pide', () => {
    row(['5', '5', '6'], 'S S S S S H H H H H', false, false);
    row(['2', '4', '5'], 'H H H H H H H H H H', false, false);
  });
});

describe('totales suaves', () => {
  it('A,2 / A,3', () => {
    row(['A', '2'], 'H H H D D H H H H H');
    row(['A', '3'], 'H H H D D H H H H H');
  });
  it('A,4 / A,5', () => {
    row(['A', '4'], 'H H D D D H H H H H');
    row(['A', '5'], 'H H D D D H H H H H');
  });
  it('A,6', () => row(['A', '6'], 'H D D D D H H H H H'));
  it('A,7 (Ds vs 3–6; S vs 2,7,8; H vs 9,10,A)', () => row(['A', '7'], 'S D D D D S S H H H'));
  it('A,8 / A,9 se plantan (S17)', () => {
    row(['A', '8'], 'S S S S S S S S S S');
    row(['A', '9'], 'S S S S S S S S S S');
  });
  it('suave 18 sin poder doblar: se planta donde sería Ds', () => {
    row(['A', '3', '4'], 'S S S S S S S H H H', false, false);
    const d = basicStrategy(hand('A', '7'), c('6'), false, false);
    expect(d.ideal).toBe('double');
    expect(d.fallback).toBe('stand');
    expect(d.action).toBe('stand');
  });
  it('suave sin poder doblar (D): pide', () => {
    const d = basicStrategy(hand('A', '2', '3'), c('5'), false, false);
    expect(d.action).toBe('hit');
    expect(d.fallback).toBe('hit');
  });
});

describe('parejas (DAS)', () => {
  it('2,2 y 3,3', () => {
    row(['2', '2'], 'P P P P P P H H H H');
    row(['3', '3'], 'P P P P P P H H H H');
  });
  it('4,4 divide contra 5 y 6', () => row(['4', '4'], 'H H H P P H H H H H'));
  it('5,5 como 10', () => row(['5', '5'], 'D D D D D D D D H H'));
  it('6,6', () => row(['6', '6'], 'P P P P P H H H H H'));
  it('7,7', () => row(['7', '7'], 'P P P P P P H H H H'));
  it('8,8 siempre (también contra As)', () => row(['8', '8'], 'P P P P P P P P P P'));
  it('9,9 (planta contra 7, 10, A)', () => row(['9', '9'], 'P P P P P S P P S S'));
  it('10,10 y figuras mixtas se plantan', () => {
    row(['10', '10'], 'S S S S S S S S S S');
    row(['J', 'Q'], 'S S S S S S S S S S');
  });
  it('A,A siempre divide', () => row(['A', 'A'], 'P P P P P P P P P P'));
  it('sin poder dividir, se juega como total', () => {
    row(['8', '8'], 'S S S S S H H H H H', true, false);
    row(['A', 'A'], 'H H H H H H H H H H', true, false);
    row(['4', '4'], 'H H H H H H H H H H', true, false);
    const d = basicStrategy(hand('8', '8'), c('10'), true, false);
    expect(d.ideal).toBe('split');
    expect(d.fallback).toBe('hit');
  });
});

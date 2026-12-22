import { describe, expect, it } from 'vitest';
import { DEFAULT_RULES } from '../engine/types';
import {
  evaluateBet,
  evaluateDecision,
  evaluateInsurance,
  explainCount,
  recommendAction,
  recommendBet,
} from './advisor';
import { ctx } from './testutil';

const R = DEFAULT_RULES;

describe('recommendAction', () => {
  it('explica la jugada básica', () => {
    const r = recommendAction(ctx(['5', '6'], '6'));
    expect(r.action).toBe('double');
    expect(r.deviation).toBe(false);
    expect(r.explanation).toBe('11 contra 6: dobla, el crupier tiene una carta débil.');
  });
  it('fallback explicado cuando no puede doblar', () => {
    const r = recommendAction(ctx(['A', '7'], '6', 0, { canDouble: false }));
    expect(r.action).toBe('stand');
    expect(r.explanation).toMatch(/A,7 contra 6: plántate/);
  });
  it('21 se planta', () => {
    expect(recommendAction(ctx(['5', '6', '10'], '10')).action).toBe('stand');
  });
});

describe('evaluateDecision', () => {
  it('error contra desviación usa el tono del diseño', () => {
    const e = evaluateDecision(ctx(['10', '6'], '10', 2), 'hit');
    expect(e.correct).toBe(false);
    expect(e.recommended).toBe('stand');
    expect(e.explanation).toBe(
      'Pediste con 16 contra 10. Con este zapato lo mejor era plantarse: quedaban muchas cartas altas.',
    );
  });
  it('error de básica', () => {
    const e = evaluateDecision(ctx(['10', '6'], '6', 0), 'hit');
    expect(e.correct).toBe(false);
    expect(e.explanation).toMatch(/^Pediste con 16 contra 6\. Lo correcto era plantarse/);
  });
  it('acierto', () => {
    expect(evaluateDecision(ctx(['8', '8'], 'A'), 'split').correct).toBe(true);
  });
  it('seguro', () => {
    expect(evaluateInsurance(true, 3).correct).toBe(true);
    expect(evaluateInsurance(true, 1).correct).toBe(false);
    expect(evaluateInsurance(false, 0).correct).toBe(true);
  });
});

describe('recommendBet', () => {
  it('unidades por cuenta real', () => {
    expect(recommendBet(-3, R, 1000).amount).toBe(10);
    expect(recommendBet(0, R, 1000).amount).toBe(10);
    expect(recommendBet(1, R, 1000).units).toBe(1);
    expect(recommendBet(2, R, 1000).amount).toBe(20);
    expect(recommendBet(3, R, 1000).amount).toBe(40);
    expect(recommendBet(4, R, 1000).amount).toBe(80);
    expect(recommendBet(9, R, 1000).units).toBe(8);
  });
  it('acotada a máximo, mínimo y banca', () => {
    expect(recommendBet(5, { ...R, maxBet: 50 }, 1000).amount).toBe(50);
    expect(recommendBet(5, R, 35).amount).toBe(30);
    expect(recommendBet(0, { ...R, minBet: 25 }, 1000).amount).toBe(25);
    expect(recommendBet(0, R, 5).amount).toBe(5);
  });
});

describe('evaluateBet', () => {
  it('coincide con la sugerida', () => {
    expect(evaluateBet(40, 3, R, 1000).correct).toBe(true);
    expect(evaluateBet(10, 3, R, 1000).correct).toBe(false);
    expect(evaluateBet(100, 0, R, 1000).correct).toBe(false);
    expect(evaluateBet(80, 6, R, 1000).correct).toBe(true);
  });
  it('mínima aceptada con real ≤ +1', () => {
    expect(evaluateBet(10, 1, R, 1000).correct).toBe(true);
    expect(evaluateBet(10, -4, R, 1000).correct).toBe(true);
  });
  it('tolerancia por redondeo a la unidad', () => {
    expect(evaluateBet(25, 2, R, 1000).correct).toBe(false); // 2.5 → 3 unidades
    expect(evaluateBet(24, 2, R, 1000).correct).toBe(true);
  });
  it('explicaciones', () => {
    expect(evaluateBet(100, 0, R, 1000).explanation).toMatch(/^Apostaste 100 con real 0/);
    expect(evaluateBet(40, 3, R, 1000).explanation).toMatch(/^Apuesta bien elegida/);
  });
});

describe('explainCount', () => {
  it('frases', () => {
    expect(explainCount(3)).toBe('El zapato viene cargado de cartas altas.');
    expect(explainCount(0)).toBe('El zapato está neutro.');
    expect(explainCount(-3)).toMatch(/cartas bajas/);
  });
});

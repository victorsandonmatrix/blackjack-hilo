// Estrategia básica: 6 mazos, S17, DAS, sin rendición.
import type { Action, Card } from '../engine/types';
import { analyzeHand, dealerValue } from './hand';

/**
 * Códigos de tabla:
 *  H  = pedir, S = plantarse, P = dividir,
 *  D  = doblar (si no se puede, pedir),
 *  Ds = doblar (si no se puede, plantarse).
 */
export type Code = 'H' | 'S' | 'P' | 'D' | 'Ds';

// Columnas: crupier 2,3,4,5,6,7,8,9,10,A
type Row = readonly [Code, Code, Code, Code, Code, Code, Code, Code, Code, Code];

const H = 'H', S = 'S', P = 'P', D = 'D', Ds = 'Ds';

/** Totales duros 5–21 (≤ 8 siempre pedir, ≥ 17 siempre plantarse). */
export const HARD: Readonly<Record<number, Row>> = {
  8:  [H, H, H, H, H, H, H, H, H, H],
  9:  [H, D, D, D, D, H, H, H, H, H],
  10: [D, D, D, D, D, D, D, D, H, H],
  11: [D, D, D, D, D, D, D, D, D, H],
  12: [H, H, S, S, S, H, H, H, H, H],
  13: [S, S, S, S, S, H, H, H, H, H],
  14: [S, S, S, S, S, H, H, H, H, H],
  15: [S, S, S, S, S, H, H, H, H, H],
  16: [S, S, S, S, S, H, H, H, H, H],
  17: [S, S, S, S, S, S, S, S, S, S],
};

/** Totales suaves 13 (A,2) – 20 (A,9). Suave 12 = pedir; 21 = plantarse. */
export const SOFT: Readonly<Record<number, Row>> = {
  13: [H, H, H, D, D, H, H, H, H, H],
  14: [H, H, H, D, D, H, H, H, H, H],
  15: [H, H, D, D, D, H, H, H, H, H],
  16: [H, H, D, D, D, H, H, H, H, H],
  17: [H, D, D, D, D, H, H, H, H, H],
  18: [S, Ds, Ds, Ds, Ds, S, S, H, H, H],
  19: [S, S, S, S, S, S, S, S, S, S],
  20: [S, S, S, S, S, S, S, S, S, S],
};

/** Parejas por valor de carta (2..11, 11 = As). P = dividir; resto = jugar como total. */
export const PAIRS: Readonly<Record<number, Row>> = {
  2:  [P, P, P, P, P, P, H, H, H, H],
  3:  [P, P, P, P, P, P, H, H, H, H],
  4:  [H, H, H, P, P, H, H, H, H, H],
  5:  [D, D, D, D, D, D, D, D, H, H],
  6:  [P, P, P, P, P, H, H, H, H, H],
  7:  [P, P, P, P, P, P, H, H, H, H],
  8:  [P, P, P, P, P, P, P, P, P, P],
  9:  [P, P, P, P, P, S, P, P, S, S],
  10: [S, S, S, S, S, S, S, S, S, S],
  11: [P, P, P, P, P, P, P, P, P, P],
};

function col(dealer: number): number {
  return dealer - 2; // 2..11 → 0..9
}

/** Código de tabla para una mano (sin considerar canDouble/canSplit salvo para elegir tabla). */
export function lookupCode(
  total: number,
  soft: boolean,
  pairValue: number | null,
  dealer: number,
): Code {
  const c = col(dealer);
  if (pairValue !== null) {
    const code = PAIRS[pairValue][c];
    if (code === 'P') return 'P';
  }
  if (soft) {
    if (total >= 19) return 'S';
    if (total <= 12) return 'H';
    return SOFT[total][c];
  }
  if (total >= 17) return 'S';
  if (total <= 8) return 'H';
  return HARD[total][c];
}

export interface BasicDecision {
  /** Jugada ideal según tabla (podría no estar permitida). */
  ideal: Action;
  /** Jugada efectiva respetando canDouble/canSplit. */
  action: Action;
  /** Jugada alternativa si no se puede doblar o dividir. */
  fallback: Action;
  code: Code;
  /** Se jugó la mano como pareja (dividir). */
  splitConsidered: boolean;
}

function totalDecision(total: number, soft: boolean, dealer: number, canDouble: boolean): BasicDecision {
  const code = lookupCode(total, soft, null, dealer);
  switch (code) {
    case 'D':
      return { ideal: 'double', action: canDouble ? 'double' : 'hit', fallback: 'hit', code, splitConsidered: false };
    case 'Ds':
      return { ideal: 'double', action: canDouble ? 'double' : 'stand', fallback: 'stand', code, splitConsidered: false };
    case 'S':
      return { ideal: 'stand', action: 'stand', fallback: 'stand', code, splitConsidered: false };
    default:
      return { ideal: 'hit', action: 'hit', fallback: 'hit', code, splitConsidered: false };
  }
}

/** Resuelve la estrategia básica para una mano respetando qué está permitido. */
export function basicStrategy(
  hand: Card[],
  dealerUp: Card,
  canDouble: boolean,
  canSplit: boolean,
): BasicDecision {
  const info = analyzeHand(hand);
  const dealer = dealerValue(dealerUp);
  const byTotal = totalDecision(info.total, info.soft, dealer, canDouble);
  if (info.pair && lookupCode(info.total, info.soft, info.pairValue, dealer) === 'P') {
    if (canSplit) {
      return { ideal: 'split', action: 'split', fallback: byTotal.action, code: 'P', splitConsidered: true };
    }
    return { ...byTotal, ideal: 'split', fallback: byTotal.action };
  }
  return byTotal;
}

/** Atajo: jugada básica efectiva. */
export function basicAction(hand: Card[], dealerUp: Card, canDouble: boolean, canSplit: boolean): Action {
  return basicStrategy(hand, dealerUp, canDouble, canSplit).action;
}

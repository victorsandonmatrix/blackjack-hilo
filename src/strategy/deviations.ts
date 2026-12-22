// Desviaciones "Illustrious 18" (sin rendición), 6 mazos S17.
// El seguro (real ≥ +3) se trata aparte en advisor.recommendInsurance.
import type { Action } from '../engine/types';
import type { HandInfo } from './hand';

export type Direction = 'gte' | 'lte';

export interface Deviation {
  id: string;
  /** 'hard' = total duro (no suave); 'pair' = pareja de ese valor que puede dividirse. */
  kind: 'hard' | 'pair';
  /** Total duro, o valor de carta de la pareja. */
  player: number;
  /** Carta del crupier 2..11 (11 = As). */
  dealer: number;
  index: number;
  direction: Direction;
  /** Jugada cuando se cumple el índice. */
  action: Action;
}

export const INSURANCE_INDEX = 3;

export const DEVIATIONS: readonly Deviation[] = [
  { id: '16v10', kind: 'hard', player: 16, dealer: 10, index: 0, direction: 'gte', action: 'stand' },
  { id: '15v10', kind: 'hard', player: 15, dealer: 10, index: 4, direction: 'gte', action: 'stand' },
  { id: 'TTv5', kind: 'pair', player: 10, dealer: 5, index: 5, direction: 'gte', action: 'split' },
  { id: 'TTv6', kind: 'pair', player: 10, dealer: 6, index: 4, direction: 'gte', action: 'split' },
  { id: '10v10', kind: 'hard', player: 10, dealer: 10, index: 4, direction: 'gte', action: 'double' },
  { id: '12v3', kind: 'hard', player: 12, dealer: 3, index: 2, direction: 'gte', action: 'stand' },
  { id: '12v2', kind: 'hard', player: 12, dealer: 2, index: 3, direction: 'gte', action: 'stand' },
  { id: '11vA', kind: 'hard', player: 11, dealer: 11, index: 1, direction: 'gte', action: 'double' },
  { id: '9v2', kind: 'hard', player: 9, dealer: 2, index: 1, direction: 'gte', action: 'double' },
  { id: '10vA', kind: 'hard', player: 10, dealer: 11, index: 4, direction: 'gte', action: 'double' },
  { id: '9v7', kind: 'hard', player: 9, dealer: 7, index: 3, direction: 'gte', action: 'double' },
  { id: '16v9', kind: 'hard', player: 16, dealer: 9, index: 5, direction: 'gte', action: 'stand' },
  { id: '13v2', kind: 'hard', player: 13, dealer: 2, index: -1, direction: 'lte', action: 'hit' },
  { id: '12v4', kind: 'hard', player: 12, dealer: 4, index: -1, direction: 'lte', action: 'hit' },
  { id: '12v5', kind: 'hard', player: 12, dealer: 5, index: -2, direction: 'lte', action: 'hit' },
  { id: '12v6', kind: 'hard', player: 12, dealer: 6, index: -1, direction: 'lte', action: 'hit' },
  { id: '13v3', kind: 'hard', player: 13, dealer: 3, index: -2, direction: 'lte', action: 'hit' },
];

export function indexMet(dev: Pick<Deviation, 'index' | 'direction'>, trueCount: number): boolean {
  return dev.direction === 'gte' ? trueCount >= dev.index : trueCount <= dev.index;
}

/**
 * Busca la desviación aplicable que cambia la jugada básica.
 * @param basicAction jugada básica efectiva (ya respetando canDouble/canSplit).
 */
export function findDeviation(
  info: HandInfo,
  dealer: number,
  trueCount: number,
  canDouble: boolean,
  canSplit: boolean,
  basicAction: Action,
): Deviation | null {
  for (const dev of DEVIATIONS) {
    if (dev.dealer !== dealer) continue;
    if (dev.kind === 'pair') {
      if (!info.pair || info.pairValue !== dev.player || !canSplit) continue;
    } else {
      if (info.soft || info.total !== dev.player) continue;
      if (basicAction === 'split') continue; // la pareja se divide: no aplica el total
    }
    if (dev.action === 'double' && !canDouble) continue;
    if (dev.action === basicAction) continue;
    if (indexMet(dev, trueCount)) return dev;
  }
  return null;
}

/** Formatea un índice con signo: +3, 0, −1. */
export function formatIndex(n: number): string {
  if (n > 0) return `+${n}`;
  if (n < 0) return `−${Math.abs(n)}`;
  return '0';
}

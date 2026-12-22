// Helpers privados de la estrategia (no dependen del motor).
import type { Card, Rank } from '../engine/types';

/** Valor de una carta: A = 11, figuras = 10. */
export function rankValue(rank: Rank): number {
  if (rank === 'A') return 11;
  if (rank === 'J' || rank === 'Q' || rank === 'K' || rank === '10') return 10;
  return Number(rank);
}

export interface HandInfo {
  total: number;
  soft: boolean;
  /** Dos cartas del mismo valor (10/J/Q/K cuentan como pareja de dieces). */
  pair: boolean;
  /** Valor de la carta de la pareja (A = 11). */
  pairValue: number;
}

export function analyzeHand(cards: Card[]): HandInfo {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    const v = rankValue(c.rank);
    if (v === 11) aces++;
    total += v;
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  const pair = cards.length === 2 && rankValue(cards[0].rank) === rankValue(cards[1].rank);
  return {
    total,
    soft: aces > 0,
    pair,
    pairValue: pair ? rankValue(cards[0].rank) : 0,
  };
}

/** Valor de la carta del crupier, 2..11 (As = 11). */
export function dealerValue(card: Card): number {
  return rankValue(card.rank);
}

/** Nombre corto de la carta del crupier para las frases. */
export function dealerName(v: number): string {
  return v === 11 ? 'As' : String(v);
}

function pairLabel(v: number): string {
  return v === 11 ? 'A,A' : `${v},${v}`;
}

/** Descripción de la mano del jugador para las frases. */
export function handLabel(cards: Card[], info: HandInfo, asPair: boolean): string {
  if (asPair && info.pair) return pairLabel(info.pairValue);
  if (info.soft) {
    if (cards.length === 2) return `A,${info.total - 11}`;
    return `${info.total} suave`;
  }
  return String(info.total);
}

import type { Card, Rank } from './types';

/** Construye cartas (palo ♠) con ids únicos a partir de rangos. */
export function mk(...ranks: Rank[]): Card[] {
  return ranks.map((rank, i) => ({ rank, suit: '♠', id: `t-${rank}-${i}` }));
}

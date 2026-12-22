import type { Card, HandValue, Rank } from './types';

/** Valor de una carta: As = 11, figuras = 10. */
export function cardValue(card: Pick<Card, 'rank'> | Rank): number {
  const rank = typeof card === 'string' ? card : card.rank;
  if (rank === 'A') return 11;
  if (rank === 'J' || rank === 'Q' || rank === 'K') return 10;
  return Number(rank);
}

export function handValue(cards: readonly Card[], opts: { fromSplit?: boolean } = {}): HandValue {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.rank === 'A') {
      aces++;
      total += 1;
    } else {
      total += cardValue(c);
    }
  }
  let soft = false;
  if (aces > 0 && total + 10 <= 21) {
    total += 10;
    soft = true;
  }
  return {
    total,
    soft,
    blackjack: !opts.fromSplit && cards.length === 2 && total === 21,
    bust: total > 21,
  };
}

/** Par por valor: 10/J/Q/K son par entre sí. */
export function isPair(cards: readonly Card[]): boolean {
  return cards.length === 2 && cardValue(cards[0]) === cardValue(cards[1]);
}

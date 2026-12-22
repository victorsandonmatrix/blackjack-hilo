import type { Card, Rank, Suit } from '../engine/types.ts';
import { hiLoValue } from '../engine/cards.ts';

const make = (list: [Rank, Suit][]): Card[] => list.map(([rank, suit], i) => ({ rank, suit, id: `demo-${i}` }));

/** Abanico del hero. */
export const HERO_CARDS = make([['5', '♠'], ['K', '♥'], ['3', '♣'], ['9', '♦'], ['6', '♠'], ['A', '♥'], ['2', '♦']]);

/** Secuencia de la sección «cuenta corrida»: termina en +3. */
export const STORY_CARDS = make([
  ['5', '♠'], ['K', '♦'], ['3', '♣'], ['6', '♥'], ['9', '♣'], ['A', '♠'], ['2', '♦'], ['4', '♥'],
]);
export const STORY_DECKS = 1.5;

export function runningAfter(cards: readonly Card[]): number {
  return cards.reduce((s, c) => s + hiLoValue(c), 0);
}

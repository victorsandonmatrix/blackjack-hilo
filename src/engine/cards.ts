import type { Card, Rank, Suit } from './types';

export type Rng = () => number;

export const SUITS: readonly Suit[] = ['♠', '♥', '♦', '♣'];
export const RANKS: readonly Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

/** Mazo(s) ordenados, con ids únicos del tipo "3-10♣-17" (mazo-carta-índice). */
export function createOrderedShoe(decks: number): Card[] {
  const cards: Card[] = [];
  let i = 0;
  for (let d = 1; d <= decks; d++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        cards.push({ rank, suit, id: `${d}-${rank}${suit}-${i++}` });
      }
    }
  }
  return cards;
}

/** Fisher–Yates. Devuelve una copia barajada; no muta la entrada. */
export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}

/** Zapato barajado de `decks` mazos. */
export function createShoe(decks: number, rng: Rng = Math.random): Card[] {
  return shuffle(createOrderedShoe(decks), rng);
}

/** Valor Hi-Lo: 2–6 = +1, 7–9 = 0, 10/J/Q/K/A = −1. */
export function hiLoValue(card: Pick<Card, 'rank'>): number {
  switch (card.rank) {
    case '2':
    case '3':
    case '4':
    case '5':
    case '6':
      return 1;
    case '7':
    case '8':
    case '9':
      return 0;
    default:
      return -1;
  }
}

/** PRNG determinista (mulberry32). */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hash FNV-1a de una cadena (para sembrar el PRNG de forma pura). */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

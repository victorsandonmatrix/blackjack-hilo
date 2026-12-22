import { hiLoValue } from './cards';
import type { Card, CountState } from './types';

/** Mazos restantes redondeados al 0.5 más cercano, mínimo 0.5. */
export function decksRemaining(cardsRemaining: number): number {
  return Math.max(0.5, Math.round((cardsRemaining / 52) * 2) / 2);
}

export function computeTrueCount(running: number, decks: number): number {
  const tc = Math.trunc(running / decks);
  return tc === 0 ? 0 : tc; // evita -0
}

export function makeCount(running: number, cardsRemaining: number): CountState {
  const decks = decksRemaining(cardsRemaining);
  return { running, cardsRemaining, decksRemaining: decks, trueCount: computeTrueCount(running, decks) };
}

export function initialCount(cardsRemaining: number): CountState {
  return makeCount(0, cardsRemaining);
}

/** Actualiza la cuenta al revelar cartas (boca arriba). */
export function revealCards(count: CountState, cards: readonly Card[], cardsRemaining: number = count.cardsRemaining): CountState {
  let running = count.running;
  for (const c of cards) running += hiLoValue(c);
  return makeCount(running, cardsRemaining);
}

/** Cambia solo las cartas restantes (p. ej. al repartir la oculta). */
export function withCardsRemaining(count: CountState, cardsRemaining: number): CountState {
  return makeCount(count.running, cardsRemaining);
}

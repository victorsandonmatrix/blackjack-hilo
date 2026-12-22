import type { Action, Card, DecisionRecord, HandOutcome, Rank, Suit } from '../engine/types.ts';
import { handValue, hiLoValue } from './api.ts';

export const SUIT_NAMES: Record<Suit, string> = {
  '♠': 'picas',
  '♥': 'corazones',
  '♦': 'diamantes',
  '♣': 'tréboles',
};

const RANK_NAMES: Partial<Record<Rank, string>> = { A: 'As', J: 'Jota', Q: 'Reina', K: 'Rey' };

export function rankName(rank: Rank): string {
  return RANK_NAMES[rank] ?? rank;
}

export function cardLabel(card: Card): string {
  return `${rankName(card.rank)} de ${SUIT_NAMES[card.suit]}`;
}

export function isRed(suit: Suit): boolean {
  return suit === '♥' || suit === '♦';
}

/** Valor Hi-Lo de una carta: 2–6 = +1, 7–9 = 0, 10–A = −1. */
export function hiLo(rank: Rank): number {
  return hiLoValue({ rank });
}

export function cardPoints(rank: Rank): number {
  if (rank === 'A') return 11;
  if (rank === 'J' || rank === 'Q' || rank === 'K') return 10;
  return Number(rank);
}

/** Valor de mano (calculado por el motor). */
export function handTotal(cards: Card[]): { total: number; soft: boolean } {
  const v = handValue(cards);
  return { total: v.total, soft: v.soft };
}

export function totalLabel(cards: Card[]): string {
  const { total, soft } = handTotal(cards);
  if (soft && total < 21) return `${total - 10}/${total}`;
  return String(total);
}

/** "+3", "−2", "0" con signo menos tipográfico. */
export function signed(n: number): string {
  if (n > 0) return `+${n}`;
  if (n < 0) return `−${Math.abs(n)}`;
  return '0';
}

export function money(n: number): string {
  // Con apuestas de 25 el 3:2 y el seguro dejan medias fichas: se muestran, no se redondean.
  return n.toLocaleString('en-US', { maximumFractionDigits: 1 });
}

export function signedMoney(n: number): string {
  if (n > 0) return `+${money(n)}`;
  if (n < 0) return `−${money(Math.abs(n))}`;
  return '±0';
}

export const ACTION_INFINITIVE: Record<Action | 'insurance' | 'no-insurance', string> = {
  hit: 'pedir',
  stand: 'plantarse',
  double: 'doblar',
  split: 'dividir',
  insurance: 'tomar el seguro',
  'no-insurance': 'rechazar el seguro',
};

export const ACTION_PAST: Record<Action | 'insurance' | 'no-insurance', string> = {
  hit: 'Pediste',
  stand: 'Te plantaste',
  double: 'Doblaste',
  split: 'Dividiste',
  insurance: 'Tomaste el seguro',
  'no-insurance': 'Rechazaste el seguro',
};

export const ACTION_LABEL: Record<Action, string> = {
  hit: 'Pedir',
  stand: 'Plantarse',
  double: 'Doblar',
  split: 'Dividir',
};

export const OUTCOME_LABEL: Record<HandOutcome, string> = {
  win: 'Ganaste',
  lose: 'Perdiste',
  push: 'Empate',
  blackjack: 'Blackjack',
  bust: 'Te pasaste',
};

export function dealerUpName(rank: Rank): string {
  return rank === 'A' ? 'As' : ['J', 'Q', 'K'].includes(rank) ? '10' : rank;
}

/** "Pediste con 16 contra 10." */
export function describeDecision(d: DecisionRecord): string {
  const past = ACTION_PAST[d.chosen];
  if (d.chosen === 'insurance' || d.chosen === 'no-insurance') {
    return `${past} con el As del crupier y cuenta real ${signed(d.trueCount)}.`;
  }
  const hand = d.pair
    ? `un par (${d.playerTotal})`
    : d.soft
      ? `${d.playerTotal} suave`
      : String(d.playerTotal);
  return `${past} con ${hand} contra ${dealerUpName(d.dealerUp)}.`;
}

export const CHIP_VALUES = [10, 25, 100, 500] as const;
export type ChipValue = (typeof CHIP_VALUES)[number];

export const CHIP_COLORS: Record<ChipValue, { bg: string; dark: string }> = {
  10: { bg: '#2F5FA8', dark: '#234780' },
  25: { bg: '#2E7D5B', dark: '#1F5A40' },
  100: { bg: '#1A1A1A', dark: '#3A3A3A' },
  500: { bg: '#6B4A9E', dark: '#4E3474' },
};

/** Descompone una cantidad en fichas (mayor a menor). */
export function chipBreakdown(amount: number): ChipValue[] {
  const out: ChipValue[] = [];
  let rest = Math.max(0, Math.round(amount));
  for (const v of [...CHIP_VALUES].reverse()) {
    while (rest >= v) {
      out.push(v);
      rest -= v;
    }
  }
  if (rest > 0 && out.length === 0) out.push(10);
  return out;
}

export function randomQuizGap(rng: () => number = Math.random): number {
  return 3 + Math.floor(rng() * 3); // 3–5
}

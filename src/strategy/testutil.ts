import type { Card, DecisionContext, Rank } from '../engine/types';
import { DEFAULT_RULES } from '../engine/types';

let n = 0;
export function c(rank: Rank): Card {
  return { rank, suit: '♠', id: `t-${rank}-${n++}` };
}
export function hand(...ranks: Rank[]): Card[] {
  return ranks.map(c);
}
export function ctx(
  ranks: Rank[],
  up: Rank,
  trueCount = 0,
  opts: { canDouble?: boolean; canSplit?: boolean } = {},
): DecisionContext {
  const h = hand(...ranks);
  return {
    hand: h,
    dealerUp: c(up),
    trueCount,
    canDouble: opts.canDouble ?? h.length === 2,
    canSplit: opts.canSplit ?? (h.length === 2),
    rules: DEFAULT_RULES,
  };
}

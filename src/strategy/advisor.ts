// API pública de la estrategia: recomendaciones y evaluaciones.
import type { Action, BetRecommendation, DecisionContext, Recommendation, Rules } from '../engine/types';
import { basicStrategy } from './basic';
import { findDeviation, formatIndex, INSURANCE_INDEX } from './deviations';
import {
  explainBasic,
  explainCount,
  explainDeviation,
  explainWrongDeviation,
  basicReason,
  INFINITIVE,
  PAST,
} from './explanations';
import { analyzeHand, dealerName, dealerValue, handLabel } from './hand';

export { explainCount };

export function recommendAction(ctx: DecisionContext): Recommendation {
  const { hand, dealerUp, trueCount, canDouble, canSplit } = ctx;
  const info = analyzeHand(hand);
  const dealer = dealerValue(dealerUp);
  const dName = dealerName(dealer);
  const label = handLabel(hand, info, info.pair);

  if (info.total >= 21) {
    return {
      action: 'stand',
      basic: 'stand',
      deviation: false,
      explanation: `${info.total === 21 ? '21' : label} contra ${dName}: plántate, no hay nada que mejorar.`,
    };
  }

  const basic = basicStrategy(hand, dealerUp, canDouble, canSplit);
  const dev = findDeviation(info, dealer, trueCount, canDouble, canSplit, basic.action);
  if (dev) {
    return {
      action: dev.action,
      basic: basic.action,
      deviation: true,
      explanation: explainDeviation(label, dName, dev, trueCount),
    };
  }
  return {
    action: basic.action,
    basic: basic.action,
    deviation: false,
    explanation: explainBasic(label, dName, info, dealer, basic),
  };
}

export interface DecisionEvaluation {
  correct: boolean;
  recommended: Action;
  deviation: boolean;
  explanation: string;
}

/** Evalúa una jugada tomada frente a la recomendación (básica + desviaciones). */
export function evaluateDecision(ctx: DecisionContext, chosen: Action): DecisionEvaluation {
  const rec = recommendAction(ctx);
  if (chosen === rec.action) {
    return { correct: true, recommended: rec.action, deviation: rec.deviation, explanation: rec.explanation };
  }
  const info = analyzeHand(ctx.hand);
  const dealer = dealerValue(ctx.dealerUp);
  const label = handLabel(ctx.hand, info, info.pair);
  const head = `${PAST[chosen]} con ${label} contra ${dealerName(dealer)}.`;
  let tail: string;
  if (rec.deviation) {
    const basic = basicStrategy(ctx.hand, ctx.dealerUp, ctx.canDouble, ctx.canSplit);
    const dev = findDeviation(info, dealer, ctx.trueCount, ctx.canDouble, ctx.canSplit, basic.action);
    tail = dev ? explainWrongDeviation(dev, ctx.trueCount) : `Lo mejor era ${INFINITIVE[rec.action]}.`;
  } else if (info.total >= 21) {
    tail = 'Lo correcto era plantarse.';
  } else {
    const basic = basicStrategy(ctx.hand, ctx.dealerUp, ctx.canDouble, ctx.canSplit);
    tail = `Lo correcto era ${INFINITIVE[rec.action]}: ${basicReason(info, dealer, basic)}.`;
  }
  return { correct: false, recommended: rec.action, deviation: rec.deviation, explanation: `${head} ${tail}` };
}

export function recommendInsurance(trueCount: number): { take: boolean; explanation: string } {
  if (trueCount >= INSURANCE_INDEX) {
    return {
      take: true,
      explanation: `Toma el seguro: con real ${formatIndex(trueCount)} quedan tantos dieces que el seguro rinde. Desviación por la cuenta (real ≥ +${INSURANCE_INDEX}).`,
    };
  }
  return {
    take: false,
    explanation: `No tomes el seguro: con real ${formatIndex(trueCount)} no quedan dieces suficientes; solo compensa con real +${INSURANCE_INDEX} o más.`,
  };
}

export function evaluateInsurance(take: boolean, trueCount: number): { correct: boolean; explanation: string } {
  const rec = recommendInsurance(trueCount);
  if (take === rec.take) return { correct: true, explanation: rec.explanation };
  const head = take ? 'Tomaste el seguro.' : 'Rechazaste el seguro.';
  return { correct: false, explanation: `${head} ${rec.explanation}` };
}

/** Unidades según la cuenta real: ≤ +1 → 1; +2 → 2; +3 → 4; ≥ +4 → 8. */
export function betUnits(trueCount: number): number {
  if (trueCount >= 4) return 8;
  if (trueCount === 3) return 4;
  if (trueCount === 2) return 2;
  return 1;
}

function clampBet(amount: number, rules: Rules, bankroll: number): number {
  let a = Math.min(amount, rules.maxBet, bankroll);
  a = Math.floor(a / rules.unit) * rules.unit;
  a = Math.max(a, rules.minBet);
  if (a > bankroll) a = Math.max(0, bankroll); // banca por debajo de la mínima
  return a;
}

export function recommendBet(trueCount: number, rules: Rules, bankroll: number): BetRecommendation {
  const units = betUnits(trueCount);
  const ideal = units * rules.unit;
  const amount = clampBet(ideal, rules, bankroll);
  const tc = formatIndex(trueCount);
  let explanation: string;
  if (units === 1) {
    explanation = `Real ${tc}: apuesta mínima. ${explainCount(trueCount)}`;
  } else {
    explanation = `Real ${tc}: ${units} unidades. ${explainCount(trueCount)}`;
  }
  if (amount < ideal) {
    explanation += ` Limitada a ${amount} por ${amount >= rules.maxBet ? 'el máximo de la mesa' : 'tu banca'}.`;
  }
  return { units, amount, explanation };
}

export function evaluateBet(
  betAmount: number,
  trueCount: number,
  rules: Rules,
  bankroll: number,
): { correct: boolean; explanation: string } {
  const rec = recommendBet(trueCount, rules, bankroll);
  const tc = formatIndex(trueCount);
  const sameUnits = Math.round(betAmount / rules.unit) === Math.round(rec.amount / rules.unit);
  const minOk = trueCount <= 1 && betAmount <= Math.max(rules.minBet, rec.amount);
  if (sameUnits || minOk) {
    return {
      correct: true,
      explanation: `Apuesta bien elegida: con real ${tc} tocaba ${rec.amount === rules.minBet && rec.units === 1 ? 'la mínima' : rec.amount}.`,
    };
  }
  const more = betAmount > rec.amount;
  const why = more
    ? trueCount <= 1
      ? 'el zapato no daba ventaja, así que tocaba la mínima'
      : `tocaba ${rec.amount}; apostar de más arriesga sin ventaja suficiente`
    : `tocaba ${rec.amount}; con cartas altas por salir conviene subir`;
  return { correct: false, explanation: `Apostaste ${betAmount} con real ${tc}: ${why}.` };
}

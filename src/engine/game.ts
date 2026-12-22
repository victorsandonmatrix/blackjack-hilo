import { evaluateDecision, evaluateInsurance } from '../strategy/advisor';
import { createShoe, hashString, seededRng, type Rng } from './cards';
import { initialCount, revealCards, withCardsRemaining } from './count';
import { handValue, isPair } from './hand';
import {
  DEFAULT_RULES,
  type Action,
  type Card,
  type DecisionRecord,
  type GameAction,
  type GameState,
  type PlayerHand,
  type Rules,
} from './types';

export interface CreateGameOptions {
  rules?: Partial<Rules>;
  bankroll?: number;
  rng?: Rng;
  /** Zapato predefinido (la siguiente carta es shoe[0]); no se baraja. */
  shoe?: Card[];
}

export const DEFAULT_BANKROLL = 1000;

function cutIndexFor(totalCards: number, rules: Rules): number {
  return Math.floor(totalCards * rules.penetration);
}

export function createGame(opts: CreateGameOptions = {}): GameState {
  const rules: Rules = { ...DEFAULT_RULES, ...opts.rules };
  const shoe = opts.shoe ? opts.shoe.slice() : createShoe(rules.decks, opts.rng ?? Math.random);
  return {
    rules,
    shoe,
    discards: 0,
    cutIndex: cutIndexFor(shoe.length, rules),
    needsShuffle: false,
    count: initialCount(shoe.length),
    phase: 'betting',
    bankroll: opts.bankroll ?? DEFAULT_BANKROLL,
    pendingBet: rules.minBet,
    dealer: { cards: [], holeRevealed: false },
    hands: [],
    activeHand: 0,
    insuranceBet: 0,
    trueCountAtBet: 0,
    decisions: [],
    roundNet: 0,
    handsPlayed: 0,
  };
}

// ---------- helpers internos (operan sobre un borrador clonado) ----------

type Draft = GameState;

function cloneState(s: GameState): Draft {
  return {
    ...s,
    count: { ...s.count },
    dealer: { cards: s.dealer.cards.slice(), holeRevealed: s.dealer.holeRevealed },
    hands: s.hands.map((h) => ({ ...h, cards: h.cards.slice() })),
    decisions: s.decisions.slice(),
  };
}

/** RNG puro: sembrado a partir del estado (mismo estado → mismo barajado). */
function rngFromState(s: GameState): Rng {
  const key = `${s.handsPlayed}|${s.discards}|${s.bankroll}|${s.shoe.map((c) => c.id).join(',')}`;
  return seededRng(hashString(key));
}

function tableCards(s: Draft): Card[] {
  return [...s.dealer.cards, ...s.hands.flatMap((h) => h.cards)];
}

/** El zapato se acabó a mitad de mano: rebaraja los descartes (todo menos lo que hay en la mesa). */
function reshuffleDiscardsMidHand(s: Draft, rng: Rng) {
  const onTable = new Set(tableCards(s).map((c) => c.id));
  const fresh = createShoe(s.rules.decks, rng).filter((c) => !onTable.has(c.id));
  s.shoe = fresh;
  s.discards = onTable.size;
  s.cutIndex = cutIndexFor(fresh.length + onTable.size, s.rules);
  s.count = initialCount(fresh.length);
  s.needsShuffle = false;
}

function draw(s: Draft, faceUp: boolean, rng: Rng): Card {
  if (s.shoe.length === 0) reshuffleDiscardsMidHand(s, rng);
  const card = s.shoe[0];
  s.shoe = s.shoe.slice(1);
  s.discards += 1;
  s.count = faceUp ? revealCards(s.count, [card], s.shoe.length) : withCardsRemaining(s.count, s.shoe.length);
  if (s.discards >= s.cutIndex) s.needsShuffle = true;
  return card;
}

function revealHole(s: Draft) {
  if (s.dealer.holeRevealed) return;
  s.dealer.holeRevealed = true;
  const hole = s.dealer.cards[1];
  if (hole) s.count = revealCards(s.count, [hole], s.shoe.length);
}

function settle(s: Draft) {
  revealHole(s);
  const dv = handValue(s.dealer.cards);
  let net = 0;
  for (const h of s.hands) {
    const hv = handValue(h.cards, { fromSplit: h.fromSplit });
    let outcome: PlayerHand['outcome'];
    let payout: number;
    if (hv.bust) {
      outcome = 'bust';
      payout = -h.bet;
    } else if (hv.blackjack && dv.blackjack) {
      outcome = 'push';
      payout = 0;
    } else if (hv.blackjack) {
      outcome = 'blackjack';
      payout = h.bet * s.rules.blackjackPayout;
    } else if (dv.blackjack) {
      outcome = 'lose';
      payout = -h.bet;
    } else if (dv.bust || hv.total > dv.total) {
      outcome = 'win';
      payout = h.bet;
    } else if (hv.total === dv.total) {
      outcome = 'push';
      payout = 0;
    } else {
      outcome = 'lose';
      payout = -h.bet;
    }
    h.outcome = outcome;
    h.payout = payout;
    h.done = true;
    s.bankroll += h.bet + payout; // las apuestas se descontaron al ponerlas
    net += payout;
  }
  // seguro: se resolvió en INSURANCE (insuranceBet ya descontado y, si ganó, cobrado)
  if (s.insuranceBet > 0) net += dv.blackjack ? s.insuranceBet * 2 : -s.insuranceBet;
  s.roundNet = net;
  s.handsPlayed += 1;
  s.phase = 'settled';
}

function playDealer(s: Draft, rng: Rng) {
  revealHole(s);
  for (;;) {
    const v = handValue(s.dealer.cards);
    if (v.total < 17 || (v.total === 17 && v.soft && s.rules.dealerHitsSoft17)) {
      s.dealer.cards.push(draw(s, true, rng));
    } else break;
  }
}

/** Avanza a la siguiente mano pendiente, o al crupier / liquidación. */
function advance(s: Draft, rng: Rng) {
  for (let i = 0; i < s.hands.length; i++) {
    const h = s.hands[i];
    if (h.done) continue;
    if (h.cards.length === 1) {
      h.cards.push(draw(s, true, rng));
      if (h.splitAces) {
        h.done = true;
        continue;
      }
    }
    if (handValue(h.cards, { fromSplit: h.fromSplit }).total >= 21) {
      h.done = true;
      continue;
    }
    s.activeHand = i;
    s.phase = 'playing';
    return;
  }
  s.activeHand = Math.max(0, s.hands.length - 1);
  const allBust = s.hands.every((h) => handValue(h.cards).bust);
  if (allBust) settle(s);
  else s.phase = 'dealer';
}

export function canDouble(s: GameState, handIndex = s.activeHand): boolean {
  const h = s.hands[handIndex];
  if (!h || h.done || h.cards.length !== 2 || h.splitAces) return false;
  if (h.fromSplit && !s.rules.doubleAfterSplit) return false;
  return s.bankroll >= h.bet;
}

export function canSplit(s: GameState, handIndex = s.activeHand): boolean {
  const h = s.hands[handIndex];
  if (!h || h.done || h.splitAces || !isPair(h.cards)) return false;
  if (s.hands.length >= s.rules.maxSplitHands) return false;
  return s.bankroll >= h.bet;
}

/** Acciones legales del jugador en el estado actual. */
export function legalActions(s: GameState): Action[] {
  if (s.phase !== 'playing') return [];
  const out: Action[] = ['hit', 'stand'];
  if (canDouble(s)) out.push('double');
  if (canSplit(s)) out.push('split');
  return out;
}

function afterInitialCheck(s: Draft) {
  const ph = s.hands[0];
  if (handValue(ph.cards).blackjack) settle(s);
  else s.phase = 'playing';
}

// ---------- reductor ----------

function onDeal(state: GameState, rng: Rng): GameState {
  if (state.phase !== 'betting') return state;
  const bet = state.pendingBet;
  if (bet < state.rules.minBet || bet > state.rules.maxBet || bet > state.bankroll) return state;
  const s = cloneState(state);
  s.trueCountAtBet = s.count.trueCount;
  s.bankroll -= bet;
  s.decisions = [];
  s.insuranceBet = 0;
  s.roundNet = 0;
  s.activeHand = 0;
  s.dealer = { cards: [], holeRevealed: false };
  const hand: PlayerHand = { cards: [], bet, doubled: false, fromSplit: false, splitAces: false, done: false };
  s.hands = [hand];
  hand.cards.push(draw(s, true, rng));
  s.dealer.cards.push(draw(s, true, rng));
  hand.cards.push(draw(s, true, rng));
  s.dealer.cards.push(draw(s, false, rng));

  const up = s.dealer.cards[0];
  if (up.rank === 'A') {
    s.phase = 'insurance';
    return s;
  }
  if (handValue([up]).total === 10 && handValue(s.dealer.cards).blackjack) {
    settle(s); // peek: blackjack del crupier
    return s;
  }
  afterInitialCheck(s);
  return s;
}

function onInsurance(state: GameState, take: boolean): GameState {
  if (state.phase !== 'insurance') return state;
  const s = cloneState(state);
  const cost = s.hands[0].bet / 2;
  if (take) {
    if (s.bankroll < cost) return state;
    s.bankroll -= cost;
    s.insuranceBet = cost;
  }
  const hv = handValue(s.hands[0].cards);
  const ev = evaluateInsurance(take, s.count.trueCount);
  const chosen = take ? 'insurance' : 'no-insurance';
  const recommended = ev.correct ? chosen : take ? 'no-insurance' : 'insurance';
  const record: DecisionRecord = {
    handIndex: 0,
    playerTotal: hv.total,
    soft: hv.soft,
    pair: isPair(s.hands[0].cards),
    dealerUp: s.dealer.cards[0].rank,
    trueCount: s.count.trueCount,
    chosen,
    recommended,
    correct: ev.correct,
    explanation: ev.explanation,
  };
  s.decisions.push(record);

  if (handValue(s.dealer.cards).blackjack) {
    if (s.insuranceBet > 0) s.bankroll += s.insuranceBet * 3; // devuelve apuesta + 2:1
    settle(s);
    return s;
  }
  afterInitialCheck(s);
  return s;
}

function onPlayer(state: GameState, action: Action, rng: Rng): GameState {
  if (state.phase !== 'playing') return state;
  if (!legalActions(state).includes(action)) return state;
  const s = cloneState(state);
  const idx = s.activeHand;
  const h = s.hands[idx];
  const hv = handValue(h.cards, { fromSplit: h.fromSplit });
  const ctxCanDouble = canDouble(state);
  const ctxCanSplit = canSplit(state);
  const rec = evaluateDecision({
    hand: h.cards.slice(),
    dealerUp: s.dealer.cards[0],
    trueCount: s.count.trueCount,
    canDouble: ctxCanDouble,
    canSplit: ctxCanSplit,
    rules: s.rules,
  }, action);
  s.decisions.push({
    handIndex: idx,
    playerTotal: hv.total,
    soft: hv.soft,
    pair: isPair(h.cards),
    dealerUp: s.dealer.cards[0].rank,
    trueCount: s.count.trueCount,
    chosen: action,
    recommended: rec.recommended,
    correct: rec.correct,
    explanation: rec.explanation,
  });

  switch (action) {
    case 'hit': {
      h.cards.push(draw(s, true, rng));
      const v = handValue(h.cards, { fromSplit: h.fromSplit });
      if (v.total >= 21) h.done = true;
      break;
    }
    case 'stand':
      h.done = true;
      break;
    case 'double':
      s.bankroll -= h.bet;
      h.bet *= 2;
      h.doubled = true;
      h.cards.push(draw(s, true, rng));
      h.done = true;
      break;
    case 'split': {
      s.bankroll -= h.bet;
      const aces = h.cards[0].rank === 'A';
      const second = h.cards[1];
      const first: PlayerHand = { ...h, cards: [h.cards[0]], fromSplit: true, splitAces: aces, done: false };
      const other: PlayerHand = { cards: [second], bet: h.bet, doubled: false, fromSplit: true, splitAces: aces, done: false };
      s.hands.splice(idx, 1, first, other);
      first.cards.push(draw(s, true, rng));
      if (aces) {
        first.done = true;
        other.cards.push(draw(s, true, rng));
        other.done = true;
      } else if (handValue(first.cards, { fromSplit: true }).total >= 21) {
        first.done = true;
      }
      break;
    }
  }
  if (!s.hands[idx].done) return s;
  advance(s, rng);
  return s;
}

function onNextRound(state: GameState, rng: Rng): GameState {
  if (state.phase !== 'settled') return state;
  const s = cloneState(state);
  s.dealer = { cards: [], holeRevealed: false };
  s.hands = [];
  s.activeHand = 0;
  s.insuranceBet = 0;
  s.decisions = [];
  s.phase = 'betting';
  if (s.needsShuffle) {
    s.shoe = createShoe(s.rules.decks, rng);
    s.discards = 0;
    s.cutIndex = cutIndexFor(s.shoe.length, s.rules);
    s.needsShuffle = false;
    s.count = initialCount(s.shoe.length);
  }
  return s;
}

/**
 * Reductor puro: nunca muta `state`. Las acciones inválidas devuelven el mismo objeto.
 * `rng` es opcional; por defecto se usa un PRNG sembrado con el propio estado (determinista).
 */
export function dispatch(state: GameState, action: GameAction, rng?: Rng): GameState {
  const r = () => rng ?? rngFromState(state);
  switch (action.type) {
    case 'SET_BET': {
      if (state.phase !== 'betting') return state;
      const a = action.amount;
      if (!Number.isFinite(a) || a < state.rules.minBet || a > state.rules.maxBet || a > state.bankroll) return state;
      if (a === state.pendingBet) return state;
      return { ...state, pendingBet: a };
    }
    case 'DEAL':
      return onDeal(state, r());
    case 'INSURANCE':
      return onInsurance(state, action.take);
    case 'PLAYER':
      return onPlayer(state, action.action, r());
    case 'DEALER_PLAY': {
      if (state.phase !== 'dealer') return state;
      const s = cloneState(state);
      playDealer(s, r());
      settle(s);
      return s;
    }
    case 'NEXT_ROUND':
      return onNextRound(state, r());
    case 'RESET_BANKROLL': {
      if (state.phase !== 'betting' && state.phase !== 'settled') return state;
      const amount = action.amount ?? DEFAULT_BANKROLL;
      if (!Number.isFinite(amount) || amount < 0) return state;
      return { ...state, bankroll: amount, pendingBet: Math.min(state.pendingBet, Math.max(state.rules.minBet, amount)) };
    }
    default:
      return state;
  }
}

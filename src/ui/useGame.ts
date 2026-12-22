import { useCallback, useEffect, useMemo, useReducer } from 'react';
import type {
  Action,
  BetRecommendation,
  DecisionRecord,
  GameAction,
  GameState,
  HandOutcome,
  Recommendation,
} from '../engine/types.ts';
import {
  canDouble as engineCanDouble,
  canSplit as engineCanSplit,
  createGame,
  dispatch as engineDispatch,
  evaluateBet,
  recommendAction,
  recommendBet,
  recommendInsurance,
} from './api.ts';
import { randomQuizGap } from './lib.ts';
import { EMPTY_STATS, loadPersisted, savePersisted } from './storage.ts';
import type { Mode, SessionStats } from './storage.ts';

export const START_BANKROLL = 1000;
const DEALER_DELAY_MS = 650;

export interface HandReview {
  outcome?: HandOutcome;
  payout: number;
  bet: number;
}

export interface RoundReview {
  handNumber: number;
  net: number;
  hands: HandReview[];
  bet: number;
  trueCountAtBet: number;
  betCorrect: boolean;
  betExplanation: string;
  decisions: DecisionRecord[];
  shuffleNext: boolean;
}

export interface QuizState {
  open: boolean;
  handsUntil: number;
  feedback: { answer: number; actual: number; correct: boolean } | null;
}

export interface UIState {
  game: GameState;
  mode: Mode;
  stats: SessionStats;
  round: { bet: number; bankrollBefore: number } | null;
  review: RoundReview | null;
  quiz: QuizState;
  notebookOpen: boolean;
  hintOpen: boolean;
  /** La primera ficha de una ronda reemplaza la apuesta arrastrada; las siguientes suman. */
  freshBet: boolean;
}

export type UIAction =
  | { type: 'GAME'; action: GameAction }
  | { type: 'SET_MODE'; mode: Mode }
  | { type: 'SET_NOTEBOOK'; open: boolean }
  | { type: 'SET_HINT'; open: boolean }
  | { type: 'QUIZ_ANSWER'; value: number }
  | { type: 'QUIZ_SKIP' }
  | { type: 'QUIZ_CLOSE' }
  | { type: 'RESET_BANKROLL' }
  | { type: 'RESET_STATS' }
  | { type: 'BET_TOUCHED'; fresh: boolean };

function buildReview(prev: UIState, game: GameState): RoundReview {
  const bet = prev.round?.bet ?? game.hands.reduce((s, h) => s + h.bet, 0);
  const bankrollBefore = prev.round?.bankrollBefore ?? game.bankroll - game.roundNet;
  const evaluation = evaluateBet(bet, game.trueCountAtBet, game.rules, bankrollBefore);
  return {
    handNumber: game.handsPlayed,
    net: game.roundNet,
    hands: game.hands.map((h) => ({ outcome: h.outcome, payout: h.payout ?? 0, bet: h.bet })),
    bet,
    trueCountAtBet: game.trueCountAtBet,
    betCorrect: evaluation.correct,
    betExplanation: evaluation.explanation,
    decisions: game.decisions,
    shuffleNext: game.needsShuffle,
  };
}

/** Ajusta la apuesta pendiente si ya no cabe en la banca (el motor rechaza SET_BET inválidos). */
function clampPendingBet(game: GameState): GameState {
  const { minBet, maxBet } = game.rules;
  if (game.pendingBet <= game.bankroll || game.bankroll < minBet) return game;
  const fit = Math.max(minBet, Math.floor(Math.min(game.bankroll, maxBet) / minBet) * minBet);
  return engineDispatch(game, { type: 'SET_BET', amount: fit });
}

function applyGame(state: UIState, action: GameAction): UIState {
  const prevGame = state.game;
  let next: GameState;
  try {
    next = engineDispatch(prevGame, action);
  } catch (err) {
    console.error('Acción rechazada por el motor', action, err);
    return state;
  }
  if (next === prevGame) return state;

  let out: UIState = { ...state, game: next };

  if (action.type === 'DEAL' && prevGame.phase === 'betting' && next.phase !== 'betting') {
    out.round = { bet: prevGame.pendingBet, bankrollBefore: prevGame.bankroll };
    out.review = null;
  }

  if (prevGame.phase !== 'settled' && next.phase === 'settled') {
    const review = buildReview(out, next);
    const okDecisions = review.decisions.filter((d) => d.correct).length;
    out.review = review;
    out.stats = {
      ...state.stats,
      hands: state.stats.hands + 1,
      decisions: state.stats.decisions + review.decisions.length,
      decisionsCorrect: state.stats.decisionsCorrect + okDecisions,
      bets: state.stats.bets + 1,
      betsCorrect: state.stats.betsCorrect + (review.betCorrect ? 1 : 0),
      net: state.stats.net + next.roundNet,
    };
    if (state.mode === 'practica') {
      out.quiz = { ...state.quiz, handsUntil: state.quiz.handsUntil - 1 };
    }
  }

  if (next.phase === 'betting' || next.phase === 'settled') {
    out.game = clampPendingBet(out.game);
  }

  if (next.phase === 'betting' && prevGame.phase !== 'betting') {
    out.round = null;
    out.review = null;
    out.freshBet = true;
    // Recién barajado la cuenta es 0: la pregunta espera a la ronda siguiente.
    if (out.mode === 'practica' && out.quiz.handsUntil <= 0 && !prevGame.needsShuffle) {
      out.quiz = { ...out.quiz, open: true, feedback: null };
    }
  }
  return out;
}

export function uiReducer(state: UIState, action: UIAction): UIState {
  switch (action.type) {
    case 'GAME':
      return applyGame(state, action.action);
    case 'SET_MODE': {
      if (action.mode === state.mode) return state;
      return {
        ...state,
        mode: action.mode,
        notebookOpen: action.mode === 'practica' ? false : state.notebookOpen,
        quiz: { open: false, feedback: null, handsUntil: randomQuizGap() },
      };
    }
    case 'SET_NOTEBOOK': {
      if (action.open === state.notebookOpen) return state;
      const opens =
        action.open && state.mode === 'practica'
          ? state.stats.notebookOpens + 1
          : state.stats.notebookOpens;
      return { ...state, notebookOpen: action.open, stats: { ...state.stats, notebookOpens: opens } };
    }
    case 'SET_HINT':
      return { ...state, hintOpen: action.open };
    case 'QUIZ_ANSWER': {
      if (!state.quiz.open || state.quiz.feedback) return state;
      const actual = state.game.count.running;
      const correct = action.value === actual;
      return {
        ...state,
        stats: {
          ...state.stats,
          countAsked: state.stats.countAsked + 1,
          countCorrect: state.stats.countCorrect + (correct ? 1 : 0),
        },
        quiz: { ...state.quiz, feedback: { answer: action.value, actual, correct } },
      };
    }
    case 'QUIZ_SKIP':
      return { ...state, quiz: { open: false, feedback: null, handsUntil: randomQuizGap() } };
    case 'QUIZ_CLOSE':
      return { ...state, quiz: { open: false, feedback: null, handsUntil: randomQuizGap() } };
    case 'RESET_BANKROLL':
      return applyGame(state, { type: 'RESET_BANKROLL', amount: START_BANKROLL });
    case 'BET_TOUCHED':
      return state.freshBet === action.fresh ? state : { ...state, freshBet: action.fresh };
    case 'RESET_STATS':
      return { ...state, stats: { ...EMPTY_STATS } };
  }
}

export function persistableBankroll({ game, round }: Pick<UIState, 'game' | 'round'>): number {
  const inHand = game.phase !== 'betting' && game.phase !== 'settled';
  return inHand && round ? round.bankrollBefore : game.bankroll;
}

function init(): UIState {
  const saved = loadPersisted();
  const bankroll =
    saved.bankroll !== undefined && saved.bankroll > 0 ? saved.bankroll : START_BANKROLL;
  const mode = saved.mode ?? 'aprendizaje';
  const wide = typeof window !== 'undefined' && window.matchMedia?.('(min-width: 1100px)').matches;
  return {
    game: createGame({ bankroll }),
    mode,
    stats: saved.stats ?? { ...EMPTY_STATS },
    round: null,
    review: null,
    quiz: { open: false, feedback: null, handsUntil: randomQuizGap() },
    notebookOpen: mode === 'aprendizaje' && Boolean(wide),
    hintOpen: false,
    freshBet: true,
  };
}

export interface Advice {
  action: Recommendation | null;
  insurance: { take: boolean; explanation: string } | null;
  bet: BetRecommendation | null;
}

export function useGame() {
  const [state, send] = useReducer(uiReducer, undefined, init);
  const { game, mode, stats } = state;

  // Persistencia (fichas, estadísticas y modo). A mitad de mano se guarda la banca previa a la
  // apuesta: si se recarga la página, la mano se anula y las fichas vuelven.
  const settledBankroll = persistableBankroll(state);
  useEffect(() => {
    savePersisted({ bankroll: settledBankroll, stats, mode });
  }, [settledBankroll, stats, mode]);

  // Turno del crupier: el motor calcula, la UI solo espera un poco.
  useEffect(() => {
    if (game.phase !== 'dealer') return;
    const t = window.setTimeout(() => send({ type: 'GAME', action: { type: 'DEALER_PLAY' } }), DEALER_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [game.phase]);

  const active = game.phase === 'playing' ? game.hands[game.activeHand] : undefined;
  const dealerUp = game.dealer.cards[0];
  const canDouble = game.phase === 'playing' && engineCanDouble(game);
  const canSplit = game.phase === 'playing' && engineCanSplit(game);

  const advice: Advice = useMemo(() => {
    const out: Advice = { action: null, insurance: null, bet: null };
    try {
      if (game.phase === 'playing' && active && dealerUp) {
        out.action = recommendAction({
          hand: active.cards,
          dealerUp,
          trueCount: game.count.trueCount,
          canDouble,
          canSplit,
          rules: game.rules,
        });
      }
      if (game.phase === 'insurance') out.insurance = recommendInsurance(game.count.trueCount);
      if (game.phase === 'betting') {
        out.bet = recommendBet(game.count.trueCount, game.rules, game.bankroll);
      }
    } catch (err) {
      console.error('Error de la estrategia', err);
    }
    return out;
  }, [game.phase, active, dealerUp, game.count.trueCount, canDouble, canSplit, game.rules, game.bankroll]);

  const quizBlocking = state.quiz.open;
  const canDeal =
    game.phase === 'betting' &&
    !quizBlocking &&
    game.pendingBet >= game.rules.minBet &&
    game.pendingBet <= Math.min(game.rules.maxBet, game.bankroll);
  const broke =
    (game.phase === 'betting' || game.phase === 'settled') && game.bankroll < game.rules.minBet;

  const can: Record<Action, boolean> = {
    hit: game.phase === 'playing' && Boolean(active),
    stand: game.phase === 'playing' && Boolean(active),
    double: canDouble,
    split: canSplit,
  };

  const g = useCallback((action: GameAction) => send({ type: 'GAME', action }), []);

  const play = (a: Action) => {
    if (can[a]) g({ type: 'PLAYER', action: a });
  };

  const maxBet = Math.min(game.rules.maxBet, game.bankroll);
  const setBet = useCallback(
    (amount: number) => {
      const clamped = Math.max(game.rules.minBet, Math.min(amount, maxBet));
      g({ type: 'SET_BET', amount: clamped });
    },
    [g, maxBet, game.rules.minBet],
  );
  const addChip = useCallback(
    (v: number) => {
      setBet(state.freshBet ? v : game.pendingBet + v);
      send({ type: 'BET_TOUCHED', fresh: false });
    },
    [setBet, game.pendingBet, state.freshBet],
  );
  const placeBet = useCallback(
    (amount: number) => {
      setBet(amount);
      send({ type: 'BET_TOUCHED', fresh: false });
    },
    [setBet],
  );

  return {
    state,
    game,
    mode,
    stats,
    advice,
    can,
    canDeal,
    broke,
    maxBet,
    play,
    setBet,
    addChip,
    placeBet,
    clearBet: () => {
      g({ type: 'SET_BET', amount: game.rules.minBet });
      send({ type: 'BET_TOUCHED', fresh: true });
    },
    deal: () => canDeal && g({ type: 'DEAL' }),
    insurance: (take: boolean) => game.phase === 'insurance' && g({ type: 'INSURANCE', take }),
    next: () => game.phase === 'settled' && g({ type: 'NEXT_ROUND' }),
    resetBankroll: () => send({ type: 'RESET_BANKROLL' }),
    resetStats: () => send({ type: 'RESET_STATS' }),
    setMode: (m: Mode) => send({ type: 'SET_MODE', mode: m }),
    setNotebook: (open: boolean) => send({ type: 'SET_NOTEBOOK', open }),
    setHint: (open: boolean) => send({ type: 'SET_HINT', open }),
    answerQuiz: (value: number) => send({ type: 'QUIZ_ANSWER', value }),
    skipQuiz: () => send({ type: 'QUIZ_SKIP' }),
    closeQuiz: () => send({ type: 'QUIZ_CLOSE' }),
  };
}

export type GameApi = ReturnType<typeof useGame>;

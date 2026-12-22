import { describe, expect, it } from 'vitest';
import { createGame, legalActions } from '../engine/index.ts';
import type { Action } from '../engine/types.ts';
import { seededRng } from '../engine/index.ts';
import { persistableBankroll, uiReducer } from './useGame.ts';
import type { UIState } from './useGame.ts';
import { EMPTY_STATS } from './storage.ts';
import { cardLabel, describeDecision, money, signed, signedMoney } from './lib.ts';

function initial(mode: UIState['mode'] = 'aprendizaje'): UIState {
  return {
    game: createGame({ bankroll: 1000, rng: seededRng(42) }),
    mode,
    stats: { ...EMPTY_STATS },
    round: null,
    review: null,
    quiz: { open: false, feedback: null, handsUntil: 3 },
    notebookOpen: false,
    hintOpen: false,
    freshBet: true,
  };
}

function playRounds(state: UIState, rounds: number, pick: (i: number) => number): UIState {
  let s = state;
  let k = 0;
  for (let r = 0; r < rounds; r++) {
    if (s.quiz.open) s = uiReducer(s, { type: 'QUIZ_ANSWER', value: s.game.count.running });
    if (s.quiz.open) s = uiReducer(s, { type: 'QUIZ_CLOSE' });
    if (s.game.bankroll < 10) s = uiReducer(s, { type: 'RESET_BANKROLL' });
    s = uiReducer(s, { type: 'GAME', action: { type: 'DEAL' } });
    let guard = 0;
    while (s.game.phase !== 'settled' && guard++ < 50) {
      if (s.game.phase === 'insurance') {
        s = uiReducer(s, { type: 'GAME', action: { type: 'INSURANCE', take: pick(k++) % 2 === 0 } });
      } else if (s.game.phase === 'playing') {
        const legal: Action[] = legalActions(s.game);
        s = uiReducer(s, { type: 'GAME', action: { type: 'PLAYER', action: legal[pick(k++) % legal.length] } });
      } else if (s.game.phase === 'dealer') {
        s = uiReducer(s, { type: 'GAME', action: { type: 'DEALER_PLAY' } });
      } else break;
    }
    expect(s.game.phase).toBe('settled');
    expect(s.review).not.toBeNull();
    s = uiReducer(s, { type: 'GAME', action: { type: 'NEXT_ROUND' } });
    expect(s.game.phase).toBe('betting');
  }
  return s;
}

describe('uiReducer', () => {
  it('juega muchas manos y acumula estadísticas', () => {
    const rng = seededRng(7);
    const s = playRounds(initial(), 300, () => Math.floor(rng() * 1000));
    expect(s.stats.hands).toBe(300);
    expect(s.stats.bets).toBe(300);
    expect(s.stats.decisionsCorrect).toBeLessThanOrEqual(s.stats.decisions);
  });

  it('en Práctica pregunta la cuenta cada 3–5 manos', () => {
    const rng = seededRng(3);
    const s = playRounds(initial('practica'), 40, () => Math.floor(rng() * 1000));
    expect(s.stats.countAsked).toBeGreaterThanOrEqual(7);
    expect(s.stats.countCorrect).toBe(s.stats.countAsked);
  });

  it('cuenta las aperturas de libreta solo en Práctica', () => {
    let s = initial('practica');
    s = uiReducer(s, { type: 'SET_NOTEBOOK', open: true });
    s = uiReducer(s, { type: 'SET_NOTEBOOK', open: false });
    s = uiReducer(s, { type: 'SET_NOTEBOOK', open: true });
    expect(s.stats.notebookOpens).toBe(2);
    let a = initial('aprendizaje');
    a = uiReducer(a, { type: 'SET_NOTEBOOK', open: true });
    expect(a.stats.notebookOpens).toBe(0);
  });
});

describe('lib', () => {
  it('etiqueta cartas y signos', () => {
    expect(cardLabel({ rank: '10', suit: '♣', id: 'x' })).toBe('10 de tréboles');
    expect(cardLabel({ rank: 'A', suit: '♠', id: 'x' })).toBe('As de picas');
    expect(signed(-2)).toBe('−2');
    expect(signed(3)).toBe('+3');
    expect(
      describeDecision({
        handIndex: 0,
        playerTotal: 16,
        soft: false,
        pair: false,
        dealerUp: 'K',
        trueCount: 1,
        chosen: 'hit',
        recommended: 'stand',
        correct: false,
        explanation: '',
      }),
    ).toBe('Pediste con 16 contra 10.');
  });
});

describe('regresiones', () => {
  it('recargar a mitad de mano devuelve la apuesta', () => {
    let s = initial();
    for (let i = 0; i < 20 && s.game.phase !== 'playing'; i++) {
      s = uiReducer(s, { type: 'GAME', action: { type: 'DEAL' } });
      if (s.game.phase === 'settled') s = uiReducer(s, { type: 'GAME', action: { type: 'NEXT_ROUND' } });
    }
    expect(s.game.phase).toBe('playing');
    expect(persistableBankroll(s)).toBe(s.game.bankroll + s.game.hands[0].bet);
  });

  it('no pregunta la cuenta justo después de barajar', () => {
    const base = initial('practica');
    const settled: UIState = {
      ...base,
      game: { ...base.game, phase: 'settled', needsShuffle: true, handsPlayed: 9 },
      quiz: { open: false, feedback: null, handsUntil: 0 },
    };
    const next = uiReducer(settled, { type: 'GAME', action: { type: 'NEXT_ROUND' } });
    expect(next.game.count.running).toBe(0);
    expect(next.quiz.open).toBe(false);
    expect(next.quiz.handsUntil).toBe(0); // sigue pendiente para la próxima ronda
  });

  it('muestra las medias fichas sin redondear', () => {
    expect(money(1037.5)).toBe('1,037.5');
    expect(money(1000)).toBe('1,000');
    expect(signedMoney(-12.5)).toBe('−12.5');
  });
});

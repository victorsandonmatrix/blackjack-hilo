import { describe, expect, it, vi } from 'vitest';
import { seededRng } from './cards';
import { createGame, dispatch, legalActions } from './game';
import { handValue } from './hand';
import { mk } from './testUtils';
import type { GameAction, GameState, Rank } from './types';

vi.mock('../strategy/advisor', () => ({
  recommendAction: vi.fn(() => ({ action: 'stand', basic: 'stand', deviation: false, explanation: 'Plántate.' })),
  recommendInsurance: vi.fn((tc: number) => ({ take: tc >= 3, explanation: 'Seguro solo con real ≥ +3.' })),
  evaluateDecision: vi.fn((_ctx: unknown, chosen: string) => ({ correct: chosen === 'stand', recommended: 'stand', deviation: false, explanation: 'Plántate.' })),
  evaluateInsurance: vi.fn((take: boolean, tc: number) => ({ correct: take === tc >= 3, explanation: 'Seguro solo con real ≥ +3.' })),
}));

function game(ranks: Rank[], opts: { bankroll?: number; bet?: number; rules?: Parameters<typeof createGame>[0] extends infer O ? O extends { rules?: infer R } ? R : never : never } = {}) {
  let s = createGame({ shoe: mk(...ranks), bankroll: opts.bankroll ?? 1000, rules: opts.rules });
  s = dispatch(s, { type: 'SET_BET', amount: opts.bet ?? 100 });
  return s;
}

function run(s: GameState, ...actions: GameAction[]): GameState {
  return actions.reduce((acc, a) => dispatch(acc, a, seededRng(7)), s);
}

const hit: GameAction = { type: 'PLAYER', action: 'hit' };
const stand: GameAction = { type: 'PLAYER', action: 'stand' };
const double: GameAction = { type: 'PLAYER', action: 'double' };
const split: GameAction = { type: 'PLAYER', action: 'split' };
const deal: GameAction = { type: 'DEAL' };
const dealerPlay: GameAction = { type: 'DEALER_PLAY' };

function deepFreeze<T>(o: T): T {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
}

describe('createGame', () => {
  it('estado inicial', () => {
    const s = createGame({ rng: seededRng(1) });
    expect(s.shoe).toHaveLength(312);
    expect(s.cutIndex).toBe(234);
    expect(s.phase).toBe('betting');
    expect(s.bankroll).toBe(1000);
    expect(s.count).toEqual({ running: 0, cardsRemaining: 312, decksRemaining: 6, trueCount: 0 });
  });
});

describe('reparto y conteo', () => {
  it('reparte jugador-crupier-jugador-crupier y no cuenta la oculta', () => {
    const s = run(game(['2', '3', '4', 'K', '10']), deal);
    expect(s.hands[0].cards.map((c) => c.rank)).toEqual(['2', '4']);
    expect(s.dealer.cards.map((c) => c.rank)).toEqual(['3', 'K']);
    expect(s.dealer.holeRevealed).toBe(false);
    expect(s.count.running).toBe(3);
    expect(s.bankroll).toBe(900);
    expect(s.phase).toBe('playing');
    const end = run(s, stand, dealerPlay);
    // oculta K (−1) al voltearse; crupier 13 pide 10 (−1) → 23
    expect(end.dealer.holeRevealed).toBe(true);
    expect(end.count.running).toBe(1);
    expect(end.hands[0].outcome).toBe('win');
  });
  it('trueCountAtBet se fija en DEAL con la cuenta previa', () => {
    // primera mano deja corrida +4 en un zapato pequeño
    let s = run(game(['2', '3', '4', '5', '10', '9', '8', '7', '6', '6', '6', '6']), deal, stand, dealerPlay);
    expect(s.phase).toBe('settled');
    const tcBefore = s.count.trueCount;
    s = run(s, { type: 'NEXT_ROUND' }, deal);
    expect(s.trueCountAtBet).toBe(tcBefore);
  });
});

describe('liquidación', () => {
  it('blackjack natural paga 3:2 y liquida directamente', () => {
    const s = run(game(['A', '9', 'K', '7']), deal);
    expect(s.phase).toBe('settled');
    expect(s.hands[0].outcome).toBe('blackjack');
    expect(s.hands[0].payout).toBe(150);
    expect(s.roundNet).toBe(150);
    expect(s.bankroll).toBe(1150);
    expect(s.handsPlayed).toBe(1);
    expect(s.dealer.holeRevealed).toBe(true);
  });
  it('push devuelve la apuesta', () => {
    const s = run(game(['10', '10', '8', '8']), deal, stand, dealerPlay);
    expect(s.hands[0].outcome).toBe('push');
    expect(s.hands[0].payout).toBe(0);
    expect(s.bankroll).toBe(1000);
  });
  it('crupier se planta en 17 suave (S17)', () => {
    const s = run(game(['10', '6', '9', 'A', '5']), deal, stand, dealerPlay);
    expect(s.dealer.cards).toHaveLength(2);
    expect(s.hands[0].outcome).toBe('win');
  });
  it('con H17 el crupier pide en 17 suave', () => {
    const s = run(game(['10', '6', '9', 'A', '5'], { rules: { dealerHitsSoft17: true } }), deal, stand, dealerPlay);
    expect(s.dealer.cards.length).toBeGreaterThan(2); // 6+A = 17 suave → pide; 12 duro → sigue (rebaraja si hace falta)
    expect(handValue(s.dealer.cards).total).toBeGreaterThanOrEqual(17);
  });
  it('crupier pide hasta 17', () => {
    const s = run(game(['10', '5', '9', '10', '2', '9']), deal, stand, dealerPlay);
    expect(s.dealer.cards.map((c) => c.rank)).toEqual(['5', '10', '2']);
    expect(s.hands[0].outcome).toBe('win');
    expect(s.bankroll).toBe(1100);
  });
  it('si el jugador se pasa liquida sin jugar el crupier', () => {
    const s = run(game(['10', '10', '6', '6', 'K', '9']), deal, hit);
    expect(s.phase).toBe('settled');
    expect(s.hands[0].outcome).toBe('bust');
    expect(s.dealer.cards).toHaveLength(2);
    expect(s.dealer.holeRevealed).toBe(true);
    expect(s.bankroll).toBe(900);
    expect(s.roundNet).toBe(-100);
  });
  it('peek con 10 a la vista: blackjack del crupier termina la mano', () => {
    const s = run(game(['9', '10', '9', 'A']), deal);
    expect(s.phase).toBe('settled');
    expect(s.hands[0].outcome).toBe('lose');
    expect(s.bankroll).toBe(900);
  });
  it('blackjack contra blackjack es push', () => {
    const s = run(game(['A', 'K', 'Q', 'A']), deal);
    expect(s.hands[0].outcome).toBe('push');
    expect(s.bankroll).toBe(1000);
  });
});

describe('doblar', () => {
  it('dobla la apuesta, una carta y termina', () => {
    const s1 = run(game(['5', '9', '6', '7', '10', '2']), deal);
    expect(legalActions(s1)).toContain('double');
    const s2 = run(s1, double);
    expect(s2.hands[0].bet).toBe(200);
    expect(s2.hands[0].doubled).toBe(true);
    expect(s2.hands[0].cards).toHaveLength(3);
    expect(s2.phase).toBe('dealer');
    expect(s2.bankroll).toBe(800);
    const s3 = run(s2, dealerPlay); // crupier 16 + 2 = 18; jugador 21
    expect(s3.hands[0].payout).toBe(200);
    expect(s3.bankroll).toBe(1200);
  });
  it('no permite doblar sin fondos', () => {
    const s = run(game(['5', '9', '6', '7', '10'], { bankroll: 100 }), deal);
    expect(s.bankroll).toBe(0);
    expect(legalActions(s)).not.toContain('double');
    expect(dispatch(s, double)).toBe(s);
  });
});

describe('dividir', () => {
  it('divide 8s y juega cada mano', () => {
    let s = run(game(['8', '10', '8', '7', '3', '10']), deal, split);
    expect(s.hands).toHaveLength(2);
    expect(s.bankroll).toBe(800);
    expect(s.hands[0].cards.map((c) => c.rank)).toEqual(['8', '3']);
    expect(s.hands[1].cards.map((c) => c.rank)).toEqual(['8']);
    expect(s.activeHand).toBe(0);
    expect(legalActions(s)).toContain('double'); // DAS
    s = run(s, stand);
    expect(s.activeHand).toBe(1);
    expect(s.hands[1].cards.map((c) => c.rank)).toEqual(['8', '10']);
    s = run(s, stand);
    expect(s.phase).toBe('dealer');
    s = run(s, dealerPlay);
    expect(s.hands.map((h) => h.outcome)).toEqual(['lose', 'win']);
    expect(s.roundNet).toBe(0);
    expect(s.bankroll).toBe(1000);
  });
  it('sin DAS no se puede doblar tras dividir', () => {
    const s = run(game(['8', '10', '8', '7', '3', '10'], { rules: { doubleAfterSplit: false } }), deal, split);
    expect(legalActions(s)).not.toContain('double');
  });
  it('ases divididos: una carta cada uno, 21 no es blackjack, sin re-dividir', () => {
    const s = run(game(['A', '9', 'A', '7', 'K', 'A', '10']), deal, split);
    expect(s.hands.map((h) => h.cards.map((c) => c.rank))).toEqual([['A', 'K'], ['A', 'A']]);
    expect(s.hands.every((h) => h.done && h.splitAces)).toBe(true);
    expect(s.phase).toBe('dealer');
    const end = run(s, dealerPlay); // crupier 16 + 10 = bust
    expect(end.hands[0].outcome).toBe('win');
    expect(end.hands[0].payout).toBe(100);
    expect(end.bankroll).toBe(1200);
  });
  it('máximo 4 manos', () => {
    let s = run(game(['8', '10', '8', '7', '8', '8', '8', '8', '2', '2', '2', '2']), deal, split);
    s = run(s, split);
    s = run(s, split);
    expect(s.hands).toHaveLength(4);
    expect(s.hands[0].cards.map((c) => c.rank)).toEqual(['8', '8']);
    expect(legalActions(s)).not.toContain('split');
    expect(dispatch(s, split)).toBe(s);
    expect(s.bankroll).toBe(600);
  });
  it('10 y K se pueden dividir (par por valor)', () => {
    const s = run(game(['10', '6', 'K', '7']), deal);
    expect(legalActions(s)).toContain('split');
  });
  it('sin fondos no se divide', () => {
    const s = run(game(['8', '10', '8', '7'], { bankroll: 150 }), deal);
    expect(legalActions(s)).not.toContain('split');
  });
});

describe('seguro', () => {
  it('se ofrece cuando el crupier muestra As; paga 2:1 si hay blackjack', () => {
    let s = run(game(['10', 'A', '9', 'K']), deal);
    expect(s.phase).toBe('insurance');
    expect(dispatch(s, stand)).toBe(s);
    s = run(s, { type: 'INSURANCE', take: true });
    expect(s.phase).toBe('settled');
    expect(s.insuranceBet).toBe(50);
    expect(s.hands[0].outcome).toBe('lose');
    expect(s.roundNet).toBe(0);
    expect(s.bankroll).toBe(1000);
    expect(s.decisions[0]).toMatchObject({ chosen: 'insurance', recommended: 'no-insurance', correct: false, dealerUp: 'A' });
  });
  it('seguro perdido si no hay blackjack; sigue la mano', () => {
    let s = run(game(['10', 'A', '9', '7', '10']), deal, { type: 'INSURANCE', take: true });
    expect(s.phase).toBe('playing');
    expect(s.bankroll).toBe(850);
    s = run(s, stand, dealerPlay); // crupier 18 vs 19
    expect(s.hands[0].outcome).toBe('win');
    expect(s.roundNet).toBe(50);
    expect(s.bankroll).toBe(1050);
  });
  it('rechazar seguro registra decisión correcta', () => {
    const s = run(game(['10', 'A', '9', '7']), deal, { type: 'INSURANCE', take: false });
    expect(s.insuranceBet).toBe(0);
    expect(s.decisions[0]).toMatchObject({ chosen: 'no-insurance', correct: true });
  });
  it('blackjack del jugador con As del crupier sin BJ paga 3:2 tras el seguro', () => {
    const s = run(game(['A', 'A', 'K', '7']), deal, { type: 'INSURANCE', take: false });
    expect(s.hands[0].outcome).toBe('blackjack');
    expect(s.bankroll).toBe(1150);
  });
});

describe('decisiones', () => {
  it('registra cada acción con la cuenta del momento', () => {
    const s = run(game(['2', '3', '4', 'K', '5', '10']), deal, hit, stand);
    expect(s.decisions).toHaveLength(2);
    expect(s.decisions[0]).toMatchObject({ handIndex: 0, playerTotal: 6, chosen: 'hit', recommended: 'stand', correct: false, dealerUp: '3', trueCount: 6 }); // corrida +3 / 0.5 mazos
    expect(s.decisions[0]).toMatchObject({ trueCount: 6 });
    expect(s.decisions[1]).toMatchObject({ playerTotal: 11, chosen: 'stand', correct: true, explanation: 'Plántate.' });
  });
});

describe('validación', () => {
  it('apuestas inválidas no cambian el estado', () => {
    const s = createGame({ shoe: mk('10', '10', '8', '8'), bankroll: 200 });
    expect(dispatch(s, { type: 'SET_BET', amount: 300 })).toBe(s);
    expect(dispatch(s, { type: 'SET_BET', amount: 5 })).toBe(s);
    expect(dispatch(s, { type: 'SET_BET', amount: 600 })).toBe(s);
    expect(dispatch(s, stand)).toBe(s);
    expect(dispatch(s, dealerPlay)).toBe(s);
    expect(dispatch(s, { type: 'NEXT_ROUND' })).toBe(s);
    const dealt = run(s, deal);
    expect(dispatch(dealt, deal)).toBe(dealt);
    expect(dispatch(dealt, { type: 'SET_BET', amount: 20 })).toBe(dealt);
  });
  it('sin fondos no se reparte', () => {
    let s = createGame({ shoe: mk('10', '10', '8', '8'), bankroll: 100 });
    s = dispatch(s, { type: 'SET_BET', amount: 100 });
    s = { ...s, bankroll: 50 };
    expect(dispatch(s, deal)).toBe(s);
  });
  it('RESET_BANKROLL', () => {
    const s = dispatch(createGame({ bankroll: 5, rng: seededRng(1) }), { type: 'RESET_BANKROLL' });
    expect(s.bankroll).toBe(1000);
  });
});

describe('corte y barajado', () => {
  it('al pasar el corte se baraja zapato nuevo y la cuenta vuelve a 0', () => {
    let s = run(game(['10', '10', '8', '8', '2', '3', '4', '5'], { rules: { penetration: 0.5 } }), deal);
    expect(s.cutIndex).toBe(4);
    expect(s.needsShuffle).toBe(true);
    s = run(s, stand, dealerPlay, { type: 'NEXT_ROUND' });
    expect(s.phase).toBe('betting');
    expect(s.hands).toEqual([]);
    expect(s.dealer.cards).toEqual([]);
    expect(s.shoe).toHaveLength(312);
    expect(s.discards).toBe(0);
    expect(s.needsShuffle).toBe(false);
    expect(s.count.running).toBe(0);
    expect(s.cutIndex).toBe(156); // 312 × 0.5
  });
  it('sin pasar el corte se conserva el zapato y la cuenta', () => {
    const s = run(game(['2', '10', '3', '8', '4', '5', '6', '7', '8', '9']), deal, stand, dealerPlay, { type: 'NEXT_ROUND' });
    expect(s.shoe).toHaveLength(6);
    expect(s.count.running).not.toBe(0);
  });
  it('si el zapato se acaba a mitad de mano rebaraja los descartes', () => {
    const s = run(game(['10', '9', '2', '7']), deal, hit);
    expect(s.hands[0].cards).toHaveLength(3);
    const ids = [...s.shoe, ...s.dealer.cards, ...s.hands[0].cards].map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    const end = run(s, stand, dealerPlay);
    expect(end.phase).toBe('settled');
  });
  it('jugar muchas manos con zapato real no rompe', () => {
    let s = createGame({ rng: seededRng(3) });
    s = dispatch(s, { type: 'SET_BET', amount: 10 });
    for (let i = 0; i < 300; i++) {
      s = dispatch(s, deal);
      if (s.phase === 'insurance') s = dispatch(s, { type: 'INSURANCE', take: false });
      let guard = 0;
      while (s.phase === 'playing' && guard++ < 20) {
        const a = legalActions(s);
        const total = handValue(s.hands[s.activeHand].cards).total;
        s = dispatch(s, { type: 'PLAYER', action: a.includes('split') ? 'split' : total < 15 ? 'hit' : 'stand' });
      }
      if (s.phase === 'dealer') s = dispatch(s, dealerPlay);
      expect(s.phase).toBe('settled');
      s = dispatch(s, { type: 'NEXT_ROUND' });
      if (s.bankroll < 10) s = dispatch(s, { type: 'RESET_BANKROLL' });
    }
    expect(s.handsPlayed).toBe(300);
  });
});

describe('inmutabilidad', () => {
  it('dispatch no muta el estado recibido', () => {
    const states: GameState[] = [];
    let s = deepFreeze(game(['8', '10', '8', '7', '3', '10', '2', '2']));
    const actions: GameAction[] = [deal, split, hit, stand, stand, dealerPlay, { type: 'NEXT_ROUND' }];
    for (const a of actions) {
      const snapshot = JSON.stringify(s);
      const next = deepFreeze(dispatch(s, a, seededRng(1)));
      expect(JSON.stringify(s)).toBe(snapshot);
      states.push(next);
      s = next;
    }
    expect(states.at(-1)!.phase).toBe('betting');
  });
});

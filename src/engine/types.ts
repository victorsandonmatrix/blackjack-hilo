// Contratos compartidos entre motor, estrategia e interfaz.
// Dueño: orquestador. No cambiar firmas sin coordinar.

export type Suit = '♠' | '♥' | '♦' | '♣';
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

export interface Card {
  rank: Rank;
  suit: Suit;
  id: string; // único dentro del zapato, p. ej. "3-10♣-17"
}

export interface HandValue {
  total: number; // mejor total ≤ 21 si existe, si no el mínimo
  soft: boolean; // hay un As contado como 11
  blackjack: boolean; // 2 cartas iniciales = 21 (no tras dividir)
  bust: boolean;
}

export type Action = 'hit' | 'stand' | 'double' | 'split';

export type HandOutcome = 'win' | 'lose' | 'push' | 'blackjack' | 'bust';

export interface PlayerHand {
  cards: Card[];
  bet: number;
  doubled: boolean;
  fromSplit: boolean;
  splitAces: boolean;
  done: boolean;
  outcome?: HandOutcome;
  payout?: number; // ganancia neta de esta mano (negativa si pierde)
}

export type Phase =
  | 'betting' // esperando apuesta (y posible pregunta de cuenta en Práctica)
  | 'insurance' // crupier muestra As, se ofrece seguro
  | 'playing' // turno del jugador
  | 'dealer' // turno del crupier (la UI puede animarlo)
  | 'settled'; // mano terminada, mostrar Repaso

export interface Rules {
  decks: number; // 6
  dealerHitsSoft17: boolean; // false (S17)
  blackjackPayout: number; // 1.5
  doubleAfterSplit: boolean; // true
  maxSplitHands: number; // 4
  minBet: number; // 10
  maxBet: number; // 500
  penetration: number; // 0.75
  unit: number; // 10
}

export const DEFAULT_RULES: Rules = {
  decks: 6,
  dealerHitsSoft17: false,
  blackjackPayout: 1.5,
  doubleAfterSplit: true,
  maxSplitHands: 4,
  minBet: 10,
  maxBet: 500,
  penetration: 0.75,
  unit: 10,
};

export interface CountState {
  running: number;
  cardsRemaining: number;
  decksRemaining: number; // redondeado a 0.5, mínimo 0.5
  trueCount: number; // Math.trunc(running / decksRemaining)
}

/** Registro de una decisión tomada, para el Repaso. */
export interface DecisionRecord {
  handIndex: number;
  playerTotal: number;
  soft: boolean;
  pair: boolean;
  dealerUp: Rank;
  trueCount: number;
  chosen: Action | 'insurance' | 'no-insurance';
  recommended: Action | 'insurance' | 'no-insurance';
  correct: boolean;
  explanation: string;
}

export interface GameState {
  rules: Rules;
  shoe: Card[]; // cartas por salir (la siguiente es shoe[0])
  discards: number; // cartas ya usadas desde el último barajado
  cutIndex: number; // al quedar <= (total - cutIndex) cartas se baraja tras la mano
  needsShuffle: boolean;
  count: CountState;
  phase: Phase;
  bankroll: number;
  pendingBet: number;
  dealer: { cards: Card[]; holeRevealed: boolean };
  hands: PlayerHand[];
  activeHand: number;
  insuranceBet: number;
  /** Cuenta real en el momento de apostar (para evaluar la apuesta). */
  trueCountAtBet: number;
  decisions: DecisionRecord[]; // de la mano actual
  roundNet: number; // resultado neto de la última mano (incluye seguro)
  handsPlayed: number;
}

export type GameAction =
  | { type: 'SET_BET'; amount: number }
  | { type: 'DEAL' }
  | { type: 'INSURANCE'; take: boolean }
  | { type: 'PLAYER'; action: Action }
  | { type: 'DEALER_PLAY' } // juega el crupier y liquida
  | { type: 'NEXT_ROUND' } // limpia mesa, baraja si hace falta
  | { type: 'RESET_BANKROLL'; amount?: number };

/** Contexto que la estrategia necesita para recomendar. */
export interface DecisionContext {
  hand: Card[];
  dealerUp: Card;
  trueCount: number;
  canDouble: boolean;
  canSplit: boolean;
  rules: Rules;
}

export interface Recommendation {
  action: Action;
  basic: Action; // lo que diría la estrategia básica sin cuenta
  deviation: boolean; // true si la cuenta cambió la jugada
  explanation: string; // español, una o dos frases
}

export interface BetRecommendation {
  units: number;
  amount: number;
  explanation: string;
}

// Punto único de integración con el motor y la estrategia.
// Toda la UI importa desde aquí, nunca directamente de ../engine o ../strategy.
export { createGame, dispatch, canDouble, canSplit, handValue, hiLoValue } from '../engine/index.ts';
export {
  recommendAction,
  recommendInsurance,
  recommendBet,
  evaluateBet,
  explainCount,
} from '../strategy/index.ts';

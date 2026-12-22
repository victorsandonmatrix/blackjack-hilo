// Frases en español para las recomendaciones.
import type { Action } from '../engine/types';
import type { BasicDecision } from './basic';
import { formatIndex, type Deviation } from './deviations';
import type { HandInfo } from './hand';

export const IMPERATIVE: Record<Action, string> = {
  hit: 'pide',
  stand: 'plántate',
  double: 'dobla',
  split: 'divide',
};

export const INFINITIVE: Record<Action, string> = {
  hit: 'pedir',
  stand: 'plantarse',
  double: 'doblar',
  split: 'dividir',
};

export const PAST: Record<Action, string> = {
  hit: 'Pediste',
  stand: 'Te plantaste',
  double: 'Doblaste',
  split: 'Dividiste',
};

const IMPERSONAL: Record<Action, string> = {
  hit: 'se pide',
  stand: 'se planta',
  double: 'se dobla',
  split: 'se divide',
};

export const ACTION_LABEL: Record<Action, string> = {
  hit: 'Pedir',
  stand: 'Plantarse',
  double: 'Doblar',
  split: 'Dividir',
};

function weak(dealer: number): boolean {
  return dealer >= 2 && dealer <= 6;
}

/** Motivo corto (sin mayúscula inicial ni punto) de la jugada básica. */
export function basicReason(info: HandInfo, dealer: number, d: BasicDecision): string {
  const { action, ideal } = d;
  if (ideal !== action) {
    const why = ideal === 'split' ? 'dividir' : 'doblar';
    return `lo ideal sería ${why}, pero ya no se puede`;
  }
  switch (action) {
    case 'split':
      if (info.pairValue === 8) return '16 es el peor total y dividido tiene salida';
      if (info.pairValue === 11) return 'cada As puede llegar a 21';
      if (weak(dealer)) return 'el crupier tiene una carta débil';
      return 'dos manos rinden más que una aquí';
    case 'double':
      if (weak(dealer)) return 'el crupier tiene una carta débil';
      return 'tienes ventaja con este total';
    case 'stand':
      if (info.total >= 19 || (!info.soft && info.total >= 17)) return 'ya tienes un buen total';
      if (info.pair && info.pairValue === 9) return 'tu 18 le gana al 17 probable del crupier';
      if (info.soft) return '18 basta contra esa carta';
      if (weak(dealer)) return 'el crupier tiene una carta débil y puede pasarse';
      return 'arriesgarte a pasarte no compensa';
    case 'hit':
    default:
      if (info.soft) return 'con mano suave no te puedes pasar';
      if (info.total <= 11) return 'no te puedes pasar';
      if (dealer === 2 || dealer === 3) return 'el crupier no es tan débil y el riesgo de pasarte es bajo';
      return 'el crupier tiene una carta fuerte';
  }
}

export function explainBasic(label: string, dealerName: string, info: HandInfo, dealer: number, d: BasicDecision): string {
  return `${label} contra ${dealerName}: ${IMPERATIVE[d.action]}, ${basicReason(info, dealer, d)}.`;
}

function shoeTone(dev: Deviation, trueCount: number): { prefix: string; remaining: string } {
  if (dev.direction === 'gte' && trueCount > 0) {
    return { prefix: 'Con tantas cartas altas por salir', remaining: 'quedaban muchas cartas altas' };
  }
  if (dev.direction === 'lte' && trueCount < 0) {
    return { prefix: 'Con tantas cartas bajas por salir', remaining: 'quedaban muchas cartas bajas' };
  }
  return { prefix: 'Con la cuenta neutra', remaining: 'la cuenta estaba neutra' };
}

export function explainDeviation(label: string, dealerName: string, dev: Deviation, trueCount: number): string {
  const { prefix } = shoeTone(dev, trueCount);
  const sign = dev.direction === 'gte' ? '≥' : '≤';
  return `${prefix}, ${label} contra ${dealerName} ${IMPERSONAL[dev.action]}. Desviación por la cuenta (real ${sign} ${formatIndex(dev.index)}).`;
}

export function explainWrongDeviation(dev: Deviation, trueCount: number): string {
  return `Con este zapato lo mejor era ${INFINITIVE[dev.action]}: ${shoeTone(dev, trueCount).remaining}.`;
}

export function explainCount(trueCount: number): string {
  if (trueCount >= 4) return 'El zapato viene muy cargado de cartas altas.';
  if (trueCount >= 2) return 'El zapato viene cargado de cartas altas.';
  if (trueCount === 1) return 'Hay algo más de cartas altas, pero aún no da ventaja.';
  if (trueCount === 0) return 'El zapato está neutro.';
  if (trueCount === -1) return 'Quedan algo más de cartas bajas.';
  return 'El zapato viene cargado de cartas bajas: la casa tiene ventaja.';
}

import { motion } from 'motion/react';
import type { Card } from '../../engine/types.ts';
import { cardLabel, hiLo, isRed, signed } from '../lib.ts';

interface Props {
  card: Card;
  hidden?: boolean;
  showHiLo?: boolean;
  tilt?: number;
  delayMs?: number;
}

export function CardFace({ card }: { card: Pick<Card, 'rank' | 'suit'> }) {
  return (
    <div className={`card__face ${isRed(card.suit) ? 'card--red' : ''}`} aria-hidden="true">
      <span className="card__corner">
        {card.rank}
        <br />
        {card.suit}
      </span>
      <span className="card__pip">{card.suit}</span>
    </div>
  );
}

/** Carta que sale del zapato (arriba a la derecha) y se voltea al revelarse. */
export function CardView({ card, hidden = false, showHiLo, tilt = 0, delayMs = 0 }: Props) {
  const delay = delayMs / 1000;
  const value = hiLo(card.rank);
  return (
    <motion.div
      className="card"
      role="img"
      aria-label={hidden ? 'Carta oculta' : cardLabel(card)}
      initial={{ opacity: 0, x: 260, y: -160, rotate: 24 }}
      animate={{ opacity: 1, x: 0, y: 0, rotate: tilt }}
      transition={{ type: 'spring', stiffness: 210, damping: 25, delay, rotate: { duration: 0.3, delay } }}
    >
      <motion.div
        className="card__flip"
        initial={{ rotateY: 180 }}
        animate={{ rotateY: hidden ? 180 : 0 }}
        transition={{ duration: 0.38, delay: delay + 0.12, ease: 'easeInOut' }}
      >
        {/* Oculta, la carta no se escribe en el DOM: así nadie la lee con el inspector. */}
        {!hidden && <CardFace card={card} />}
        <div className="card__reverse" aria-hidden="true" />
      </motion.div>
      {showHiLo && !hidden && (
        <motion.span
          className={`card__hilo card__hilo--${value > 0 ? 'plus' : value < 0 ? 'minus' : 'zero'}`}
          title={`Esta carta ${value === 0 ? 'no cambia la cuenta' : value > 0 ? 'suma 1' : 'resta 1'}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: delay + 0.4 }}
        >
          {signed(value)}
        </motion.span>
      )}
    </motion.div>
  );
}

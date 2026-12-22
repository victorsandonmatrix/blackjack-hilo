import { useId } from 'react';
import { motion } from 'motion/react';
import type { BetRecommendation, GameState, PlayerHand } from '../../engine/types.ts';
import { OUTCOME_LABEL, handTotal, money, signed, signedMoney, totalLabel } from '../lib.ts';
import { CardView } from './CardView.tsx';
import { ChipStack } from './Chips.tsx';
import { ShuffleOverlay } from './ShuffleOverlay.tsx';

interface Props {
  game: GameState;
  learning: boolean;
  betAdvice: BetRecommendation | null;
  onSuggestedBet?: () => void;
  /** Segundos que tarda el crupier en mostrar sus cartas; el resultado espera a que termine. */
  revealDelay: number;
}

const unitsLabel = (n: number) => `${n} ${n === 1 ? 'unidad' : 'unidades'}`;

function Shoe({ game }: { game: GameState }) {
  const total = game.rules.decks * 52;
  const left = game.shoe.length;
  const fill = Math.max(0.04, Math.min(1, left / total));
  // Cartas que faltan hasta la carta de corte.
  const toCut = left - (total - game.cutIndex);
  const cutPos = toCut > 0 ? toCut / left : null;
  const decks = game.count.decksRemaining;
  return (
    <div
      className="shoe"
      title={`Zapato · quedan ${decks.toFixed(1)} mazos · la carta naranja es el corte`}
      role="img"
      aria-label={`Zapato: quedan ${left} cartas, unos ${decks.toFixed(1)} mazos${game.needsShuffle ? '. Salió la carta de corte' : ''}`}
    >
      <div className="shoe__body">
        <div className="shoe__cards" style={{ width: `${fill * 72}%` }}>
          {cutPos !== null && <div className="shoe__cut" style={{ left: `${(1 - cutPos) * 100}%` }} />}
        </div>
        {cutPos === null && <div className="shoe__cut shoe__cut--out" />}
      </div>
    </div>
  );
}

function DiscardTray({ game }: { game: GameState }) {
  const total = game.rules.decks * 52;
  const frac = Math.min(1, game.discards / total);
  return (
    <div className="discard" title={`Descartes: ${game.discards} cartas`} aria-hidden="true">
      <div className="discard__stack" style={{ height: `${Math.max(frac > 0 ? 6 : 0, frac * 100)}%` }} />
    </div>
  );
}

function ChipTray() {
  const colors = ['#6B4A9E', '#1A1A1A', '#1A1A1A', '#2E7D5B', '#2E7D5B', '#2F5FA8', '#2F5FA8', '#B83A2E'];
  return (
    <div className="chip-tray" aria-hidden="true">
      {colors.map((c, i) => (
        <div key={i} style={{ background: c }} />
      ))}
    </div>
  );
}

function ArcText() {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      className="arc-text"
      role="img"
      aria-label="Blackjack paga 3 a 2. El crupier se planta con 17 suave. Seguro paga 2 a 1."
      viewBox="0 0 900 190"
    >
      <path id={`${id}a`} d="M 120 40 Q 450 200 780 40" fill="none" />
      <path id={`${id}b`} d="M 150 82 Q 450 236 750 82" fill="none" />
      <path d="M 210 128 Q 450 262 690 128" fill="none" stroke="#C9A24E" strokeOpacity="0.45" strokeWidth="1.5" />
      <path d="M 210 156 Q 450 290 690 156" fill="none" stroke="#C9A24E" strokeOpacity="0.45" strokeWidth="1.5" />
      <path id={`${id}e`} d="M 210 142 Q 450 276 690 142" fill="none" />
      <text fill="#D9B45A" fontFamily="var(--serif)" fontWeight="700" fontSize="34" letterSpacing="6">
        <textPath href={`#${id}a`} startOffset="50%" textAnchor="middle">
          BLACKJACK PAGA 3 A 2
        </textPath>
      </text>
      <text fill="#CFE3D8" fillOpacity="0.75" fontFamily="var(--serif)" fontWeight="600" fontSize="15" letterSpacing="3">
        <textPath href={`#${id}b`} startOffset="50%" textAnchor="middle">
          EL CRUPIER SE PLANTA CON 17 SUAVE
        </textPath>
      </text>
      <text fill="#D9B45A" fillOpacity="0.8" fontFamily="var(--serif)" fontWeight="600" fontSize="13" letterSpacing="4">
        <textPath href={`#${id}e`} startOffset="50%" textAnchor="middle">
          SEGURO PAGA 2 A 1
        </textPath>
      </text>
    </svg>
  );
}

function tilts(n: number): number[] {
  if (n === 1) return [0];
  return Array.from({ length: n }, (_, i) => -4 + (8 * i) / (n - 1));
}

function PlayerHandView({
  hand,
  index,
  active,
  multi,
  learning,
  settled,
}: {
  hand: PlayerHand;
  index: number;
  active: boolean;
  multi: boolean;
  learning: boolean;
  settled: boolean;
}) {
  const t = tilts(hand.cards.length);
  const { total } = handTotal(hand.cards);
  return (
    <div
      className={`phand ${active ? 'phand--active' : ''} ${multi ? 'phand--multi' : ''}`}
      aria-label={`${multi ? `Mano ${index + 1}: ` : 'Tu mano: '}${total}${hand.doubled ? ', doblada' : ''}`}
      role="group"
    >
      <div className="hand-row">
        <span className="hand-total" aria-hidden="true">
          {totalLabel(hand.cards)}
        </span>
        <div className="cards cards--player">
          {hand.cards.map((c, i) => (
            <CardView key={c.id} card={c} tilt={t[i]} showHiLo={learning} delayMs={i < 2 && !hand.fromSplit ? i * 240 : 0} />
          ))}
        </div>
      </div>
      {multi && (
        <span className="phand__bet">
          {money(hand.bet)}
          {hand.doubled ? ' ×2' : ''}
        </span>
      )}
      {settled && hand.outcome && multi && (
        <span className={`phand__outcome outcome--${hand.outcome}`}>
          {OUTCOME_LABEL[hand.outcome]} {signedMoney(hand.payout ?? 0)}
        </span>
      )}
    </div>
  );
}

export function Table({ game, learning, betAdvice, onSuggestedBet, revealDelay }: Props) {
  const { dealer, hands, phase, count } = game;
  const holeHidden = !dealer.holeRevealed;
  const visibleDealer = holeHidden ? dealer.cards.slice(0, 1) : dealer.cards;
  const dealerTotal = visibleDealer.length ? totalLabel(visibleDealer) : null;
  const totalBet = hands.length ? hands.reduce((s, h) => s + h.bet, 0) : game.pendingBet;
  const multi = hands.length > 1;
  const settled = phase === 'settled';
  const justShuffled = phase === 'betting' && game.discards === 0 && game.handsPlayed > 0;
  const single = hands.length === 1 ? hands[0] : null;

  return (
    <div className="table-wood">
      <div className="felt">
        <DiscardTray game={game} />
        <ChipTray />
        <Shoe game={game} />

        <div className="dealer" role="group" aria-label={`Crupier${dealerTotal ? `: ${dealerTotal}` : ''}`}>
          <div className="hand-row">
            <div className="cards cards--dealer">
              {dealer.cards.map((c, i) => (
                <CardView
                  key={c.id}
                  card={c}
                  hidden={i === 1 && holeHidden}
                  showHiLo={learning && !(i === 1 && holeHidden)}
                  delayMs={i >= 2 ? (i - 1) * 420 : 120 + i * 240}
                />
              ))}
              {dealer.cards.length === 0 && <div className="card-slot" aria-hidden="true" />}
            </div>
            {dealerTotal && (
              <motion.span
                key={dealerTotal}
                className="hand-total hand-total--dealer"
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: settled ? revealDelay : 0.4 }}
              >
                {dealerTotal}
              </motion.span>
            )}
          </div>
        </div>

        <ArcText />

        <div className="player">
          {hands.length > 0 && (
            <div className={`player-hands ${multi ? 'player-hands--multi' : ''}`}>
              {hands.map((h, i) => (
                <PlayerHandView
                  key={i}
                  hand={h}
                  index={i}
                  active={phase === 'playing' && multi && i === game.activeHand}
                  multi={multi}
                  learning={learning}
                  settled={settled}
                />
              ))}
            </div>
          )}

          {settled && single?.outcome && (
            <div className="stamp-anchor" aria-hidden="true">
              <motion.div
                className={`stamp outcome--${single.outcome}`}
                initial={{ opacity: 0, scale: 1.7, rotate: -12 }}
                animate={{ opacity: 1, scale: 1, rotate: -4 }}
                transition={{ type: 'spring', stiffness: 380, damping: 20, delay: revealDelay }}
              >
                {OUTCOME_LABEL[single.outcome].toUpperCase()}
              </motion.div>
            </div>
          )}

          <div className="bet-row">
            {learning ? (
              <div
                className="count-badge"
                title={`Cuenta corrida ${signed(count.running)} · cuenta real ${signed(count.trueCount)}`}
                role="img"
                aria-label={`Cuenta real ${signed(count.trueCount)}, corrida ${signed(count.running)}`}
              >
                <strong>{signed(count.trueCount)}</strong>
                <span>{signed(count.running)}</span>
              </div>
            ) : (
              <div className="count-badge count-badge--empty" aria-hidden="true" />
            )}
            <div className="bet-circle" role="img" aria-label={totalBet > 0 ? `Apuesta ${totalBet}` : 'Sin apuesta'}>
              <ChipStack amount={totalBet} />
            </div>
            {learning && phase === 'betting' && betAdvice ? (
              <button
                type="button"
                className="count-badge count-badge--suggest"
                onClick={onSuggestedBet}
                title={`Cuenta real ${signed(count.trueCount)}: apuesta sugerida ${unitsLabel(betAdvice.units)} (${betAdvice.amount})`}
                aria-label={`Apostar lo sugerido: ${unitsLabel(betAdvice.units)}, ${betAdvice.amount} fichas`}
              >
                <strong>{betAdvice.units}u</strong>
                <span>{signed(count.trueCount)}</span>
              </button>
            ) : (
              <div className="count-badge count-badge--empty" aria-hidden="true" />
            )}
          </div>
          {learning && phase === 'betting' && betAdvice && (
            <p className="bet-advice">{betAdvice.explanation}</p>
          )}
        </div>

        {justShuffled && <ShuffleOverlay key={game.handsPlayed} />}
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import type { RoundReview } from '../useGame.ts';
import { ACTION_INFINITIVE, OUTCOME_LABEL, describeDecision, signed, signedMoney } from '../lib.ts';

interface Props {
  review: RoundReview;
  onNext: () => void;
  shuffleNotice: boolean;
  broke: boolean;
  onReset: () => void;
}

export function Review({ review, onNext, shuffleNotice, broke, onReset }: Props) {
  const [more, setMore] = useState(false);
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    nextRef.current?.focus({ preventScroll: true });
  }, []);

  const wrong = review.decisions.filter((d) => !d.correct);
  const first = wrong[0];
  const multi = review.hands.length > 1;
  const resultText = review.hands
    .map((h, i) => `${multi ? `Mano ${i + 1}: ` : ''}${h.outcome ? OUTCOME_LABEL[h.outcome] : '—'}`)
    .join(' · ');

  return (
    <motion.section
      className="review"
      aria-label="Repaso de la mano"
      initial={{ opacity: 0, y: 48 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
      <div className="review__grip" aria-hidden="true" />
      <div className="review__head">
        <span className="review__title">Repaso</span>
        <span className={`review__bet ${review.betCorrect ? '' : 'warn'}`}>
          {review.betCorrect ? 'Apuesta bien elegida' : 'Apuesta mejorable'}
        </span>
      </div>
      <p className="review__result" role="status" aria-live="polite">
        <strong>{resultText}</strong>{' '}
        <span className={review.net < 0 ? 'neg' : review.net > 0 ? 'pos' : ''}>{signedMoney(review.net)} fichas</span>
      </p>
      {first ? (
        <p className="review__main">
          {first.explanation}
          {wrong.length > 1 && ` (y ${wrong.length - 1} jugada${wrong.length > 2 ? 's' : ''} más por revisar)`}
        </p>
      ) : (
        <p className="review__main">
          {review.decisions.length === 0
            ? 'No hubo decisiones que tomar en esta mano.'
            : 'Jugaste según la estrategia en todas tus decisiones.'}
        </p>
      )}
      {more && (
        <div className="review__more">
          <p>
            <strong>Apuesta:</strong> {review.bet} fichas con real {signed(review.trueCountAtBet)}. {review.betExplanation}
          </p>
          {review.decisions.length > 0 && (
            <ul>
              {review.decisions.map((d, i) => (
                <li key={i} className={d.correct ? 'ok' : 'bad'}>
                  <span aria-label={d.correct ? 'Correcta' : 'Incorrecta'}>{d.correct ? '✓' : '✗'}</span>{' '}
                  {multi && d.chosen !== 'insurance' && d.chosen !== 'no-insurance' ? `Mano ${d.handIndex + 1}: ` : ''}
                  {d.correct ? (
                    <>
                      {describeDecision(d)} <span className="muted">{d.explanation}</span>
                    </>
                  ) : (
                    <>
                      Tocaba <strong>{ACTION_INFINITIVE[d.recommended]}</strong>.{' '}
                      <span className="muted">{d.explanation}</span>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {shuffleNotice && <p className="review__note">Salió la carta de corte: se baraja el zapato y la cuenta vuelve a 0.</p>}
      <div className="review__buttons">
        <button type="button" className="btn btn--ghost-gold" aria-expanded={more} onClick={() => setMore((v) => !v)}>
          {more ? 'Ver menos' : 'Ver más'}
        </button>
        {broke ? (
          <button type="button" className="btn btn--gold btn--cinzel" onClick={onReset}>
            REINICIAR FICHAS
          </button>
        ) : (
          <button type="button" ref={nextRef} className="btn btn--gold btn--cinzel" onClick={onNext} aria-keyshortcuts="Enter">
            SIGUIENTE MANO
          </button>
        )}
      </div>
    </motion.section>
  );
}

import { useEffect, useRef } from 'react';
import { money, signed } from '../lib.ts';

interface Props {
  learning: boolean;
  trueCount: number;
  recommendation: { take: boolean; explanation: string } | null;
  cost: number;
  canAfford: boolean;
  onAnswer: (take: boolean) => void;
}

export function InsuranceDialog({ learning, trueCount, recommendation, cost, canAfford, onAnswer }: Props) {
  const noRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const btn = noRef.current;
    if (!btn) return;
    btn.focus({ preventScroll: true });
    // En móvil la barra fija de la Libreta puede tapar los botones: los traemos a la vista.
    btn.scrollIntoView({ block: 'nearest' });
  }, []);
  return (
    <div className="paper-dialog paper-dialog--inline" role="group" aria-labelledby="ins-title" aria-describedby="ins-desc">
      <div className="paper-dialog__form">
        <div className="paper-dialog__eyebrow">
          <span>EL CRUPIER MUESTRA AS</span>
          <span>PAGA 2 A 1</span>
        </div>
        <h2 id="ins-title">¿Quieres seguro?</h2>
        <p id="ins-desc" className="paper-dialog__note">
          Cuesta {money(cost)} fichas (media apuesta). Si el crupier tiene blackjack, el seguro paga 2 a 1.
        </p>
        {learning && recommendation && (
          <p className={`ins-rec ${recommendation.take ? 'ok' : ''}`}>
            Con real {signed(trueCount)}: <strong>{recommendation.take ? 'tómalo' : 'no lo tomes'}</strong>.{' '}
            {recommendation.explanation}
          </p>
        )}
        <div className="paper-dialog__buttons">
          <button
            type="button"
            className={`paper-btn ${learning && recommendation?.take ? 'paper-btn--primary' : ''}`}
            onClick={() => onAnswer(true)}
            disabled={!canAfford}
          >
            Sí
          </button>
          <button
            type="button"
            ref={noRef}
            className={`paper-btn ${!learning || !recommendation?.take ? 'paper-btn--primary' : ''}`}
            onClick={() => onAnswer(false)}
          >
            No
          </button>
        </div>
      </div>
    </div>
  );
}

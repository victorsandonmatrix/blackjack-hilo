import { useMemo } from 'react';
import { motion } from 'motion/react';
import { Sheet, SheetContent, SheetTitle } from '../../components/ui/sheet.tsx';
import type { GameState } from '../../engine/types.ts';
import { explainCount, recommendBet } from '../api.ts';
import type { Advice } from '../useGame.ts';
import type { Mode, SessionStats } from '../storage.ts';
import { pct } from '../storage.ts';
import { ACTION_INFINITIVE, signed, signedMoney } from '../lib.ts';

interface Props {
  game: GameState;
  mode: Mode;
  advice: Advice;
  stats: SessionStats;
  mobile: boolean;
  onClose: () => void;
  onResetStats: () => void;
}

export function Notebook({ game, mode, advice, stats, mobile, onClose, onResetStats }: Props) {
  const { count } = game;
  const bet = useMemo(() => {
    try {
      return recommendBet(count.trueCount, game.rules, game.bankroll);
    } catch {
      return null;
    }
  }, [count.trueCount, game.rules, game.bankroll]);
  const countText = useMemo(() => {
    try {
      return explainCount(count.trueCount);
    } catch {
      return '';
    }
  }, [count.trueCount]);

  const rec = advice.action;
  const ins = advice.insurance;

  const body = (
    <>
      <div className="notebook__head">
        {mobile ? <SheetTitle>Libreta</SheetTitle> : <h2>Libreta</h2>}
        <button type="button" className="icon-btn notebook__close" aria-label="Cerrar libreta" onClick={onClose}>
          ×
        </button>
      </div>
      <div className="notebook__counts">
        <div>
          <span>Corrida</span>
          <strong>{signed(count.running)}</strong>
        </div>
        <div>
          <span>Real</span>
          <strong className="gold">{signed(count.trueCount)}</strong>
        </div>
        <div>
          <span>Mazos</span>
          <strong>{count.decksRemaining.toFixed(1)}</strong>
        </div>
      </div>
      <div className="notebook__text" aria-live="polite">
        {rec && (
          <p>
            Jugada: <strong>{ACTION_INFINITIVE[rec.action]}</strong>
            {rec.deviation ? ` (la básica dice ${ACTION_INFINITIVE[rec.basic]}). ` : '. '}
            {rec.explanation}
          </p>
        )}
        {ins && (
          <p>
            Seguro: <strong>{ins.take ? 'tomarlo' : 'no tomarlo'}</strong>. {ins.explanation}
          </p>
        )}
        {bet && (
          <p>
            Apuesta: <strong>{bet.units} {bet.units === 1 ? 'unidad' : 'unidades'}</strong> ({bet.amount}) con real{' '}
            {signed(count.trueCount)}.
          </p>
        )}
        {countText && <p className="muted">{countText}</p>}
      </div>
      <div className="notebook__stats">
        <span>
          Manos <strong>{stats.hands}</strong>
        </span>
        <span>
          Jugadas OK <strong>{pct(stats.decisionsCorrect, stats.decisions)}</strong>
        </span>
        <span>
          Apuestas OK <strong>{pct(stats.betsCorrect, stats.bets)}</strong>
        </span>
        <span>
          Banca <strong>{signedMoney(stats.net)}</strong>
        </span>
        {mode === 'practica' && (
          <>
            <span>
              Cuenta OK{' '}
              <strong>
                {stats.countCorrect} de {stats.countAsked}
              </strong>
            </span>
            <span>
              Libreta abierta <strong>{stats.notebookOpens}</strong>
            </span>
          </>
        )}
      </div>
      <button type="button" className="link-btn notebook__reset" onClick={onResetStats}>
        Reiniciar estadísticas
      </button>
    </>
  );

  if (mobile) {
    return (
      <Sheet open onOpenChange={(open) => !open && onClose()}>
        <SheetContent className="notebook notebook--sheet" aria-describedby={undefined}>
          {body}
        </SheetContent>
      </Sheet>
    );
  }
  return (
    <motion.aside
      className="notebook"
      aria-label="Libreta: conteo y sugerencias"
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 24 }}
      transition={{ duration: 0.2 }}
    >
      {body}
    </motion.aside>
  );
}
